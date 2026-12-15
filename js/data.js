/* TARKOV ARCHIVE — map point data: fetching from tarkov.dev, compaction, persistence.
 *
 * Dataset format (version 2):
 *   { version: 2, source, fetchedAt, gameMode: "regular", lang,
 *     maps: { <normalizedName>: { extracts: [...], spawns: [...], locks: [...],
 *                                 containers: [...], loot: [...], hazards: [...] } } }
 * Version 1 (only extracts) stored maps[<name>] as a plain array; it is still accepted.
 */
(function () {
  "use strict";

  const API = "https://api.tarkov.dev/graphql";
  const LOOT_MIN_PRICE = 10000; // loose-loot items below this base price are not stored

  // ---------------------------------------------------------------- IndexedDB (falls back to localStorage)
  const DB_NAME = "tarkov-archive", STORE = "kv";
  function idb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("IndexedDB unavailable"));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function dbGet(key) {
    try {
      const db = await idb();
      return await new Promise((resolve, reject) => {
        const r = db.transaction(STORE).objectStore(STORE).get(key);
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
    } catch (e) {
      try { const v = localStorage.getItem("ta.db." + key); return v ? JSON.parse(v) : undefined; } catch (e2) { return undefined; }
    }
  }
  async function dbSet(key, value) {
    try {
      const db = await idb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      localStorage.setItem("ta.db." + key, JSON.stringify(value)); // may throw on quota → caller reports
    }
  }
  async function dbDel(key) {
    try {
      const db = await idb();
      await new Promise((resolve) => { const tx = db.transaction(STORE, "readwrite"); tx.objectStore(STORE).delete(key); tx.oncomplete = resolve; tx.onerror = resolve; });
    } catch (e) { /* ignore */ }
    try { localStorage.removeItem("ta.db." + key); } catch (e) { /* ignore */ }
  }

  // ---------------------------------------------------------------- dataset helpers
  function mapData(ds, name) {
    const m = ds && ds.maps && ds.maps[name];
    if (!m) return null;
    if (Array.isArray(m)) return { extracts: m }; // version 1
    return m;
  }
  function countAll(ds) {
    const out = { maps: 0, extracts: 0, spawns: 0, locks: 0, containers: 0, loot: 0, hazards: 0, tasks: (ds && ds.tasks && ds.tasks.length) || 0 };
    for (const name of Object.keys((ds && ds.maps) || {})) {
      const m = mapData(ds, name);
      out.maps++;
      for (const k of Object.keys(out)) if (k !== "maps" && k !== "tasks" && m[k]) out[k] += m[k].length;
    }
    return out;
  }

  // ---------------------------------------------------------------- fetching
  async function gql(query, variables) {
    const r = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables }),
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    if (j.errors && !j.data) throw new Error(j.errors.map((e) => e.message).join("; "));
    return j.data;
  }
  const P = "position { x y z }";
  const Q_EXTRACTS = `query($lang: LanguageCode, $gm: GameMode){ maps(lang: $lang, gameMode: $gm){ normalizedName extracts { id name faction ${P} top bottom } } }`;
  const Q_POINTS = `query($lang: LanguageCode, $gm: GameMode){ maps(lang: $lang, gameMode: $gm){ normalizedName
    spawns { zoneName ${P} sides categories }
    bosses { boss { name normalizedName } spawnChance spawnLocations { spawnKey chance } }
    locks { lockType needsPower key { name shortName normalizedName } ${P} top bottom }
    hazards { hazardType name ${P} outline { x z } top bottom } } }`;
  const Q_CONTAINERS = `query($lang: LanguageCode, $gm: GameMode){ maps(lang: $lang, gameMode: $gm){ normalizedName lootContainers { lootContainer { name normalizedName } ${P} } } }`;
  const Q_LOOSE = `query($gm: GameMode){ maps(gameMode: $gm){ normalizedName lootLoose { items { id } ${P} } } }`;
  const Q_ITEMS = `query($lang: LanguageCode, $gm: GameMode){ items(lang: $lang, gameMode: $gm){ id name shortName normalizedName basePrice } }`;

  // local time "YYYY-MM-DD HH:MM" (toISOString would give UTC)
  function nowLocal() {
    const d = new Date(), z = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + " " + z(d.getHours()) + ":" + z(d.getMinutes());
  }
  const r2 = (v) => (v == null || !isFinite(v) ? undefined : Math.round(v * 100) / 100);
  const pos = (p) => ({ x: r2(p.x), y: r2(p.y), z: r2(p.z) });

  function compactExtract(e, nameJa) {
    return { key: e.name, name: nameJa || e.name, nameEn: e.name, faction: e.faction || "shared", ...pos(e.position || {}), top: r2(e.top), bottom: r2(e.bottom) };
  }
  // Same classification as tarkov.dev's map page (src/pages/map/index.jsx, "Add spawns")
  function compactSpawns(m) {
    const out = [];
    for (const s of m.spawns || []) {
      if (!s || !s.position) continue;
      const cats = s.categories || [], sides = s.sides || [];
      let type = null, bosses = [];
      if (cats.includes("boss")) {
        const seen = new Set();
        for (const b of m.bosses || []) {
          if (!b || !b.boss || !(b.spawnLocations || []).some((l) => l.spawnKey === s.zoneName)) continue;
          if (seen.has(b.boss.normalizedName)) continue;
          seen.add(b.boss.normalizedName);
          bosses.push({ n: b.boss.name, c: Math.round((b.spawnChance || 0) * 100) });
        }
        if (bosses.length) type = "boss";
        else if (cats.includes("bot") && sides.includes("scav")) type = "scav";
      } else if (cats.includes("player")) {
        if (sides.includes("pmc") || sides.includes("all")) type = "pmc";
      } else if (cats.includes("sniper")) {
        type = "sniper";
      } else if (sides.includes("scav") && (cats.includes("bot") || cats.includes("all"))) {
        type = "scav";
      }
      if (!type) continue;
      const sp = { s: type, zone: s.zoneName || "", ...pos(s.position) };
      if (bosses.length) sp.bosses = bosses;
      out.push(sp);
    }
    // stable ids (for future per-spawn routes): zone name + running number
    const seen = {};
    for (const sp of out) { const k = sp.s + ":" + sp.zone; seen[k] = (seen[k] || 0) + 1; sp.id = k + ":" + seen[k]; }
    return out;
  }
  function compactLocks(m) {
    return (m.locks || []).filter((l) => l && l.position && l.key && l.key.name).map((l) => ({
      n: l.key.name, sn: l.key.shortName || "", kk: l.key.normalizedName || "", k: l.lockType || "", pw: !!l.needsPower, ...pos(l.position), top: r2(l.top), bottom: r2(l.bottom),
    }));
  }
  function compactHazards(m) {
    return (m.hazards || []).filter((h) => h && h.position).map((h) => ({
      n: h.name || h.hazardType || "", h: h.hazardType || "", ...pos(h.position), top: r2(h.top), bottom: r2(h.bottom),
      o: (h.outline || []).map((p) => [r2(p.x), r2(p.z)]),
    }));
  }
  function compactContainers(m) {
    return (m.lootContainers || []).filter((c) => c && c.position && c.lootContainer).map((c) => ({
      t: c.lootContainer.normalizedName, n: c.lootContainer.name, ...pos(c.position),
    }));
  }
  function compactLoose(m, itemIndex) {
    const out = [];
    for (const l of m.lootLoose || []) {
      if (!l || !l.position) continue;
      const seen = new Set(), items = [];
      for (const it of l.items || []) {
        const info = it && itemIndex[it.id];
        if (!info || seen.has(it.id) || info.p < LOOT_MIN_PRICE) continue;
        seen.add(it.id);
        items.push({ n: info.n, p: info.p, k: info.k });
      }
      if (!items.length) continue;
      items.sort((a, b) => b.p - a.p);
      out.push({ ...pos(l.position), items: items.slice(0, 6) });
    }
    return out;
  }

  /** GraphQL version (used when the page is served over http(s); blocked by CORS on file://). */
  async function fetchAll(lang, log) {
    const gm = "regular";
    const maps = {};
    const ensure = (name) => (maps[name] = maps[name] || {});
    const report = [];

    // 1) extracts (English names are kept for CO-OP detection)
    log("脱出地点を取得中…");
    const en = await gql(Q_EXTRACTS, { lang: "en", gm }); // required: throws on failure
    let ja = null;
    if (lang === "ja") { try { ja = await gql(Q_EXTRACTS, { lang: "ja", gm }); } catch (e) { report.push("日本語名: 失敗"); } }
    for (const m of en.maps || []) {
      const jm = ja && ja.maps.find((x) => x.normalizedName === m.normalizedName);
      ensure(m.normalizedName).extracts = (m.extracts || []).filter((e) => e && e.position)
        .map((e, i) => compactExtract(e, jm && jm.extracts[i] && jm.extracts[i].id === e.id ? jm.extracts[i].name : null));
    }
    // 2) spawns, bosses, locks, hazards
    log("スポーン地点・鍵・危険地点を取得中…");
    try {
      const d = await gql(Q_POINTS, { lang, gm });
      for (const m of d.maps || []) {
        const t = ensure(m.normalizedName);
        t.spawns = compactSpawns(m); t.locks = compactLocks(m); t.hazards = compactHazards(m);
      }
    } catch (e) { report.push("スポーン・鍵・危険地点: " + e.message); }
    // 3) containers
    log("コンテナを取得中…");
    try {
      const d = await gql(Q_CONTAINERS, { lang, gm });
      for (const m of d.maps || []) ensure(m.normalizedName).containers = compactContainers(m);
    } catch (e) { report.push("コンテナ: " + e.message); }
    // 4) loose loot + item names/prices
    log("貴重品の湧き地点を取得中…（データ量が多いため少し時間がかかります）");
    try {
      const [d, it] = await Promise.all([gql(Q_LOOSE, { gm }), gql(Q_ITEMS, { lang, gm })]);
      const index = {};
      for (const i of it.items || []) if (i) index[i.id] = { n: i.name || i.shortName || "?", p: i.basePrice || 0, k: i.normalizedName || "" };
      for (const m of d.maps || []) ensure(m.normalizedName).loot = compactLoose(m, index);
    } catch (e) { report.push("貴重品: " + e.message); }

    return { version: 2, source: "api.tarkov.dev GraphQL（gameMode: regular）", fetchedAt: nowLocal(), gameMode: gm, lang, maps, report };
  }

  // ---------------------------------------------------------------- json.tarkov.dev (works from file://)
  // tarkov.dev's own site reads this feed. Opening index.html as a local file gives the page
  // origin "null", which api.tarkov.dev (GraphQL) rejects via CORS, but json.tarkov.dev allows.
  // Names in the feed are translation keys, resolved with the <name>_<lang> dictionaries.
  function getJson(path) {
    return fetch("https://json.tarkov.dev/" + path, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(path + " HTTP " + r.status);
      return r.json();
    });
  }
  const values = (o) => (Array.isArray(o) ? o : Object.values(o || {}));

  // ---------------------------------------------------------------- prices
  // Flea / trader prices for the price-search screen (js/prices.js). Snapshot taken at update time.
  const num = (v) => (typeof v === "number" && isFinite(v) && v > 0 ? Math.round(v) : 0);
  const TYPE_KEEP = new Set(["keys", "barter", "meds", "provisions", "ammo", "ammoBox", "gun", "mods", "wearable", "armor", "armorPlate", "backpack", "rig", "helmet", "headphones", "glasses", "grenade", "container", "noFlea", "preset"]);
  /** items JSON → [{id,n,e,s,se,nn,w,h,bp,a,l,lo,hi,c,t,ty,sell:[[traderId,rub]],buy:[traderId,rub,lvl]|null}] */
  function compactPrices(list, t, tEn) {
    const out = [];
    for (const i of list) {
      if (!i || !i.id) continue;
      const types = (i.types || []).filter((x) => TYPE_KEEP.has(x));
      if (types.includes("preset")) continue; // weapon presets duplicate their base gun
      const sell = (i.sellToTrader || []).filter((x) => x && x.trader && num(x.priceRUB || x.price))
        .map((x) => [x.trader, num(x.priceRUB || x.price)]).sort((a, b) => b[1] - a[1]);
      let buy = null;
      for (const x of i.buyFromTrader || []) {
        const rub = x && num(x.priceRUB || x.price);
        if (rub && (!buy || rub < buy[1])) buy = [x.trader, rub, x.minTraderLevel || 0];
      }
      const a = num(i.avg24hPrice), l = num(i.lastLowPrice);
      if (!a && !l && !sell.length && !buy) continue; // currencies, unsellable quest items
      const scan = Date.parse(i.lastScan || i.updated || "");
      out.push({
        id: i.id, n: t(i.name) || t(i.shortName) || "?", e: tEn(i.name) || "", s: t(i.shortName) || "", se: tEn(i.shortName) || "",
        nn: i.normalizedName || "", w: i.width || 1, h: i.height || 1, bp: num(i.basePrice),
        a, l, lo: num(i.low24hPrice), hi: num(i.high24hPrice),
        c: typeof i.changeLast48hPercent === "number" ? Math.round(i.changeLast48hPercent * 10) / 10 : null,
        t: isFinite(scan) ? scan : 0, ty: types, sell, buy,
      });
    }
    if (!out.length) throw new Error("価格の項目が見つかりません");
    return out;
  }

  // ---------------------------------------------------------------- tasks
  const TRADER_ORDER = ["prapor", "therapist", "fence", "skier", "peacekeeper", "mechanic", "ragman", "jaeger", "ref", "lightkeeper", "btr-driver"];
  const MAX_LOOT_ITEMS = 6; // find/hand-in objectives that accept more items than this (e.g. "any weapon") get no spawn markers

  /** tasks JSON → compact task list. t: translator, mapNorm: map id → normalizedName, items: item index */
  function compactTasks(tasksData, t, mapNorm, items) {
    const d = tasksData.data || {};
    const qItems = d.questItems || {};
    const out = [];
    const neededItems = new Set();
    const P3 = (p) => [r2(p.x), r2(p.y), r2(p.z)];
    for (const task of values(d.tasks)) {
      if (!task || !task.id) continue;
      const objs = [];
      for (const o of task.objectives || []) {
        if (!o) continue;
        const ob = { id: o.id, t: o.type, d: t(o.description) || "", opt: !!o.optional };
        if (o.count > 1) ob.c = o.count;
        if (o.foundInRaid) ob.fir = true;
        const ids = (o.items || []).map((x) => (typeof x === "object" ? x.id : x)).filter(Boolean);
        if (o.item) ids.push(typeof o.item === "object" ? o.item.id : o.item);
        if (ids.length) {
          ob.it = ids.slice(0, 3).map((id) => (items && items[id] ? items[id].n : null)).filter(Boolean);
          if (ids.length > 3) ob.more = ids.length - 3;
          if (ids.length <= MAX_LOOT_ITEMS && /^(findItem|giveItem)$/.test(o.type)) { ob.ids = ids; ids.forEach((id) => neededItems.add(id)); }
        }
        if (o.questItem) {
          const q = qItems[typeof o.questItem === "object" ? o.questItem.id : o.questItem] || {};
          ob.qi = t(q.name) || t(q.shortName) || "タスクアイテム";
        }
        const zones = (o.zones || []).filter((z) => z && z.position && mapNorm[typeof z.map === "object" ? z.map.id : z.map]);
        if (zones.length) {
          ob.z = zones.map((z) => ({
            m: mapNorm[typeof z.map === "object" ? z.map.id : z.map], ...pos(z.position), top: r2(z.top), bottom: r2(z.bottom),
            o: (z.outline || []).map((p) => [r2(p.x), r2(p.z)]),
          }));
        }
        const locs = (o.possibleLocations || []).filter((l) => l && mapNorm[typeof l.map === "object" ? l.map.id : l.map]);
        if (locs.length) ob.ql = locs.map((l) => ({ m: mapNorm[typeof l.map === "object" ? l.map.id : l.map], p: (l.positions || []).map(P3) }));
        const maps = (o.maps || []).map((m) => mapNorm[typeof m === "object" ? m.id : m]).filter(Boolean);
        if (maps.length) ob.maps = [...new Set(maps)];
        objs.push(ob);
      }
      out.push({
        id: task.id, n: t(task.name) || task.normalizedName, nn: task.normalizedName || "",
        tr: typeof task.trader === "object" ? task.trader.id : task.trader, lv: task.minPlayerLevel || 1,
        k: !!task.kappaRequired, lk: !!task.lightkeeperRequired,
        m: task.map ? mapNorm[typeof task.map === "object" ? task.map.id : task.map] || null : null,
        wiki: task.wikiLink || "",
        req: (task.taskRequirements || []).map((r) => (r && (typeof r.task === "object" ? r.task.id : r.task))).filter(Boolean),
        o: objs,
      });
    }
    out.sort((a, b) => a.lv - b.lv || a.n.localeCompare(b.n));
    return { tasks: out, neededItems };
  }
  function compactTraders(tradersData, t) {
    const d = tradersData.data || {};
    const list = values(d.traders || d).filter((x) => x && x.id);
    const rank = (x) => { const i = TRADER_ORDER.indexOf(x.normalizedName); return i < 0 ? 99 : i; };
    return list.map((x) => {
      const nm = t(x.name);
      const fallback = (x.normalizedName || x.id).replace(/(^|-)(\w)/g, (m, a, c) => (a ? " " : "") + c.toUpperCase());
      return { id: x.id, n: nm && !/ Nickname$/.test(nm) ? nm : fallback, nn: x.normalizedName || "" };
    }).sort((a, b) => rank(a) - rank(b));
  }

  async function fetchAllJson(lang, log) {
    const gm = "regular";
    const report = [];
    log("マップデータを取得中…（json.tarkov.dev）");
    const [main, mEn, mJa] = await Promise.all([
      getJson(gm + "/maps"), getJson(gm + "/maps_en"),
      lang === "ja" ? getJson(gm + "/maps_ja").catch(() => { report.push("日本語名: 失敗"); return null; }) : null,
    ]);
    const dEn = (mEn && mEn.data) || {}, dJa = (mJa && mJa.data) || {};
    const tEn = (v) => (typeof v === "string" && dEn[v] != null ? dEn[v] : v);
    const t = (v) => (typeof v === "string" && dJa[v] != null ? dJa[v] : tEn(v));
    const data = main.data || {};
    const mobs = data.mobs || {}, lcs = data.lootContainers || {};

    // items: names for keys (locks) and loose loot, base prices for the valuables filter
    let itemIndex = null, prices = null;
    log("アイテム情報を取得中…（データ量が多いため少し時間がかかります）");
    try {
      const [it, iEn, iJa] = await Promise.all([
        getJson(gm + "/items"), getJson(gm + "/items_en"),
        lang === "ja" ? getJson(gm + "/items_ja").catch(() => null) : null,
      ]);
      const ien = (iEn && iEn.data) || {}, ija = (iJa && iJa.data) || {};
      const ti = (v) => (typeof v === "string" ? (ija[v] != null ? ija[v] : ien[v] != null ? ien[v] : v) : v);
      itemIndex = {};
      for (const i of values(it.data && it.data.items)) {
        if (!i || !i.id) continue;
        itemIndex[i.id] = { n: ti(i.name) || ti(i.shortName) || "?", sn: ti(i.shortName) || "", p: i.basePrice || 0, k: i.normalizedName || "" };
      }
      try { prices = compactPrices(values(it.data && it.data.items), ti, (v) => (typeof v === "string" && ien[v] != null ? ien[v] : v)); }
      catch (e) { report.push("価格: " + e.message); }
    } catch (e) { report.push("アイテム情報: " + e.message + "（鍵の名前・貴重品・価格なし）"); }

    // map id → normalizedName (task zones and quest item locations reference maps by id)
    const mapNorm = {};
    for (const [id, m] of Object.entries(data.maps || {})) if (m && m.normalizedName) mapNorm[m.id || id] = m.normalizedName;

    log("タスク・トレーダー情報を取得中…");
    let tasks = null, traders = null, neededItems = new Set();
    try {
      const [tk, tkEn, tkJa, tr, trEn, trJa] = await Promise.all([
        getJson(gm + "/tasks"), getJson(gm + "/tasks_en"), lang === "ja" ? getJson(gm + "/tasks_ja").catch(() => null) : null,
        getJson("regular/traders").catch(() => null), getJson("regular/traders_en").catch(() => null),
        lang === "ja" ? getJson("regular/traders_ja").catch(() => null) : null,
      ]);
      const den = (tkEn && tkEn.data) || {}, dja = (tkJa && tkJa.data) || {};
      const tt = (v) => (typeof v === "string" ? (dja[v] != null ? dja[v] : den[v] != null ? den[v] : v) : v);
      const c = compactTasks(tk, tt, mapNorm, itemIndex);
      tasks = c.tasks; neededItems = c.neededItems;
      if (tr) {
        const ren = (trEn && trEn.data) || {}, rja = (trJa && trJa.data) || {};
        traders = compactTraders(tr, (v) => (typeof v === "string" ? (rja[v] != null ? rja[v] : ren[v] != null ? ren[v] : v) : v));
      }
    } catch (e) { report.push("タスク: " + e.message); }

    log("データを整理中…");
    const maps = {};
    for (const m of values(data.maps)) {
      if (!m || !m.normalizedName) continue;
      const out = maps[m.normalizedName] = {};
      const part = (name, fn) => { try { fn(); } catch (e) { report.push(m.normalizedName + " " + name + ": " + e.message); } };
      part("脱出", () => {
        out.extracts = (m.extracts || []).filter((e) => e && e.position).map((e) => {
          const r = compactExtract({ ...e, name: tEn(e.name) }, lang === "ja" ? dJa[e.name] : null);
          r.key = e.name;
          return r;
        });
      });
      part("スポーン", () => {
        out.spawns = compactSpawns({
          spawns: m.spawns,
          bosses: (m.bosses || []).map((b) => {
            const mob = mobs[b.mob] || {};
            return { boss: { name: t(mob.name) || b.mob, normalizedName: mob.normalizedName || b.mob }, spawnChance: b.spawnChance, spawnLocations: b.spawnLocations };
          }),
        });
      });
      part("鍵", () => {
        out.locks = compactLocks({
          locks: (m.locks || []).map((l) => {
            const it = itemIndex && itemIndex[l.key];
            return { ...l, key: it ? { name: it.n, shortName: it.sn, normalizedName: it.k } : { name: "鍵（名称不明）", shortName: "" } };
          }),
        });
      });
      part("危険", () => { out.hazards = compactHazards({ hazards: (m.hazards || []).map((h) => ({ ...h, name: t(h.name) })) }); });
      part("コンテナ", () => {
        out.containers = compactContainers({
          lootContainers: (m.lootContainers || []).map((c) => {
            const lc = lcs[c.lootContainer] || {};
            return { lootContainer: { name: t(lc.name) || "コンテナ", normalizedName: lc.normalizedName || String(c.lootContainer) }, position: c.position };
          }),
        });
      });
      if (neededItems.size) {
        part("タスクアイテム", () => {
          out.tloot = [];
          for (const l of m.lootLoose || []) {
            if (!l || !l.position) continue;
            const ids = [...new Set((l.items || []).map((x) => (typeof x === "object" ? x.id : x)).filter((id) => neededItems.has(id)))];
            if (ids.length) out.tloot.push({ ...pos(l.position), ids });
          }
        });
      }
      if (itemIndex) {
        part("貴重品", () => {
          out.loot = compactLoose({ lootLoose: (m.lootLoose || []).map((l) => ({ position: l.position, items: (l.items || []).map((id) => ({ id: typeof id === "object" ? id.id : id })) })) }, itemIndex);
        });
      }
    }
    // names of task items for popups
    const itemNames = {};
    if (itemIndex) for (const id of neededItems) if (itemIndex[id]) itemNames[id] = itemIndex[id].n;
    return { version: 2, source: "json.tarkov.dev（通常モード）", fetchedAt: nowLocal(), gameMode: gm, lang, maps, tasks: tasks || [], traders: traders || [], itemNames, prices, report };
  }

  window.TA_DATA = { dbGet, dbSet, dbDel, mapData, countAll, fetchAll, fetchAllJson, LOOT_MIN_PRICE };
})();
