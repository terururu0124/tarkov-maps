/* TARKOV ARCHIVE — personal EFT map viewer.
 * No external libraries. Works from file:// (maps are loaded as <script> files).
 *
 * Coordinate model = tarkov.dev's Leaflet setup (src/pages/map/index.jsx):
 *   "world" = Leaflet pixel space at zoom 0:
 *     rotate game (x, z) by coordinateRotation → (a*rx + b, -c*ry + d)   [transform = a, b, c, d]
 *   - the abstract SVG is stretched over the projected svgBounds box (preserveAspectRatio: meet)
 *   - satellite tiles: tile (z, tx, ty) covers world [tx, tx+1] * tileSize / 2^z
 *   Both share the same world space, so switching between them keeps scale and position.
 */
(function () {
  "use strict";

  const SVGNS = "http://www.w3.org/2000/svg";
  const MAPS = window.TA_MAPS;
  const MAP_BY_KEY = Object.fromEntries(MAPS.map((m) => [m.key, m]));
  const $ = (s, r = document) => r.querySelector(s);

  // ---------------------------------------------------------------- storage
  const store = {
    get(k, d) { try { const v = localStorage.getItem("ta." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("ta." + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem("ta." + k); } catch (e) { /* ignore */ } },
  };

  // ---------------------------------------------------------------- categories
  // Future categories plug in here: give them `impl: true` and a marker source.
  const CATEGORIES = [
    { id: "extract", label: "脱出地点", chip: "脱出", impl: true },
    { id: "pmcspawn", label: "PMCスポーン地点", chip: "PMC湧き", impl: true, dot: "PSPAWN" },
    { id: "scavspawn", label: "SCAVスポーン地点（スナイパー・ボス含む）", chip: "SCAV湧き", impl: true, dot: "SSPAWN" },
    { id: "locked", label: "鍵付き部屋", chip: "鍵", impl: true, dot: "LOCK" },
    { id: "loot", label: "貴重品の湧き地点", chip: "貴重品", impl: true, dot: "LOOT" },
    { id: "container", label: "コンテナ", chip: "コンテナ", impl: true, dot: "CONT" },
    { id: "task", label: "タスク地点（タスク一覧で「表示」にしたもの）", chip: "タスク", impl: true, dot: "QZONE" },
    { id: "hazard", label: "危険地点", chip: "危険", impl: true, dot: "HAZ" },
    { id: "spot", label: "マイスポット（漁り場所）", chip: "スポット", impl: true, dot: "SPOT" },
    { id: "memo", label: "個人メモ", chip: "メモ", impl: true, dot: "MEMO" },
  ];
  const LOCK_TYPES = { door: "鍵付きのドア", container: "鍵付きのコンテナ", trunk: "鍵付きの車両（ドア・トランク）" };
  const HAZARD_TYPES = { minefield: "地雷原", sniper: "スナイパーの射線（侵入すると狙撃される）", barbedWire: "有刺鉄線", fire: "火災", radiation: "放射線" };
  const SCAV_TYPES = { scav: "通常SCAV", sniper: "スナイパーSCAV", boss: "ボス・特殊勢力" };
  const DEFAULT_CONTAINER_RE = /safe|pc-block|weapon-box|dead-scav|cache/;
  const EXTRACT_TYPES = {
    PMC: { short: "P", chip: "PMC", label: "PMC専用脱出地点" },
    SCAV: { short: "S", chip: "SCAV", label: "SCAV専用脱出地点" },
    SHARED: { short: "共", chip: "共用", label: "PMC・SCAV共用脱出地点" },
    COOP: { short: "協", chip: "CO-OP", label: "CO-OP脱出地点（PMC・SCAV協力が必要）" },
  };

  // ---------------------------------------------------------------- state
  const state = {
    mapKey: null,
    cfg: null,
    mode: null,          // "svg" (abstract) | "sat" (satellite tiles)
    space: null,         // { world: bool, extent: [x, y, w, h] }
    root: null,          // outer <svg> whose viewBox is the camera
    mapSvg: null,        // nested abstract map <svg>
    world: null,         // projection helpers
    view: { cx: 0, cy: 0, k: 1 },
    fitK: 1,
    level: null,         // active level object or null (= base)
    markers: [],
    selected: null,
    data: null,
    memos: store.get("memos", {}),
    spots: store.get("spots", {}),
    taskTracked: new Set(store.get("taskTracked", [])),
    taskDone: new Set(store.get("taskDone", [])),
    taskTrader: store.get("taskTrader", "__shown"),
    taskOpen: new Set(),
    taskFilter: store.get("taskFilter", { thisMap: false, hideDone: true }),
    hl: store.get("highlight", {}), // mapKey → [marker keys]
    hlOff: new Set(store.get("hlOff", [])), // "taskId|markerKey" of task markers the user un-highlighted (task markers start highlighted)
    cats: store.get("cats", { extract: true, memo: true }),
    types: store.get("types", { PMC: true, SCAV: true, SHARED: true, COOP: true }),
    labels: store.get("labels", true),
    variant: store.get("variant", {}),
    modes: store.get("modes", {}),
    lang: store.get("lang", "en"),
    scavTypes: store.get("scavTypes", { scav: true, sniper: true, boss: true }),
    lootMin: store.get("lootMin", 40000),
    containerTypes: store.get("containerTypes", {}),
  };

  if (state.cats.spot === undefined) state.cats.spot = true;
  if (state.cats.task === undefined) state.cats.task = true;

  // user-placed markers: "spot" (named loot spot) and "memo" (free note), stored per map in game coordinates
  const USER_KINDS = {
    spot: { storeKey: "spots", type: "SPOT", label: "マイスポット", sub: "マイスポット（漁り場所）" },
    memo: { storeKey: "memos", type: "MEMO", label: "メモ", sub: "個人メモ" },
  };
  function userAll(kind) { return state[USER_KINDS[kind].storeKey]; }
  function userList(kind, mapKey) { const all = userAll(kind); return (all[mapKey || state.mapKey] = all[mapKey || state.mapKey] || []); }
  function userSave(kind) { store.set(USER_KINDS[kind].storeKey, userAll(kind)); }

  // ---------------------------------------------------------------- svg loading
  const svgText = {};
  const svgWaiters = {};
  window.TA_registerSvg = function (key, text) {
    svgText[key] = text;
    (svgWaiters[key] || []).forEach((fn) => fn(text));
    delete svgWaiters[key];
  };
  function loadSvg(key) {
    if (svgText[key]) return Promise.resolve(svgText[key]);
    return new Promise((resolve, reject) => {
      (svgWaiters[key] = svgWaiters[key] || []).push(resolve);
      if (svgWaiters[key].length > 1) return;
      const s = document.createElement("script");
      s.src = "maps/" + key + ".js";
      s.onerror = () => reject(new Error("マップファイルを読み込めません: maps/" + key + ".js"));
      document.head.appendChild(s);
    });
  }

  // ---------------------------------------------------------------- projection
  function makeWorld(cfg) {
    const [a, b, c, d] = cfg.transform;
    const rad = (cfg.rotation || 0) * Math.PI / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const toWorld = (x, z) => {
      const rx = x * cos - z * sin, ry = x * sin + z * cos;
      return [a * rx + b, -c * ry + d];
    };
    const fromWorld = (px, py) => {
      const rx = (px - b) / a, ry = -(py - d) / c;
      return [rx * cos + ry * sin, -rx * sin + ry * cos];
    };
    // L.ImageOverlay / tile bounds: project the NW (maxLat=maxZ, minLng=minX) and SE corners
    const box = (bounds) => {
      const minX = Math.min(bounds[0][0], bounds[1][0]), maxX = Math.max(bounds[0][0], bounds[1][0]);
      const minZ = Math.min(bounds[0][1], bounds[1][1]), maxZ = Math.max(bounds[0][1], bounds[1][1]);
      const p1 = toWorld(minX, maxZ), p2 = toWorld(maxX, minZ);
      return [Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1]), Math.abs(p1[0] - p2[0]), Math.abs(p1[1] - p2[1])];
    };
    return { toWorld, fromWorld, box };
  }

  // ---------------------------------------------------------------- modes
  function modesOf(cfg) {
    const m = [];
    if (cfg.tiles) m.push("sat");
    if (cfg.svg) m.push("svg");
    return m;
  }
  function preferredMode(cfg) {
    const avail = modesOf(cfg);
    const want = state.modes[cfg.key] || store.get("modeDefault", "sat");
    return avail.includes(want) ? want : avail[0] || null;
  }
  function markersCalibrated() {
    // extract markers need a space where game coordinates are known
    return !!state.space && state.space.world;
  }

  // ---------------------------------------------------------------- levels
  function levelsForMode() {
    const cfg = state.cfg;
    if (!cfg) return [];
    if (state.mode === "sat") return cfg.levels.filter((l) => l.tilePath);
    if (state.mode === "svg") return cfg.levels.filter((l) => l.svgLayer);
    return [];
  }
  function levelRank(l) {
    const m = /^(\d+)F$/.exec(l.label);
    return m ? +m[1] : 0;
  }
  function markerOnExtents(m, extents) {
    if (!extents || !extents.length) return "full";
    const top = m.top != null ? m.top : m.y;
    const bottom = m.bottom != null ? m.bottom : m.y;
    if (top == null) return "full";
    for (const e of extents) {
      if (top >= e.height[0] && bottom < e.height[1]) {
        const kind = bottom >= e.height[0] && top <= e.height[1] ? "full" : "partial";
        if (!e.bounds) return kind;
        for (const b of e.bounds) {
          const x0 = Math.min(b[0][0], b[1][0]), x1 = Math.max(b[0][0], b[1][0]);
          const z0 = Math.min(b[0][1], b[1][1]), z1 = Math.max(b[0][1], b[1][1]);
          if (m.x >= x0 && m.x <= x1 && m.z >= z0 && m.z <= z1) return kind;
        }
      }
    }
    return false;
  }
  function memoLevelMatches(m, l) {
    if (!m.level) return !l;
    return !!l && (m.level === l.id || m.level === l.svgLayer);
  }
  function markerOnActiveLevel(m) {
    const cfg = state.cfg;
    if (m.memo) return memoLevelMatches(m, state.level);
    if (m.x == null || !markersCalibrated()) return true;
    for (const l of levelsForMode()) {
      if (l === state.level || !l.extents.length) continue;
      if (markerOnExtents(m, l.extents) === "full" && l.extents.some((e) => e.bounds)) return false;
    }
    const onBase = !!markerOnExtents(m, cfg.baseExtents);
    if (state.level) {
      const onLv = !!markerOnExtents(m, state.level.extents);
      return state.level.show ? onLv || onBase : onLv;
    }
    return onBase;
  }
  function levelForMarker(m) {
    const lv = levelsForMode();
    if (m.memo) return lv.find((l) => memoLevelMatches(m, l)) || null;
    for (const l of lv) if (l.extents.length && markerOnExtents(m, l.extents)) return l;
    return null;
  }

  function applyLevel() {
    const wrap = $("#ta-svgwrap");
    const lv = state.level;
    if (state.mapSvg) {
      const base = state.cfg.baseLayer;
      for (const g of state.mapSvg.children) {
        if (g.nodeName !== "g" || !g.id) continue;
        const isBase = g.id === base || g.getAttribute("data-keep-with-group") === base;
        g.classList.toggle("ta-lv-base", isBase);
        g.classList.toggle("ta-lv-hidden", !isBase && !(lv && lv.svgLayer === g.id));
      }
    }
    if (state.mode === "sat") tiles.setLevel(lv ? lv.tilePath : null);
    wrap.classList.toggle("ta-dim-base", !!lv && !lv.show);
    for (const b of document.querySelectorAll("#ta-levels .ta-lv")) {
      b.setAttribute("aria-pressed", String((b.dataset.lv || "") === (lv ? lv.id : "")));
    }
    for (const mk of state.markers) {
      const off = !markerOnActiveLevel(mk.data);
      mk.el.classList.toggle("ta-off", off);
      if (mk.poly) mk.poly.classList.toggle("ta-off", off);
    }
    const saved = store.get("level", {});
    saved[state.mapKey] = lv ? lv.id : "";
    store.set("level", saved);
    schedule();
  }
  function setLevel(level) {
    state.level = level;
    applyLevel(); // view (center + zoom) is intentionally untouched
  }
  function buildLevelButtons() {
    const box = $("#ta-levels");
    box.innerHTML = "";
    const cfg = state.cfg;
    const levels = levelsForMode();
    if (!cfg || !levels.length) return;
    const title = document.createElement("div");
    title.className = "ta-lv-title";
    title.textContent = "階層";
    box.appendChild(title);
    const items = levels.map((l) => ({ l, r: levelRank(l) }));
    const ups = items.filter((i) => i.r > 0).sort((a, b) => b.r - a.r);
    const downs = items.filter((i) => i.r === 0);
    const add = (label, l, title) => {
      const b = document.createElement("button");
      b.className = "ta-lv";
      b.textContent = label;
      b.dataset.lv = l ? l.id : "";
      b.title = title;
      b.addEventListener("click", () => setLevel(l));
      box.appendChild(b);
    };
    ups.forEach((i) => add(i.l.label, i.l, i.l.label + " を表示"));
    const baseLabel = state.mode === "sat" ? cfg.baseLabelSat : cfg.baseLabel;
    add(baseLabel, null, (state.mode === "svg" && cfg.baseTitle) || "基準階を表示");
    downs.forEach((i) => add(i.l.label, i.l, i.l.label + " を表示"));
  }
  function stepLevel(dir) {
    const btns = [...document.querySelectorAll("#ta-levels .ta-lv")];
    if (!btns.length) return;
    let i = btns.findIndex((b) => b.getAttribute("aria-pressed") === "true");
    i = Math.max(0, Math.min(btns.length - 1, i - dir));
    btns[i].click();
  }

  // ---------------------------------------------------------------- satellite tiles
  const tiles = (function () {
    let cfg = null, root = null, bb = null, levelTpl = null;
    const layers = {}; // name -> {g, back, cur: Map, tpl}
    let errors = 0, loads = 0, gen = 0;
    function url(tpl, z, x, y) { return tpl.replace("{z}", z).replace("{x}", x).replace("{y}", y); }
    function mkImage(tpl, z, x, y) {
      const T = cfg.tiles.size, s = T / Math.pow(2, z);
      const img = document.createElementNS(SVGNS, "image");
      // a hair of overlap hides seams between neighbouring tiles
      img.setAttribute("x", x * s);
      img.setAttribute("y", y * s);
      img.setAttribute("width", s * 1.004);
      img.setAttribute("height", s * 1.004);
      img.setAttribute("preserveAspectRatio", "none");
      const g = gen; // ignore events from tiles of a previously shown map
      img.addEventListener("load", () => { if (g === gen) loads++; });
      img.addEventListener("error", () => { img.remove(); if (g === gen) { errors++; checkErrors(); } });
      img.setAttribute("href", url(tpl, z, x, y));
      return img;
    }
    function checkErrors() {
      if (cfg && state.mode === "sat" && errors >= 4 && loads === 0) {
        showNotice("衛星画像を読み込めません（tarkov.dev に接続できない可能性があります）。上部の「図」に切り替えるとオフラインでも表示できます。");
      }
    }
    function range(z, rect) {
      const T = cfg.tiles.size, n = Math.pow(2, z) / T;
      const x0 = Math.max(rect[0], bb[0]), y0 = Math.max(rect[1], bb[1]);
      const x1 = Math.min(rect[0] + rect[2], bb[0] + bb[2]), y1 = Math.min(rect[1] + rect[3], bb[1] + bb[3]);
      if (x1 <= x0 || y1 <= y0) return null;
      return [Math.floor(x0 * n), Math.floor(y0 * n), Math.ceil(x1 * n) - 1, Math.ceil(y1 * n) - 1];
    }
    function makeLayer(name) {
      const g = document.createElementNS(SVGNS, "g");
      g.id = "ta-tiles-" + name;
      const back = document.createElementNS(SVGNS, "g");
      const cur = document.createElementNS(SVGNS, "g");
      g.append(back, cur);
      return { g, back, curG: cur, cur: new Map(), tpl: null };
    }
    function fillBack(layer) {
      layer.back.innerHTML = "";
      if (!layer.tpl) return;
      const z = cfg.tiles.minZoom;
      const r = range(z, bb);
      if (!r) return;
      for (let x = r[0]; x <= r[2]; x++) for (let y = r[1]; y <= r[3]; y++) layer.back.appendChild(mkImage(layer.tpl, z, x, y));
    }
    function updateLayer(layer, z, rect) {
      const want = new Set();
      if (layer.tpl && z > cfg.tiles.minZoom) {
        const r = range(z, rect);
        if (r) {
          for (let x = r[0]; x <= r[2]; x++) for (let y = r[1]; y <= r[3]; y++) {
            const key = z + "/" + x + "/" + y;
            want.add(key);
            if (!layer.cur.has(key)) {
              const img = mkImage(layer.tpl, z, x, y);
              layer.cur.set(key, img);
              layer.curG.appendChild(img);
            }
          }
        }
      }
      for (const [key, img] of layer.cur) if (!want.has(key)) { img.remove(); layer.cur.delete(key); }
    }
    return {
      attach(newCfg, rootEl, box) {
        gen++; cfg = newCfg; root = rootEl; bb = box; errors = 0; loads = 0; levelTpl = null;
        layers.base = makeLayer("base");
        layers.level = makeLayer("level");
        layers.base.g.classList.add("ta-tiles-base");
        root.insertBefore(layers.level.g, root.firstChild);
        root.insertBefore(layers.base.g, root.firstChild);
        layers.base.tpl = cfg.tiles.path;
        fillBack(layers.base);
      },
      detach() { gen++; cfg = null; },
      setLevel(tpl) {
        if (!cfg || tpl === levelTpl) return;
        levelTpl = tpl;
        layers.level.tpl = tpl;
        layers.level.curG.innerHTML = "";
        layers.level.cur.clear();
        fillBack(layers.level);
      },
      update(k, rect) {
        if (!cfg) return;
        const z = Math.max(cfg.tiles.minZoom, Math.min(cfg.tiles.maxZoom, Math.round(Math.log2(k))));
        updateLayer(layers.base, z, rect);
        updateLayer(layers.level, z, rect);
      },
      stats() { return { errors, loads, base: layers.base && layers.base.cur.size, back: layers.base && layers.base.back.childElementCount }; },
    };
  })();

  // ---------------------------------------------------------------- extract data
  async function loadData() {
    let ds = await window.TA_DATA.dbGet("dataset");
    if (!ds) {
      // migrate version-1 data kept in localStorage
      const old = store.get("extracts", null);
      if (old && old.maps) { ds = old; window.TA_DATA.dbSet("dataset", ds).then(() => store.del("extracts")).catch(() => {}); }
    }
    state.data = ds && ds.maps ? ds : window.TA_SNAPSHOT;
  }
  function mapDataFor(cfg) {
    const key = apiKeyFor(cfg);
    const D = window.TA_DATA;
    let md = D.mapData(state.data, key);
    if (!md || !Object.values(md).some((v) => v && v.length)) {
      for (const alt of (cfg.apiAliases || {})[key] || []) { const a = D.mapData(state.data, alt); if (a) { md = a; break; } }
    }
    return md || {};
  }
  function apiKeyFor(cfg) {
    const v = state.variant[cfg.key] || 0;
    return cfg.apiKeys[Math.min(v, cfg.apiKeys.length - 1)];
  }
  function rawExtracts(cfg) {
    return mapDataFor(cfg).extracts || [];
  }
  function classify(raw) {
    const s = (raw.key || "") + " " + (raw.name || "") + " " + (raw.nameEn || "");
    if (/co-?op/i.test(s)) return "COOP";
    if (raw.faction === "pmc") return "PMC";
    if (raw.faction === "scav") return "SCAV";
    return "SHARED"; // "shared" or no faction (tarkov.dev treats missing as shared)
  }
  function normalizeExtracts(list) {
    const out = list.map((r) => ({ ...r, type: classify(r) }));
    // A PMC extract and a SCAV extract with the same name at the same place
    // (e.g. Factory "Gate 3") is one extract usable by both → SHARED.
    const used = new Set();
    const merged = [];
    out.forEach((e, i) => {
      if (used.has(i)) return;
      if (e.type === "PMC" || e.type === "SCAV") {
        const want = e.type === "PMC" ? "SCAV" : "PMC";
        const j = out.findIndex((o, k) => k !== i && !used.has(k) && o.type === want &&
          (o.nameEn || o.name).toLowerCase() === (e.nameEn || e.name).toLowerCase() &&
          Math.hypot(o.x - e.x, o.z - e.z) < 15);
        if (j >= 0) {
          used.add(j);
          used.add(i);
          const o = out[j];
          merged.push({ ...e, type: "SHARED", top: Math.max(e.top ?? e.y, o.top ?? o.y), bottom: Math.min(e.bottom ?? e.y, o.bottom ?? o.y) });
          return;
        }
      }
      merged.push(e);
    });
    return merged;
  }
  // tarkov.dev's data for one map can contain extracts of another map
  // (e.g. ground-zero lists Streets' "Pinewood Basement (Co-Op)" and Customs' "UN Roadblock").
  // tarkov.dev hides anything outside the map's bounds (positionIsInBounds); we do the same,
  // with a 5 m tolerance so extracts sitting right on the map edge (Factory "Courtyard Gate") stay.
  const BOUNDS_MARGIN = 5;
  function inMapBounds(cfg, e) {
    const b = cfg.bounds;
    const x0 = Math.min(b[0][0], b[1][0]) - BOUNDS_MARGIN, x1 = Math.max(b[0][0], b[1][0]) + BOUNDS_MARGIN;
    const z0 = Math.min(b[0][1], b[1][1]) - BOUNDS_MARGIN, z1 = Math.max(b[0][1], b[1][1]) + BOUNDS_MARGIN;
    return e.x >= x0 && e.x <= x1 && e.z >= z0 && e.z <= z1;
  }
  function extractsFor(cfg) {
    return normalizeExtracts(rawExtracts(cfg).filter((e) => inMapBounds(cfg, e)));
  }

  async function updateData() {
    const log = $("#ta-update-log");
    const btn = $("#ta-btn-update");
    btn.disabled = true;
    const D = window.TA_DATA;
    const say = (m) => { log.textContent = m; };
    // file:// pages can only use json.tarkov.dev (api.tarkov.dev rejects origin "null")
    const order = location.protocol === "file:" ? [D.fetchAllJson] : [D.fetchAllJson, D.fetchAll];
    let res = null;
    const errs = [];
    for (const fn of order) {
      try { res = await fn(state.lang, say); break; } catch (e) { errs.push(e.message); }
    }
    if (!res) {
      log.textContent = "取得できませんでした: " + errs.join(" / ") + "。現在のデータを維持します。";
      btn.disabled = false;
      return;
    }
    const c = window.TA_DATA.countAll(res);
    if (!c.extracts) { log.textContent = "取得結果が空でした。現在のデータを維持します。"; btn.disabled = false; return; }
    const report = res.report || [];
    delete res.report;
    try { await window.TA_DATA.dbSet("dataset", res); } catch (e) { report.push("保存に失敗（" + e.message + "）。このタブを閉じるまで有効です"); }
    state.data = res;
    log.textContent = "更新完了：" + c.maps + "マップ／脱出 " + c.extracts + "・スポーン " + c.spawns + "・鍵 " + c.locks +
      "・コンテナ " + c.containers + "・貴重品 " + c.loot + "・危険 " + c.hazards + "・タスク " + c.tasks + "件" +
      (res.prices ? "・価格 " + res.prices.length + "品目" : "") + (report.length ? "（一部失敗: " + report.join(" / ") + "）" : "");
    btn.disabled = false;
    refreshData();
  }

  // ---------------------------------------------------------------- markers
  function priceText(p) { return p >= 10000 ? (Math.round(p / 1000) / 10) + "万₽" : p.toLocaleString() + "₽"; }
  function containerOn(t) {
    const v = state.containerTypes[t];
    return v == null ? DEFAULT_CONTAINER_RE.test(t) : !!v;
  }
  /** All point markers of the current map (world coordinates), in draw order (bottom first). */
  function currentMarkers() {
    const cfg = state.cfg;
    const list = [];
    if (!state.root) return list;
    const W = state.world;
    const add = (m) => { const [sx, sy] = W.toWorld(m.x, m.z); m.sx = sx; m.sy = sy; list.push(m); };
    if (markersCalibrated()) {
      const md = mapDataFor(cfg);
      const inB = (e) => inMapBounds(cfg, e);
      if (state.cats.container) {
        for (const c of (md.containers || []).filter(inB)) {
          if (containerOn(c.t)) add({ ...c, cat: "container", type: "CONT", icon: window.TA_ICONS.containerIcon(c.t), name: c.n, sub: "コンテナ" });
        }
      }
      if (state.cats.loot) {
        for (const l of (md.loot || []).filter(inB)) {
          const items = l.items.filter((i) => i.p >= state.lootMin);
          if (!items.length) continue;
          add({ ...l, cat: "loot", type: "LOOT", icon: window.TA_ICONS.lootIcon(items), name: items[0].n + (items.length > 1 ? " ほか" : ""),
            sub: "貴重品の湧き地点（湧かない場合もあります）", lines: items.slice(0, 5).map((i) => i.n + "（" + priceText(i.p) + "）") });
        }
      }
      if (state.cats.hazard) {
        for (const h of (md.hazards || []).filter(inB)) {
          add({ ...h, cat: "hazard", type: "HAZ", icon: window.TA_ICONS.hazardIcon(h), name: h.n || HAZARD_TYPES[h.h] || "危険地点", sub: HAZARD_TYPES[h.h] || "危険地点", area: h.o });
        }
      }
      if (state.cats.locked) {
        for (const l of (md.locks || []).filter(inB)) {
          const li = window.TA_ICONS.lockIcon(l);
          add({ ...l, cat: "locked", type: "LOCK", icon: li, name: l.n,
            sub: (li === "LOCK_MARKED" ? "マークドルーム（貴重品が多い部屋）・" : li === "LOCK_CARD" ? "キーカードが必要・" : "") + (LOCK_TYPES[l.k] || "鍵付きの場所") + (l.pw ? "・要電源" : "") });
        }
      }
      const spawns = (md.spawns || []).filter(inB);
      if (state.cats.pmcspawn) {
        for (const sp of spawns.filter((x) => x.s === "pmc")) add({ ...sp, cat: "pmcspawn", type: "PSPAWN", name: "PMCスポーン", sub: "PMCスポーン地点" });
      }
      if (state.cats.scavspawn) {
        for (const sp of spawns.filter((x) => x.s !== "pmc" && state.scavTypes[x.s])) {
          if (sp.s === "boss") {
            add({ ...sp, cat: "scavspawn", type: "BOSS", name: sp.bosses.map((b) => b.n).join(" / "),
              sub: "ボス・特殊勢力のスポーン地点", lines: sp.bosses.map((b) => b.n + "：出現率 " + b.c + "%") });
          } else if (sp.s === "sniper") {
            add({ ...sp, cat: "scavspawn", type: "SNIPER", name: "スナイパーSCAV", sub: "スナイパーSCAVのスポーン地点" });
          } else {
            add({ ...sp, cat: "scavspawn", type: "SSPAWN", name: "SCAVスポーン", sub: "SCAVスポーン地点" });
          }
        }
      }
      if (state.cats.task) for (const m of taskMarkers(cfg, md, inB)) add(m);
      if (state.cats.extract) {
        for (const e of extractsFor(cfg)) {
          if (!state.types[e.type]) continue;
          add({ ...e, cat: "extract", icon: window.TA_ICONS.extractIcon(e), labelAlways: true, sub: EXTRACT_TYPES[e.type].label });
        }
      }
    }
    for (const kind of ["spot", "memo"]) {
      if (!state.cats[kind]) continue;
      const K = USER_KINDS[kind];
      for (const m of userAll(kind)[cfg.key] || []) {
        let p = null;
        if (markersCalibrated() && m.x != null) p = state.world.toWorld(m.x, m.z);
        else if (!markersCalibrated() && m.sx != null && m.x == null) p = [m.sx, m.sy];
        if (!p) continue;
        list.push({ ...m, cat: kind, user: kind, type: K.type, labelAlways: true, memo: true, sub: K.sub,
          name: kind === "spot" ? m.name : m.text, lines: kind === "spot" && m.note ? [m.note] : null, sx: p[0], sy: p[1] });
      }
    }
    return list;
  }
  function rebuildMarkers() {
    const layer = $("#ta-markers");
    layer.innerHTML = "";
    state.markers = [];
    drawAreas([]);
    if (!state.root) { updateChips(); return; }
    const seen = {};
    const pxTol = 2 / Math.max(state.fitK, 1e-9); // ~2 px at fit zoom
    const frag = document.createDocumentFragment();
    const all = currentMarkers();
    for (const d of all) {
      const el = document.createElement("div");
      el.className = "ta-mk ta-t-" + d.type + (d.labelAlways ? "" : " ta-hl");
      const ico = document.createElement("div");
      ico.className = "ta-ico";
      const L = window.TA_ICONS.layout(d.icon || d.type);
      ico.style.left = L.left + "px";
      ico.style.top = L.top + "px";
      ico.innerHTML = window.TA_ICONS.svg(d.icon || d.type); // static, app-defined markup
      el.style.setProperty("--lx", L.labelX + "px");
      const lbl = document.createElement("div");
      lbl.className = "ta-lbl";
      lbl.style.top = L.labelY + "px";
      lbl.textContent = d.type === "MEMO" ? truncate(d.text, 24) : d.type === "SPOT" ? truncate(d.name, 28) : d.name;
      el.append(ico, lbl);
      el.title = d.name;
      // spread markers that share (almost) the same point so both stay clickable
      let nudge = 0;
      if (d.labelAlways) {
        const k = Math.round(d.sx / pxTol) + "," + Math.round(d.sy / pxTol);
        const n = seen[k] = (seen[k] || 0) + 1;
        nudge = (n - 1) * (L.size - 4);
        if (n > 1) lbl.style.top = (L.labelY + (n - 1) * 19) + "px"; // stack labels of co-located markers
      }
      const mk = { el, data: d, sx: d.sx, sy: d.sy, nudge, key: markerKey(d) };
      el.addEventListener("click", (ev) => { ev.stopPropagation(); if (!state.justDragged) onMarkerClick(mk); });
      el.addEventListener("contextmenu", (ev) => { ev.preventDefault(); ev.stopPropagation(); if (d.user && Date.now() - touch.lpAt > 1200) openEditor(d.user, mk); });
      frag.appendChild(el);
      state.markers.push(mk);
    }
    layer.appendChild(frag);
    for (const mk of state.markers) {
      const on = markerOnActiveLevel(mk.data);
      mk.el.classList.toggle("ta-off", !on);
    }
    drawAreas(state.markers.filter((m) => m.data.area && m.data.area.length >= 3));
    applyHl();
    updateChips();
    positionMarkers();
  }
  /** Hazard outlines as translucent polygons in world space (under the HTML markers). */
  function drawAreas(mks) {
    const root = state.root;
    if (!root) return;
    let g = root.querySelector("#ta-areas");
    if (!g) { g = document.createElementNS(SVGNS, "g"); g.id = "ta-areas"; root.appendChild(g); }
    g.innerHTML = "";
    for (const mk of mks) {
      const poly = document.createElementNS(SVGNS, "polygon");
      poly.setAttribute("points", mk.data.area.map((p) => state.world.toWorld(p[0], p[1]).join(",")).join(" "));
      poly.setAttribute("class", "ta-area ta-area-" + mk.data.type + (mk.el.classList.contains("ta-off") ? " ta-off" : ""));
      g.appendChild(poly);
      mk.poly = poly;
    }
  }
  // ---------------------------------------------------------------- highlight
  /** Stable key of a marker (survives data updates as long as the point itself stays). */
  function markerKey(d) {
    const pos = d.x != null ? Math.round(d.x) + "," + Math.round(d.z) : Math.round(d.sx) + "," + Math.round(d.sy);
    return d.cat + ":" + (d.user ? d.id : d.name) + "@" + pos;
  }
  function hlSet() { return new Set(state.hl[state.mapKey] || []); }
  // markers of a selected task are highlighted from the start, until the user turns them off
  const offKey = (mk) => mk.data.taskId + "|" + mk.key;
  const isTaskMk = (mk) => mk.data.cat === "task" && !!mk.data.taskId;
  function saveHlOff() { store.set("hlOff", [...state.hlOff].slice(-3000)); }
  function isHl(mk, set) { return (set || hlSet()).has(mk.key) || (isTaskMk(mk) && !state.hlOff.has(offKey(mk))); }
  function toggleHl(mk) {
    const set = hlSet();
    if (isTaskMk(mk)) {
      if (isHl(mk, set)) { set.delete(mk.key); state.hlOff.add(offKey(mk)); } else state.hlOff.delete(offKey(mk));
      saveHlOff();
    } else if (set.has(mk.key)) set.delete(mk.key); else set.add(mk.key);
    state.hl[state.mapKey] = [...set];
    store.set("highlight", state.hl);
    applyHl();
    if (state.popupFor === mk && !mk.data.memo) onMarkerClick(mk); // refresh the button label
  }
  function clearHl() {
    delete state.hl[state.mapKey];
    store.set("highlight", state.hl);
    for (const mk of state.markers) if (isTaskMk(mk)) state.hlOff.add(offKey(mk));
    saveHlOff();
    applyHl();
    if (state.popupFor && !state.popupFor.data.memo) onMarkerClick(state.popupFor);
  }
  /** Dim the map and every other marker while at least one marker is highlighted. */
  function applyHl() {
    const set = hlSet();
    let shown = 0;
    const seen = new Set();
    for (const mk of state.markers) {
      const on = isHl(mk, set);
      mk.el.classList.toggle("ta-hlt", on);
      if (on) { shown++; seen.add(mk.key); }
    }
    const hidden = [...set].filter((k) => !seen.has(k)).length;
    const active = shown > 0 || set.size > 0;
    mapEl.classList.toggle("ta-hl-on", active);
    const bar = $("#ta-hlbar");
    bar.hidden = !active;
    if (active) {
      bar.innerHTML = "";
      const t = document.createElement("span");
      t.textContent = "ハイライト中 " + shown + "件" + (hidden ? "（" + hidden + "件は非表示のカテゴリー）" : "");
      const b = btn("すべて解除", "ta-btn ta-btn-xs");
      b.addEventListener("click", clearHl);
      bar.append(t, b);
    }
  }

  function truncate(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }

  function onMarkerClick(mk) {
    if (!markerOnActiveLevel(mk.data)) setLevel(levelForMarker(mk.data));
    if (mk.data.user === "memo") return openEditor("memo", mk);
    selectMarker(mk);
    const pop = $("#ta-popup");
    pop.className = "ta-pt-" + mk.data.type;
    pop.innerHTML = "";
    const n = document.createElement("div"); n.className = "ta-pop-name"; n.textContent = mk.data.name;
    const t = document.createElement("div"); t.className = "ta-pop-type"; t.textContent = mk.data.sub || "";
    pop.append(n, t);
    if (mk.data.user === "spot") {
      if (mk.data.note) { const nt = document.createElement("div"); nt.className = "ta-pop-note"; nt.textContent = mk.data.note; pop.appendChild(nt); }
    } else if (mk.data.lines && mk.data.lines.length && mk.data.cat !== "extract") {
      const ul = document.createElement("ul"); ul.className = "ta-pop-lines";
      for (const line of mk.data.lines) { const li = document.createElement("li"); li.textContent = line; ul.appendChild(li); }
      pop.appendChild(ul);
    }
    const row = document.createElement("div"); row.className = "ta-btnrow";
    const on = isHl(mk);
    const hb = btn(on ? "ハイライト解除" : "ハイライト", "ta-btn ta-btn-xs" + (on ? " ta-btn-sub" : " ta-btn-hl"));
    hb.title = "この地点だけを明るく表示（H キー）";
    hb.addEventListener("click", () => toggleHl(mk));
    row.appendChild(hb);
    if (mk.data.user === "spot") {
      const ed = btn("編集", "ta-btn ta-btn-xs ta-btn-sub");
      ed.addEventListener("click", () => openEditor("spot", mk));
      row.appendChild(ed);
    }
    pop.appendChild(row);
    pop.hidden = false;
    state.popupFor = mk;
    positionPopup();
  }
  function selectMarker(mk) {
    if (state.selected) state.selected.el.classList.remove("ta-sel");
    state.selected = mk;
    if (mk) mk.el.classList.add("ta-sel");
  }
  function closePopup() {
    $("#ta-popup").hidden = true;
    state.popupFor = null;
    state.popupAt = null;
    selectMarker(null);
  }

  // ---------------------------------------------------------------- user markers (spots / memos)
  /**
   * kind: "spot" | "memo"; mk: existing marker (edit) or null (new, placed at `at` = {sx, sy}).
   * New markers can switch kind with the tabs at the top.
   */
  function openEditor(kind, mk, at) {
    const pop = $("#ta-popup");
    pop.className = "ta-pt-" + USER_KINDS[kind].type + " ta-editor";
    pop.innerHTML = "";
    if (!mk) {
      const seg = document.createElement("div");
      seg.className = "ta-seg ta-seg-pop";
      for (const k of ["spot", "memo"]) {
        const b = btn(USER_KINDS[k].label, "");
        b.setAttribute("aria-pressed", String(k === kind));
        b.addEventListener("click", () => { if (k !== kind) { store.set("newKind", k); openEditor(k, null, at); } });
        seg.appendChild(b);
      }
      pop.appendChild(seg);
    } else {
      const h = document.createElement("div"); h.className = "ta-pop-type"; h.textContent = USER_KINDS[kind].sub + "を編集";
      pop.appendChild(h);
    }
    let nameIn = null;
    if (kind === "spot") {
      nameIn = document.createElement("input");
      nameIn.type = "text";
      nameIn.maxLength = 60;
      nameIn.placeholder = "名称（例：倉庫裏の工具棚）";
      nameIn.value = mk ? mk.data.name || "" : "";
      pop.appendChild(nameIn);
    }
    const ta = document.createElement("textarea");
    ta.placeholder = kind === "spot" ? "メモ（任意）例：PCブロック2つ、鍵が必要" : "メモ（例：鍵の場所、待ち伏せ地点）";
    ta.value = mk ? (kind === "spot" ? mk.data.note || "" : mk.data.text || "") : "";
    if (kind === "spot") ta.rows = 2;
    pop.appendChild(ta);
    const row = document.createElement("div"); row.className = "ta-btnrow";
    const save = btn("保存", "ta-btn");
    const cancel = btn("キャンセル", "ta-btn ta-btn-sub");
    row.append(save, cancel);
    let del = null;
    if (mk) { del = btn("削除", "ta-btn ta-btn-sub ta-btn-danger"); row.appendChild(del); }
    pop.appendChild(row);
    pop.hidden = false;
    state.popupFor = mk || null;
    state.popupAt = mk ? null : at;
    if (mk) selectMarker(mk);
    positionPopup();
    setTimeout(() => (nameIn || ta).focus(), 0);

    save.addEventListener("click", () => {
      const text = ta.value.trim();
      const name = nameIn ? nameIn.value.trim() : "";
      if (kind === "spot" && !name) { nameIn.classList.add("ta-invalid"); nameIn.placeholder = "名称を入力してください"; nameIn.focus(); return; }
      if (kind === "memo" && !text) { ta.classList.add("ta-invalid"); ta.focus(); return; }
      const list = userList(kind);
      let entry = mk ? list.find((x) => x.id === mk.data.id) : null;
      if (!entry) {
        entry = { id: (kind === "spot" ? "s" : "m") + Date.now().toString(36), level: state.level ? state.level.id : null, created: new Date().toISOString() };
        if (markersCalibrated()) {
          const g = state.world.fromWorld(at.sx, at.sy);
          entry.x = +g[0].toFixed(2); entry.z = +g[1].toFixed(2);
        } else {
          entry.raw = true; entry.sx = +at.sx.toFixed(3); entry.sy = +at.sy.toFixed(3);
        }
        list.push(entry);
      }
      if (kind === "spot") { entry.name = name; entry.note = text; } else entry.text = text;
      entry.updated = new Date().toISOString();
      userSave(kind);
      if (!state.cats[kind]) { state.cats[kind] = true; store.set("cats", state.cats); buildChips(); buildCats(); }
      closePopup();
      rebuildMarkers();
      buildSpotList();
    });
    cancel.addEventListener("click", closePopup);
    if (del) {
      let armed = false;
      del.addEventListener("click", () => {
        if (!armed) { armed = true; del.textContent = "もう一度押すと削除"; return; } // two-step instead of a blocking dialog
        const all = userAll(kind);
        all[state.mapKey] = (all[state.mapKey] || []).filter((x) => x.id !== mk.data.id);
        userSave(kind);
        closePopup();
        rebuildMarkers();
        buildSpotList();
      });
    }
    for (const input of [nameIn, ta]) {
      if (!input) continue;
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey || input === nameIn)) { e.preventDefault(); save.click(); }
        if (e.key === "Escape") closePopup();
        e.stopPropagation();
      });
      input.addEventListener("input", () => input.classList.remove("ta-invalid"));
    }
  }
  /** Menu list of this map's spots; clicking one centres the map on it. */
  function buildSpotList() {
    const box = $("#ta-spotlist");
    if (!box) return;
    box.innerHTML = "";
    const cfg = state.cfg;
    const list = cfg ? (state.spots[cfg.key] || []) : [];
    if (!list.length) {
      box.textContent = "まだありません。地図を右クリック →「マイスポット」で追加できます。";
      return;
    }
    for (const sp of list) {
      const b = document.createElement("button");
      b.className = "ta-spotrow";
      const n = document.createElement("b"); n.textContent = sp.name;
      b.appendChild(n);
      if (sp.note) { const nt = document.createElement("span"); nt.textContent = truncate(sp.note, 40); b.appendChild(nt); }
      b.addEventListener("click", () => focusUserMarker("spot", sp.id));
      box.appendChild(b);
    }
  }
  function focusUserMarker(kind, id) {
    if (!state.cats[kind]) { state.cats[kind] = true; store.set("cats", state.cats); buildChips(); buildCats(); rebuildMarkers(); }
    const mk = state.markers.find((m) => m.data.user === kind && m.data.id === id);
    if (!mk) return;
    if (!markerOnActiveLevel(mk.data)) setLevel(levelForMarker(mk.data));
    state.view = { cx: mk.sx, cy: mk.sy, k: clampK(Math.max(state.view.k, state.fitK * 3)) };
    $("#ta-menu").hidden = true;
    schedule();
    requestAnimationFrame(() => onMarkerClick(mk));
  }
  function btn(text, cls) { const b = document.createElement("button"); b.className = cls; b.textContent = text; return b; }

  // ---------------------------------------------------------------- tasks
  function tasksAll() { return (state.data && state.data.tasks) || []; }
  function taskById(id) { return tasksAll().find((t) => t.id === id); }
  function activeTasks() { return tasksAll().filter((t) => state.taskTracked.has(t.id) && !state.taskDone.has(t.id)); }
  function saveTaskState() {
    store.set("taskTracked", [...state.taskTracked]);
    store.set("taskDone", [...state.taskDone]);
  }
  /** Map points of the shown (tracked, not completed) tasks on this map. */
  function taskMarkers(cfg, md, inB) {
    const key = apiKeyFor(cfg);
    const out = [];
    const names = (state.data && state.data.itemNames) || {};
    for (const task of activeTasks()) {
      for (const o of task.o) {
        const desc = o.d + (o.opt ? "（任意）" : "");
        for (const z of o.z || []) {
          if (z.m !== key || !inB(z)) continue;
          out.push({ ...z, cat: "task", type: "QZONE", taskId: task.id, name: task.n, sub: "目標：" + desc, area: z.o, lines: null });
        }
        for (const l of o.ql || []) {
          if (l.m !== key) continue;
          for (const p of l.p) {
            const pt = { x: p[0], y: p[1], z: p[2] };
            if (!inB(pt)) continue;
            out.push({ ...pt, cat: "task", type: "QITEM", taskId: task.id, name: o.qi || "タスクアイテム", sub: "タスクアイテムの候補位置", lines: [task.n + "：" + desc] });
          }
        }
        if (o.ids && md.tloot) {
          const want = new Set(o.ids);
          for (const l of md.tloot) {
            const hit = l.ids.filter((id) => want.has(id));
            if (!hit.length || !inB(l)) continue;
            out.push({ x: l.x, y: l.y, z: l.z, cat: "task", type: "QLOOT", taskId: task.id, name: hit.map((id) => names[id] || "アイテム").join(" / "),
              sub: "タスク用アイテムの湧き地点（湧かない場合もあります）", lines: [task.n + "：" + desc] });
          }
        }
      }
    }
    return out;
  }
  function taskMaps(task) {
    const s = new Set();
    if (task.m) s.add(task.m);
    for (const o of task.o) {
      for (const z of o.z || []) s.add(z.m);
      for (const l of o.ql || []) s.add(l.m);
      for (const m of o.maps || []) s.add(m);
    }
    return s;
  }
  function cfgForApiKey(name) { return MAPS.find((m) => m.apiKeys.includes(name)); }
  function mapLabel(name) { const c = cfgForApiKey(name); return c ? c.name : name; }

  function traderName(id) {
    const t = ((state.data && state.data.traders) || []).find((x) => x.id === id);
    return t ? t.n : "その他";
  }
  function buildTaskPanel() {
    const tabs = $("#ta-trtabs");
    tabs.innerHTML = "";
    const tasks = tasksAll();
    const summary = $("#ta-task-summary");
    summary.textContent = tasks.length ? "表示中 " + activeTasks().length + "件・完了 " + state.taskDone.size + "/" + tasks.length : "";
    if (!tasks.length) {
      $("#ta-tasklist").innerHTML = '<p class="ta-small">タスクデータがまだありません。メニュー →「tarkov.dev から更新」で取得できます。</p>';
      updateTaskBadges();
      return;
    }
    const traders = ((state.data && state.data.traders) || []).filter((tr) => tasks.some((t) => t.tr === tr.id));
    const addTab = (id, label, count) => {
      const b = document.createElement("button");
      b.className = "ta-trtab";
      b.setAttribute("aria-pressed", String(state.taskTrader === id));
      b.textContent = label;
      if (count) { const c = document.createElement("span"); c.textContent = count; b.appendChild(c); }
      b.addEventListener("click", () => { state.taskTrader = id; store.set("taskTrader", id); buildTaskPanel(); });
      tabs.appendChild(b);
    };
    addTab("__shown", "表示中", activeTasks().length);
    for (const tr of traders) addTab(tr.id, tr.n, tasks.filter((t) => t.tr === tr.id && state.taskTracked.has(t.id) && !state.taskDone.has(t.id)).length);
    if (state.taskTrader !== "__shown" && !traders.some((t) => t.id === state.taskTrader)) state.taskTrader = "__shown";
    renderTaskList();
    updateTaskBadges();
  }
  function renderTaskList() {
    const box = $("#ta-tasklist");
    box.innerHTML = "";
    const f = state.taskFilter;
    const q = ($("#ta-task-search").value || "").trim().toLowerCase();
    const here = state.cfg ? apiKeyFor(state.cfg) : null;
    let list = tasksAll();
    if (q) list = list.filter((t) => t.n.toLowerCase().includes(q) || t.nn.includes(q));
    else if (state.taskTrader === "__shown") list = list.filter((t) => state.taskTracked.has(t.id));
    else list = list.filter((t) => t.tr === state.taskTrader);
    if (f.thisMap && here) list = list.filter((t) => taskMaps(t).has(here));
    if (f.hideDone) list = list.filter((t) => !state.taskDone.has(t.id));
    if (!list.length) {
      box.innerHTML = '<p class="ta-small">' + (state.taskTrader === "__shown" && !q ? "「表示」にチェックしたタスクがここに並びます。上のトレーダーを選んでタスクを探してください。" : "該当するタスクはありません。") + "</p>";
      return;
    }
    const frag = document.createDocumentFragment();
    for (const task of list) frag.appendChild(taskRow(task, here, q || state.taskTrader === "__shown"));
    box.appendChild(frag);
  }
  function taskRow(task, here, showTrader) {
    const done = state.taskDone.has(task.id), shown = state.taskTracked.has(task.id);
    const row = document.createElement("div");
    row.className = "ta-task" + (done ? " ta-done" : "") + (shown ? " ta-shown" : "");
    const head = document.createElement("div");
    head.className = "ta-task-head";
    const show = document.createElement("label");
    show.className = "ta-tk-show";
    show.title = "地図に表示";
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = shown;
    cb.addEventListener("change", () => {
      if (cb.checked) {
        state.taskTracked.add(task.id);
        // newly selected: its markers start highlighted again
        for (const k of [...state.hlOff]) if (k.startsWith(task.id + "|")) state.hlOff.delete(k);
        saveHlOff();
      } else state.taskTracked.delete(task.id);
      saveTaskState(); onTasksChanged();
    });
    show.append(cb, "表示");
    const name = document.createElement("button");
    name.className = "ta-tk-name";
    name.textContent = task.n;
    name.addEventListener("click", () => { if (state.taskOpen.has(task.id)) state.taskOpen.delete(task.id); else state.taskOpen.add(task.id); renderTaskList(); });
    const meta = document.createElement("div");
    meta.className = "ta-tk-meta";
    const maps = [...taskMaps(task)].map(mapLabel);
    meta.textContent = ["Lv" + task.lv, showTrader ? traderName(task.tr) : "", [...new Set(maps)].join("／"), task.k ? "Kappa" : "", task.lk ? "Lightkeeper" : ""].filter(Boolean).join("　");
    const dn = document.createElement("label");
    dn.className = "ta-tk-done";
    const cd = document.createElement("input"); cd.type = "checkbox"; cd.checked = done;
    cd.addEventListener("change", () => {
      if (cd.checked) state.taskDone.add(task.id); else state.taskDone.delete(task.id);
      saveTaskState(); onTasksChanged();
    });
    dn.append(cd, "完了");
    const mid = document.createElement("div");
    mid.className = "ta-tk-mid";
    mid.append(name, meta);
    head.append(show, mid, dn);
    row.appendChild(head);
    if (state.taskOpen.has(task.id)) row.appendChild(taskDetails(task, here));
    return row;
  }
  function taskDetails(task, here) {
    const ul = document.createElement("ul");
    ul.className = "ta-tk-objs";
    for (const o of task.o) {
      const li = document.createElement("li");
      const d = document.createElement("div");
      d.textContent = o.d || o.t;
      if (o.opt) { const s = document.createElement("span"); s.className = "ta-tk-tag"; s.textContent = "任意"; d.appendChild(s); }
      li.appendChild(d);
      const extra = [];
      if (o.it && o.it.length) extra.push(o.it.join("、") + (o.more ? " ほか" + o.more + "種" : "") + (o.c ? " ×" + o.c : "") + (o.fir ? "（レイド内入手）" : ""));
      if (o.qi) extra.push("タスクアイテム：" + o.qi);
      if (extra.length) { const e = document.createElement("div"); e.className = "ta-tk-sub"; e.textContent = extra.join(" ／ "); li.appendChild(e); }
      // where to look: buttons per map that has zones / item positions / item spawns
      const locMaps = new Map();
      for (const z of o.z || []) locMaps.set(z.m, (locMaps.get(z.m) || 0) + 1);
      for (const l of o.ql || []) locMaps.set(l.m, (locMaps.get(l.m) || 0) + l.p.length);
      if (o.ids) {
        for (const [name, md] of Object.entries((state.data && state.data.maps) || {})) {
          const n = (md.tloot || []).filter((l) => l.ids.some((id) => o.ids.includes(id))).length;
          if (n) locMaps.set(name, (locMaps.get(name) || 0) + n);
        }
      }
      if (locMaps.size) {
        const r = document.createElement("div");
        r.className = "ta-btnrow";
        for (const [m, n] of locMaps) {
          if (!cfgForApiKey(m)) continue;
          const b = btn(mapLabel(m) + "（" + n + "）で表示", "ta-btn ta-btn-xs" + (m === here ? "" : " ta-btn-sub"));
          b.addEventListener("click", () => showTaskOnMap(task, m));
          r.appendChild(b);
        }
        li.appendChild(r);
      }
      ul.appendChild(li);
    }
    if (task.wiki) {
      const li = document.createElement("li");
      const a = document.createElement("a"); a.href = task.wiki; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Wiki で詳細を見る";
      li.appendChild(a); ul.appendChild(li);
    }
    return ul;
  }
  async function showTaskOnMap(task, mapName) {
    if (!state.taskTracked.has(task.id)) {
      state.taskTracked.add(task.id); saveTaskState();
      for (const k of [...state.hlOff]) if (k.startsWith(task.id + "|")) state.hlOff.delete(k);
      saveHlOff();
    }
    if (!state.cats.task) { state.cats.task = true; store.set("cats", state.cats); }
    const cfg = cfgForApiKey(mapName);
    if (cfg.apiKeys.length > 1) { state.variant[cfg.key] = cfg.apiKeys.indexOf(mapName); store.set("variant", state.variant); }
    if (state.mapKey !== cfg.key || apiKeyFor(cfg) !== mapName) await selectMap(cfg.key);
    else { buildChips(); rebuildMarkers(); }
    buildTaskPanel();
    const mks = state.markers.filter((m) => m.data.taskId === task.id);
    if (!mks.length) return;
    // fit the task's markers on screen
    const xs = mks.map((m) => m.sx), ys = mks.map((m) => m.sy);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const [W, H] = size();
    if (window.innerWidth < 900) $("#ta-taskpanel").hidden = true; // narrow screens: get the panel out of the way
    // the task panel covers the left side of the map: fit into the part that stays visible
    const panel = $("#ta-taskpanel");
    const cover = panel.hidden ? 0 : Math.max(0, panel.getBoundingClientRect().right - mapEl.getBoundingClientRect().left);
    const vw = Math.max(W - cover, 200);
    const k = clampK(Math.min(vw / Math.max(x1 - x0, 1), H / Math.max(y1 - y0, 1)) * 0.75);
    const kk = Math.min(k, clampK(state.fitK * 6));
    state.view = { cx: (x0 + x1) / 2 - cover / 2 / kk, cy: (y0 + y1) / 2, k: kk };
    if (mks.length === 1 && !markerOnActiveLevel(mks[0].data)) setLevel(levelForMarker(mks[0].data));
    schedule();
  }
  function onTasksChanged() {
    buildTaskPanel();
    buildChips();
    rebuildMarkers();
  }
  function updateTaskBadges() {
    const act = activeTasks();
    $("#ta-task-badge").textContent = act.length ? act.length : "";
    for (const tab of document.querySelectorAll(".ta-tab")) {
      const cfg = MAP_BY_KEY[tab.dataset.key];
      const n = act.filter((t) => cfg.apiKeys.some((k) => taskMaps(t).has(k))).length;
      let b = tab.querySelector(".ta-tab-badge");
      if (!n) { if (b) b.remove(); continue; }
      if (!b) { b = document.createElement("span"); b.className = "ta-tab-badge"; tab.appendChild(b); }
      b.textContent = n;
      b.title = "表示中のタスク " + n + "件";
    }
  }
  $("#ta-btn-tasks").addEventListener("click", () => {
    const p = $("#ta-taskpanel");
    p.hidden = !p.hidden;
    if (!p.hidden) { $("#ta-menu").hidden = true; buildTaskPanel(); }
  });
  $("#ta-taskpanel").addEventListener("click", (e) => { if (e.target.closest("[data-act=close]")) $("#ta-taskpanel").hidden = true; });
  $("#ta-task-search").addEventListener("input", () => renderTaskList());
  $("#ta-task-search").addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.target.value = ""; renderTaskList(); } });
  for (const [id, key] of [["#ta-task-thismap", "thisMap"], ["#ta-task-hidedone", "hideDone"]]) {
    $(id).checked = !!state.taskFilter[key];
    $(id).addEventListener("change", (e) => { state.taskFilter[key] = e.target.checked; store.set("taskFilter", state.taskFilter); renderTaskList(); });
  }

  // ---------------------------------------------------------------- view
  const mapEl = $("#ta-map");
  let raf = 0;
  function size() { return [mapEl.clientWidth, mapEl.clientHeight]; }
  function schedule() { if (!raf) raf = requestAnimationFrame(render); }
  function render() {
    raf = 0;
    if (!state.root) return;
    const [W, H] = size();
    const v = state.view;
    const w = W / v.k, h = H / v.k;
    const rect = [v.cx - w / 2, v.cy - h / 2, w, h];
    state.root.setAttribute("viewBox", rect.join(" "));
    if (state.mode === "sat") tiles.update(v.k, rect);
    positionMarkers();
    positionPopup();
    updateStatus();
    saveViewSoon();
  }
  function toScreen(sx, sy) {
    const [W, H] = size(), v = state.view;
    return [(sx - v.cx) * v.k + W / 2, (sy - v.cy) * v.k + H / 2];
  }
  function toSvgPt(px, py) {
    const [W, H] = size(), v = state.view;
    return [(px - W / 2) / v.k + v.cx, (py - H / 2) / v.k + v.cy];
  }
  function positionMarkers() {
    const W = mapEl.clientWidth;
    const H = mapEl.clientHeight;
    for (const mk of state.markers) {
      const [x, y] = toScreen(mk.sx, mk.sy);
      // skip work for markers outside the viewport (containers can number in the hundreds)
      const out = x < -80 || y < -60 || x > W + 80 || y > H + 60;
      if (out !== mk.out) { mk.out = out; mk.el.style.display = out ? "none" : ""; }
      if (out) continue;
      mk.el.style.transform = `translate(${(x + mk.nudge).toFixed(1)}px, ${y.toFixed(1)}px)`;
      // keep labels readable at the right edge: put them on the left of the icon
      if (mk.lw == null) mk.lw = mk.el.lastChild.offsetWidth || 0;
      const flip = x + mk.nudge + 16 + mk.lw > W - 52;
      if (flip !== mk.flip) { mk.flip = flip; mk.el.classList.toggle("ta-flip", flip); }
    }
  }
  function positionPopup() {
    const pop = $("#ta-popup");
    if (pop.hidden) return;
    let sx, sy, nudge = 0;
    if (state.popupFor) { sx = state.popupFor.sx; sy = state.popupFor.sy; nudge = state.popupFor.nudge; }
    else if (state.popupAt) { sx = state.popupAt.sx; sy = state.popupAt.sy; }
    else return;
    const [W, H] = size();
    let [x, y] = toScreen(sx, sy);
    x += nudge;
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = x - pw / 2, top = y - ph - 18;
    if (top < 4) top = y + 18;
    left = Math.max(4, Math.min(W - pw - 4, left));
    top = Math.max(4, Math.min(H - ph - 4, top));
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  }
  function computeFitK() {
    const [W, H] = size();
    const e = state.space.extent;
    state.fitK = Math.min(W / e[2], H / e[3]) * 0.96;
  }
  function fit() {
    if (!state.space) return;
    computeFitK();
    const e = state.space.extent;
    state.view = { cx: e[0] + e[2] / 2, cy: e[1] + e[3] / 2, k: state.fitK };
    schedule();
  }
  function clampK(k) { return Math.max(state.fitK * 0.5, Math.min(state.fitK * 48, k)); }
  function zoomAt(px, py, factor) {
    const [sx, sy] = toSvgPt(px, py);
    const k = clampK(state.view.k * factor);
    const [W, H] = size();
    state.view = { k, cx: sx - (px - W / 2) / k, cy: sy - (py - H / 2) / k };
    schedule();
  }
  let saveTimer = 0;
  function saveViewSoon() {
    clearTimeout(saveTimer);
    const key = state.mapKey, world = state.space && state.space.world;
    saveTimer = setTimeout(() => {
      const views = store.get("views2", {});
      views[key] = { world, cx: state.view.cx, cy: state.view.cy, rel: state.view.k / state.fitK };
      store.set("views2", views);
    }, 400);
  }

  // ---------------------------------------------------------------- input
  mapEl.addEventListener("wheel", (e) => {
    if (!state.root || e.target.closest("#ta-popup")) return;
    e.preventDefault();
    const r = mapEl.getBoundingClientRect();
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * 0.0016));
  }, { passive: false });

  let drag = null;
  mapEl.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") return; // fingers: see "touch" section below
    if (e.button !== 0 || !state.root) return;
    if (e.target.closest(".ta-overlay, #ta-popup")) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: state.view.cx, cy: state.view.cy, moved: false };
    state.justDragged = false;
  });
  mapEl.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 4) {
      drag.moved = true;
      mapEl.setPointerCapture(e.pointerId);
      mapEl.classList.add("ta-dragging");
    }
    if (drag.moved) {
      state.view.cx = drag.cx - dx / state.view.k;
      state.view.cy = drag.cy - dy / state.view.k;
      schedule();
    }
  });
  const endDrag = (e) => {
    if (e.pointerType === "touch") return;
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      state.justDragged = true;
      setTimeout(() => { state.justDragged = false; }, 0);
    } else if (!e.target.closest(".ta-mk, .ta-overlay, #ta-popup")) {
      closePopup();
    }
    mapEl.classList.remove("ta-dragging");
    drag = null;
  };
  mapEl.addEventListener("pointerup", endDrag);
  mapEl.addEventListener("pointercancel", endDrag);
  mapEl.addEventListener("contextmenu", (e) => {
    if (e.target.closest(".ta-overlay, #ta-popup") || !state.root) return;
    e.preventDefault();
    if (Date.now() - touch.lpAt < 1200) return; // Android also sends contextmenu after our own long-press
    const r = mapEl.getBoundingClientRect();
    const [sx, sy] = toSvgPt(e.clientX - r.left, e.clientY - r.top);
    selectMarker(null);
    openEditor(store.get("newKind", "spot"), null, { sx, sy });
  });

  // ---------------------------------------------------------------- touch (phones / tablets only)
  // One finger drags, two fingers pinch-zoom around their midpoint, a long press adds a spot
  // (or edits your own spot/memo), a double tap zooms in. Mouse input never reaches this code.
  const touch = { pts: new Map(), drag: null, pinch: null, lpTimer: 0, lpAt: 0, lastTap: null };
  function touchPoint(e) { const r = mapEl.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function startPinch() {
    const [a, b] = [...touch.pts.values()];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    touch.pinch = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k0: state.view.k, anchor: toSvgPt(mid[0], mid[1]) };
  }
  mapEl.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !state.root) return;
    if (e.target.closest(".ta-overlay, #ta-popup")) return;
    touch.pts.set(e.pointerId, touchPoint(e));
    clearTimeout(touch.lpTimer);
    if (touch.pts.size === 1) {
      const [x, y] = touchPoint(e);
      touch.drag = { id: e.pointerId, x, y, cx: state.view.cx, cy: state.view.cy, moved: false, target: e.target };
      touch.lpTimer = setTimeout(() => {
        if (!touch.drag || touch.drag.moved || touch.pts.size !== 1) return;
        touch.lpAt = Date.now();
        state.justDragged = true; // swallow the click that follows the long press
        setTimeout(() => { state.justDragged = false; }, 400);
        if (navigator.vibrate) { try { navigator.vibrate(15); } catch (err) { /* ignore */ } }
        const mkEl = touch.drag.target.closest(".ta-mk");
        const mk = mkEl && state.markers.find((m) => m.el === mkEl);
        if (mk && mk.data.user) { openEditor(mk.data.user, mk); return; }
        if (mk) return;
        const [sx, sy] = toSvgPt(x, y);
        selectMarker(null);
        openEditor(store.get("newKind", "spot"), null, { sx, sy });
      }, 550);
    } else if (touch.pts.size === 2) {
      touch.drag = null;
      startPinch();
    }
  });
  mapEl.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "touch" || !touch.pts.has(e.pointerId)) return;
    touch.pts.set(e.pointerId, touchPoint(e));
    if (touch.pinch && touch.pts.size >= 2) {
      const [a, b] = [...touch.pts.values()];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const k = clampK(touch.pinch.k0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / touch.pinch.d0);
      const [W, H] = size();
      // keep the map point that was under the fingers under their (moving) midpoint
      state.view = { k, cx: touch.pinch.anchor[0] - (mid[0] - W / 2) / k, cy: touch.pinch.anchor[1] - (mid[1] - H / 2) / k };
      schedule();
      return;
    }
    const d = touch.drag;
    if (!d || d.id !== e.pointerId) return;
    const [x, y] = touch.pts.get(e.pointerId);
    const dx = x - d.x, dy = y - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 8) {
      d.moved = true;
      clearTimeout(touch.lpTimer);
      try { mapEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
    if (d.moved) {
      state.view.cx = d.cx - dx / state.view.k;
      state.view.cy = d.cy - dy / state.view.k;
      schedule();
    }
  });
  const touchEnd = (e) => {
    if (e.pointerType !== "touch" || !touch.pts.has(e.pointerId)) return;
    const [x, y] = touch.pts.get(e.pointerId);
    touch.pts.delete(e.pointerId);
    clearTimeout(touch.lpTimer);
    if (touch.pinch) {
      if (touch.pts.size < 2) touch.pinch = null;
      if (touch.pts.size === 1) {
        // continue as a drag with the finger that stays down
        const [id, p] = [...touch.pts.entries()][0];
        touch.drag = { id, x: p[0], y: p[1], cx: state.view.cx, cy: state.view.cy, moved: true, target: e.target };
      }
      state.justDragged = true;
      setTimeout(() => { state.justDragged = false; }, 0);
      return;
    }
    const d = touch.drag;
    touch.drag = null;
    if (!d || d.id !== e.pointerId || e.type === "pointercancel") return;
    if (d.moved) {
      state.justDragged = true;
      setTimeout(() => { state.justDragged = false; }, 0);
      return;
    }
    if (Date.now() - touch.lpAt < 600) return; // was a long press
    if (d.target.closest(".ta-mk")) return;   // a tap on a marker opens its popup (click event)
    // double tap on the map zooms in, single tap closes the popup
    const t = Date.now();
    if (touch.lastTap && t - touch.lastTap.t < 320 && Math.hypot(x - touch.lastTap.x, y - touch.lastTap.y) < 30) {
      touch.lastTap = null;
      zoomAt(x, y, 2);
    } else {
      touch.lastTap = { t, x, y };
      closePopup();
    }
  };
  mapEl.addEventListener("pointerup", touchEnd);
  mapEl.addEventListener("pointercancel", touchEnd);

  $("#ta-zoom").addEventListener("click", (e) => {
    const act = e.target.closest("button") && e.target.closest("button").dataset.act;
    const [W, H] = size();
    if (act === "zin") zoomAt(W / 2, H / 2, 1.6);
    if (act === "zout") zoomAt(W / 2, H / 2, 1 / 1.6);
    if (act === "reset") fit();
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select")) return;
    if (!$("#ta-welcome").hidden) { if (e.key === "Escape") closeWelcome(); return; }
    if (window.TA_PRICES && window.TA_PRICES.isOpen()) return; // price screen has its own keys (js/prices.js)
    const [W, H] = size();
    if (e.key === "r" || e.key === "R" || e.key === "0") fit();
    else if (e.key === "+" || e.key === "=" || e.key === ";") zoomAt(W / 2, H / 2, 1.6);
    else if (e.key === "-") zoomAt(W / 2, H / 2, 1 / 1.6);
    else if (e.key === "PageUp") { e.preventDefault(); stepLevel(1); }
    else if (e.key === "PageDown") { e.preventDefault(); stepLevel(-1); }
    else if (e.key === "m" || e.key === "M") toggleMode();
    else if (e.key === "t" || e.key === "T") $("#ta-btn-tasks").click();
    else if (e.key === "h" || e.key === "H") { if (e.shiftKey) clearHl(); else if (state.selected && !state.selected.data.memo) toggleHl(state.selected); }
    else if (e.key === "Escape") { closePopup(); $("#ta-menu").hidden = true; $("#ta-taskpanel").hidden = true; }
  });

  new ResizeObserver(() => {
    if (!state.root) return;
    const rel = state.view.k / state.fitK;
    computeFitK();
    state.view.k = state.fitK * rel;
    schedule();
  }).observe(mapEl);

  // ---------------------------------------------------------------- map switching
  let loadSeq = 0;
  async function selectMap(key, keepView) {
    const cfg = MAP_BY_KEY[key] || MAPS[0];
    const seq = ++loadSeq;
    const prev = { key: state.mapKey, world: state.space && state.space.world, view: { ...state.view }, rel: state.view.k / state.fitK };
    state.mapKey = cfg.key;
    state.cfg = cfg;
    state.mode = preferredMode(cfg);
    store.set("map", cfg.key);
    for (const t of document.querySelectorAll(".ta-tab")) t.setAttribute("aria-selected", String(t.dataset.key === cfg.key));
    if (PHONE.matches) { const t = document.querySelector(".ta-tab[aria-selected=true]"); if (t) t.scrollIntoView({ inline: "center", block: "nearest" }); }
    closePopup();
    tiles.detach();
    $("#ta-svgwrap").innerHTML = "";
    $("#ta-markers").innerHTML = "";
    state.root = null;
    state.mapSvg = null;
    state.space = null;
    state.markers = [];
    state.level = null;
    state.world = makeWorld(cfg);
    buildLevelButtons();
    buildChips();
    showNotice("");
    if (!state.mode) {
      showNotice(cfg.name + "：配布元にSVGマップも衛星画像もないため未実装です。架空の地形による代用は行っていません。", true);
      updateStatus();
      return;
    }
    let text = null;
    if (state.mode === "svg") {
      try { text = await loadSvg(cfg.key); } catch (e) { showNotice(e.message, true); return; }
      if (seq !== loadSeq) return; // user switched again while loading
    }
    const root = document.createElementNS(SVGNS, "svg");
    root.setAttribute("id", "ta-root");
    root.setAttribute("preserveAspectRatio", "none");
    $("#ta-svgwrap").appendChild(root);
    state.root = root;
    if (state.mode === "svg") {
      const tmp = document.createElement("div");
      tmp.innerHTML = text;
      const svg = tmp.querySelector("svg");
      const vb = svg.getAttribute("viewBox").trim().split(/[\s,]+/).map(Number);
      // place the map: calibrated → its tarkov.dev bounds box; otherwise its own coordinates
      const box = cfg.svgCalibrated ? state.world.box(cfg.svgBounds) : vb;
      svg.setAttribute("x", box[0]);
      svg.setAttribute("y", box[1]);
      svg.setAttribute("width", box[2]);
      svg.setAttribute("height", box[3]);
      svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
      svg.setAttribute("overflow", "visible");
      root.appendChild(svg);
      state.mapSvg = svg;
      state.space = { world: cfg.svgCalibrated, extent: box };
    } else {
      const box = state.world.box(cfg.bounds);
      tiles.attach(cfg, root, box);
      state.space = { world: true, extent: box };
    }
    buildLevelButtons();
    const levels = levelsForMode();
    const savedLv = store.get("level", {})[cfg.key];
    state.level = savedLv != null ? (levels.find((l) => l.id === savedLv) || null) : (levels.find((l) => l.show) || null);
    applyLevel();
    // view: same map & same space (mode switch) → keep; else restore saved; else fit
    computeFitK();
    if (keepView && prev.key === cfg.key && prev.world && state.space.world) {
      state.view = { cx: prev.view.cx, cy: prev.view.cy, k: clampK(prev.view.k) };
    } else {
      fit();
      const v = store.get("views2", {})[cfg.key];
      if (v && v.world === state.space.world && isFinite(v.cx) && isFinite(v.rel)) state.view = { cx: v.cx, cy: v.cy, k: clampK(state.fitK * v.rel) };
    }
    buildChips();
    buildCats();
    rebuildMarkers();
    buildSpotList();
    if (!$("#ta-taskpanel").hidden) renderTaskList(); else updateTaskBadges();
    updateNotice();
    schedule();
  }
  function toggleMode() {
    const cfg = state.cfg;
    if (!cfg) return;
    const avail = modesOf(cfg);
    if (avail.length < 2) return;
    const next = state.mode === "sat" ? "svg" : "sat";
    state.modes[cfg.key] = next;
    store.set("modes", state.modes);
    store.set("modeDefault", next);
    selectMap(cfg.key, true);
  }

  let noticeTimer = 0;
  function showNotice(text, big) {
    const n = $("#ta-notice");
    clearTimeout(noticeTimer);
    n.textContent = text;
    n.classList.toggle("ta-big", !!big);
    n.style.opacity = "";
    n.hidden = !text;
    // small notices fade out so they never cover the map for long
    if (text && !big) noticeTimer = setTimeout(() => { n.style.opacity = "0"; }, 7000);
  }
  function updateNotice() {
    const cfg = state.cfg;
    if (!cfg || !state.root) return;
    if (!markersCalibrated()) {
      const n = rawExtracts(cfg).length;
      showNotice(cfg.name + "：この図（SVG）はゲーム座標との対応値が配布元にないため、脱出地点を表示していません" +
        (cfg.tiles ? "。「衛星」表示に切り替えると表示できます" : "") + (n ? "（データ" + n + "件取得済み）" : "") + "。");
    } else if (state.cats.extract && !extractsFor(cfg).length) {
      showNotice("このマップの脱出地点データは未取得です。メニュー →「tarkov.dev から更新」で取得できます。");
    } else showNotice("");
  }

  // ---------------------------------------------------------------- UI building
  function buildTabs() {
    const nav = $("#ta-maptabs");
    for (const m of MAPS) {
      const b = document.createElement("button");
      const avail = modesOf(m);
      b.className = "ta-tab" + (avail.length ? "" : " ta-unavailable");
      b.dataset.key = m.key;
      b.textContent = m.name.replace("Streets of Tarkov", "Streets");
      b.title = m.name + (avail.length ? (m.tiles ? (m.svg ? "（図・衛星）" : "（衛星のみ）") : "（図のみ）") : "（未実装）");
      b.setAttribute("role", "tab");
      b.addEventListener("click", () => selectMap(m.key));
      nav.appendChild(b);
    }
  }
  function chipButton(type, label, title, pressed, onClick, cat) {
    const b = document.createElement("button");
    b.className = "ta-chip";
    if (type) b.dataset.type = type;
    if (cat) b.dataset.cat = cat;
    b.innerHTML = (type ? '<span class="ta-dot">' + window.TA_ICONS.svg(type, 18) + "</span>" : "") + '<span class="ta-cn"></span><span class="ta-cnt"></span>';
    b.querySelector(".ta-cn").textContent = label;
    b.title = title;
    if (pressed != null) b.setAttribute("aria-pressed", String(pressed));
    b.addEventListener("click", onClick);
    return b;
  }
  function group(cls, label) {
    const g = document.createElement("div");
    g.className = "ta-grp " + cls;
    if (label) g.setAttribute("aria-label", label);
    return g;
  }
  /** Toolbar: row 1 = view + extracts + labels, row 2 = point layers. */
  const ACTIONS = document.querySelector(".ta-actions");

  // ---------------------------------------------------------------- in-game clock
  // Tarkov time runs at 7× real time and is the same for everyone:
  //   tarkov = (real ms × 7 + 3 h) mod 24 h, the second raid time is +12 h.
  // (method from tarkov.dev src/components/Time.jsx / github.com/adamburgess/tarkov-time)
  const CLOCK = document.createElement("div");
  CLOCK.id = "ta-clock";
  CLOCK.className = "ta-overlay";
  CLOCK.title = "ゲーム内時刻（レイド選択画面の2つの時間帯）と、昼夜が切り替わるまでの現実の残り時間（夜＝ゲーム内 22:00〜5:00）。クリックで時刻合わせ";
  CLOCK.innerHTML = '<div class="ta-clk-body"></div>' +
    '<form class="ta-clk-set" hidden><div class="ta-clk-set-t">時刻合わせ</div>' +
    '<p>レイド選択画面に出ている時刻（左右どちらでも可）を入力してください。</p>' +
    '<div class="ta-clk-row"><input type="time" required aria-label="ゲーム内の時刻"><button class="ta-btn" type="submit">合わせる</button></div>' +
    '<div class="ta-clk-row ta-clk-row2"><span class="ta-clk-adj"></span><button class="ta-btn ta-btn-sub" type="button" data-act="reset">補正なしに戻す</button><button class="ta-btn ta-btn-sub" type="button" data-act="close">閉じる</button></div></form>';
  document.querySelector("#ta-map").appendChild(CLOCK);
  const CLK_BODY = CLOCK.querySelector(".ta-clk-body"), CLK_SET = CLOCK.querySelector(".ta-clk-set");
  // clicks / drags / wheel on the clock must not pan or zoom the map
  for (const t of ["pointerdown", "pointerup", "click", "dblclick", "wheel", "contextmenu"]) CLOCK.addEventListener(t, (e) => e.stopPropagation());
  const SUN = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="#ffd25a"/><g stroke="#ffd25a" stroke-width="2" stroke-linecap="round"><path d="M12 2.4v2.6M12 19v2.6M2.4 12H5M19 12h2.6M5.2 5.2l1.8 1.8M17 17l1.8 1.8M18.8 5.2 17 7M7 17l-1.8 1.8"/></g></svg>';
  const MOON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#9fb8ff" d="M15.4 3.2a8.8 8.8 0 1 0 5.4 14.6A7.4 7.4 0 0 1 15.4 3.2Z"/></svg>';
  // In-game clock = real UTC time × 7 (+ offset). The long-standing community formula adds 3 h (MSK);
  // since late 2026 the game reads 3 h earlier than that (user-checked 2026-12-15), so the base offset is 0.
  // ta.clockAdj = extra correction (ms) the user set with 時刻合わせ.
  const CLOCK_BASE = 0;
  let clockAdj = Number(store.get("clockAdj", 0)) || 0;
  function tarkovMs(realMs, second) {
    const day = 864e5;
    return (((realMs * 7 + CLOCK_BASE + clockAdj + (second ? 12 * 36e5 : 0)) % day) + day) % day;
  }
  function adjText() {
    if (!clockAdj) return "補正なし";
    const m = Math.round(Math.abs(clockAdj) / 6e4);
    return "補正 " + (clockAdj > 0 ? "+" : "−") + Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  }
  function openClockSet() {
    CLK_SET.hidden = false;
    CLK_SET.querySelector(".ta-clk-adj").textContent = adjText();
    const a = tarkovMs(Date.now(), false), z = (n) => String(n).padStart(2, "0");
    const inp = CLK_SET.querySelector("input");
    inp.value = z(Math.floor(a / 36e5)) + ":" + z(Math.floor(a / 6e4) % 60);
    inp.focus();
  }
  CLK_BODY.addEventListener("click", () => { if (CLK_SET.hidden) openClockSet(); else CLK_SET.hidden = true; });
  CLK_SET.addEventListener("submit", (e) => {
    e.preventDefault();
    const [h, m] = CLK_SET.querySelector("input").value.split(":").map(Number);
    if (!isFinite(h) || !isFinite(m)) return;
    // the two raid clocks are 12 h apart: correct by the smallest shift that makes either of them read the entered time
    const half = 12 * 36e5, now = tarkovMs(Date.now(), false);
    let diff = (((h * 36e5 + m * 6e4) - now) % half + half) % half;
    if (diff > half / 2) diff -= half;
    clockAdj = Math.round((clockAdj + diff) / 6e4) * 6e4;
    clockAdj = ((clockAdj % 864e5) + 864e5 + 432e5) % 864e5 - 432e5; // keep within ±12 h
    store.set("clockAdj", clockAdj);
    CLK_SET.querySelector(".ta-clk-adj").textContent = adjText();
    updateClock();
    showNotice("ゲーム内時刻を合わせました（" + adjText() + "）");
    CLK_SET.hidden = true;
  });
  CLK_SET.addEventListener("click", (e) => {
    const act = e.target.dataset && e.target.dataset.act;
    if (act === "close") CLK_SET.hidden = true;
    if (act === "reset") { clockAdj = 0; store.set("clockAdj", 0); CLK_SET.querySelector(".ta-clk-adj").textContent = adjText(); updateClock(); }
  });
  CLK_SET.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") CLK_SET.hidden = true; });
  function hms(ms) {
    const t = Math.floor(ms / 1000), z = (n) => String(n).padStart(2, "0");
    return z(Math.floor(t / 3600)) + ":" + z(Math.floor(t / 60) % 60) + ":" + z(t % 60);
  }
  const NIGHT_FROM = 22, NIGHT_TO = 5; // in-game hours
  const isNight = (ms) => { const h = ms / 36e5; return h >= NIGHT_FROM || h < NIGHT_TO; };
  /** real milliseconds until the next day/night switch for an in-game time */
  function untilSwitch(ms) {
    const target = (isNight(ms) ? NIGHT_TO : NIGHT_FROM) * 36e5;
    const diff = (target - ms + 864e5) % 864e5;
    return diff / 7;
  }
  function clockPart(ms, text, countdown) {
    const night = isNight(ms);
    let html = '<div class="ta-clk' + (night ? " ta-night" : "") + '">' + (night ? MOON : SUN) + "<b>" + text + "</b>";
    if (countdown) html += '<span class="ta-clk-left">' + (night ? "朝まで" : "夜まで") + " <i>" + hms(untilSwitch(ms)).replace(/^00:/, "") + "</i></span>";
    return html + "</div>";
  }
  function updateClock() {
    const key = state.cfg ? state.cfg.key : "";
    CLOCK.hidden = !state.root;
    if (key === "lab") { CLK_BODY.innerHTML = '<div class="ta-clk-note">The Lab は屋内のため時刻なし</div>'; return; }
    if (key === "factory") {
      CLK_BODY.innerHTML = clockPart(15.47 * 36e5, "15:28", false) + clockPart(3.47 * 36e5, "03:28", false) + '<div class="ta-clk-note">Factory は時刻固定</div>';
      return;
    }
    const now = Date.now();
    const a = tarkovMs(now, false), b = tarkovMs(now, true);
    CLK_BODY.innerHTML = clockPart(a, hms(a), true) + clockPart(b, hms(b), true);
  }
  setInterval(updateClock, 250);
  const LANDSCAPE = window.matchMedia("(min-aspect-ratio: 1/1)");
  // phones / small tablets (touch screen and narrow): compact layout in css/app.css "phone" section
  const PHONE = window.matchMedia("(pointer: coarse) and (max-width: 900px), (pointer: coarse) and (max-height: 500px)");
  function placeActions() {
    if (LANDSCAPE.matches || PHONE.matches) document.querySelector("#ta-actslot").appendChild(ACTIONS);
    else { const r1 = document.querySelector("#ta-filters .ta-row1"); (r1 || document.querySelector("#ta-filters")).appendChild(ACTIONS); }
  }
  LANDSCAPE.addEventListener("change", placeActions);
  PHONE.addEventListener("change", placeActions);
  function buildChips() {
    const box = $("#ta-filters");
    box.innerHTML = "";
    const cfg = state.cfg;
    if (!cfg || !state.mode) { box.appendChild(ACTIONS); placeActions(); updateClock(); return; }
    const row1 = group("ta-row1"), row2 = group("ta-row2", "表示する地点");
    // abstract / satellite switch
    if (modesOf(cfg).length > 1) {
      const seg = document.createElement("div");
      seg.className = "ta-seg";
      seg.title = "表示の切替（M キー）。同じ縮尺・位置のまま切り替わります";
      for (const [m, label] of [["svg", "図"], ["sat", "衛星"]]) {
        const b = document.createElement("button");
        b.textContent = label;
        b.setAttribute("aria-pressed", String(state.mode === m));
        b.addEventListener("click", () => { if (state.mode !== m) toggleMode(); });
        seg.appendChild(b);
      }
      row1.appendChild(seg);
    }
    if (markersCalibrated()) {
      const ex = group("ta-grp-ex", "脱出地点");
      ex.appendChild(chipButton(null, "脱出", "脱出地点の表示切替", !!state.cats.extract, () => setCat("extract", !state.cats.extract), "extract"));
      if (state.cats.extract) {
        for (const t of Object.keys(EXTRACT_TYPES)) {
          const c = chipButton(t, EXTRACT_TYPES[t].chip, EXTRACT_TYPES[t].label + "の表示切替", !!state.types[t], () => {
            state.types[t] = !state.types[t];
            store.set("types", state.types);
            c.setAttribute("aria-pressed", String(state.types[t]));
            closePopup();
            rebuildMarkers();
          });
          c.classList.add("ta-sub");
          ex.appendChild(c);
        }
      }
      row1.appendChild(ex);
      if (cfg.apiKeys.length > 1) {
        const cur = state.variant[cfg.key] || 0;
        row1.appendChild(chipButton(null, cur ? "21+ レベル" : "〜20 レベル", "Ground Zero のデータ切替（〜20 / 21+）", null, () => {
          state.variant[cfg.key] = cur ? 0 : 1;
          store.set("variant", state.variant);
          buildChips(); rebuildMarkers(); updateNotice();
        }));
      }
    }
    const l = chipButton(null, "名前", "脱出地点・スポット・メモの名前を常に表示（オフ時はマウスを乗せると表示）", state.labels, () => {
      state.labels = !state.labels;
      store.set("labels", state.labels);
      l.setAttribute("aria-pressed", String(state.labels));
      mapEl.classList.toggle("ta-nolabels", !state.labels);
    });
    row1.appendChild(l);
    // point layers (counts show what is drawn on this map)
    for (const c of CATEGORIES) {
      if (!c.impl || c.id === "extract") continue;
      if (!USER_KINDS[c.id] && !markersCalibrated()) continue;
      row2.appendChild(chipButton(c.dot, c.chip, c.label + "の表示切替", !!state.cats[c.id], () => setCat(c.id, !state.cats[c.id]), c.id));
    }
    // task / menu buttons: portrait → right end of toolbar row 1 (row 2 keeps the full width),
    // landscape → right end of the map tab row (the toolbar is one long row there)
    row1.appendChild(ACTIONS);
    updateClock();
    box.append(row1, row2);
    placeActions();
    mapEl.classList.toggle("ta-nolabels", !state.labels);
    updateChips();
  }
  function setCat(id, on) {
    state.cats[id] = on;
    store.set("cats", state.cats);
    closePopup(); buildChips(); buildCats(); rebuildMarkers(); updateNotice();
  }
  function updateChips() {
    const cfg = state.cfg;
    if (!cfg) return;
    if (markersCalibrated()) {
      const all = extractsFor(cfg);
      for (const c of document.querySelectorAll("#ta-filters .ta-chip[data-type]:not([data-cat])")) {
        const n = c.querySelector(".ta-cnt");
        if (n) n.textContent = all.filter((e) => e.type === c.dataset.type).length;
      }
    }
    const md = markersCalibrated() ? mapDataFor(cfg) : {};
    const inB = (e) => inMapBounds(cfg, e);
    const counts = {
      pmcspawn: md.spawns && md.spawns.filter((x) => x.s === "pmc" && inB(x)).length,
      scavspawn: md.spawns && md.spawns.filter((x) => x.s !== "pmc" && state.scavTypes[x.s] && inB(x)).length,
      locked: md.locks && md.locks.filter(inB).length,
      loot: md.loot && md.loot.filter((l) => inB(l) && l.items.some((i) => i.p >= state.lootMin)).length,
      container: md.containers && md.containers.filter((c) => inB(c) && containerOn(c.t)).length,
      hazard: md.hazards && md.hazards.filter(inB).length,
      extract: markersCalibrated() ? extractsFor(cfg).length : 0,
      memo: (state.memos[cfg.key] || []).length,
      spot: (state.spots[cfg.key] || []).length,
      task: markersCalibrated() ? taskMarkers(cfg, md, inB).length : 0,
    };
    for (const c of document.querySelectorAll("#ta-filters .ta-chip[data-cat]")) {
      const v = counts[c.dataset.cat];
      c.querySelector(".ta-cnt").textContent = v == null ? "—" : v;
      c.title = CATEGORIES.find((x) => x.id === c.dataset.cat).label + (v == null ? "（データ未取得：メニュー →「tarkov.dev から更新」）" : "の表示切替");
    }
  }
  /** Menu: detail filters for layers that have options (the on/off toggles live in the toolbar). */
  function buildCats() {
    const box = $("#ta-cats");
    box.innerHTML = "";
    const checkRow = (label, checked, onChange) => {
      const row = document.createElement("label");
      row.className = "ta-cat";
      const cb = document.createElement("input");
      cb.type = "checkbox"; cb.checked = checked;
      cb.addEventListener("change", () => onChange(cb.checked));
      const name = document.createElement("span"); name.textContent = label;
      row.append(cb, name);
      box.appendChild(row);
    };
    const sub = (text) => { const h = document.createElement("h4"); h.className = "ta-h4"; h.textContent = text; box.appendChild(h); };
    sub("SCAVスポーンの内訳");
    for (const [k, label] of Object.entries(SCAV_TYPES)) {
      checkRow(label, !!state.scavTypes[k], (v) => { state.scavTypes[k] = v; store.set("scavTypes", state.scavTypes); closePopup(); rebuildMarkers(); });
    }
    sub("貴重品の基準");
    const row = document.createElement("label");
    row.className = "ta-row";
    row.append("アイテムの基本価格");
    const sel = document.createElement("select");
    for (const v of [10000, 20000, 40000, 70000, 100000, 200000]) {
      const o = document.createElement("option"); o.value = v; o.textContent = priceText(v) + " 以上"; sel.appendChild(o);
    }
    sel.value = state.lootMin;
    sel.addEventListener("change", () => { state.lootMin = +sel.value; store.set("lootMin", state.lootMin); closePopup(); rebuildMarkers(); });
    row.appendChild(sel);
    box.appendChild(row);
    sub("コンテナの種類（このマップ）");
    buildContainerTypes(box);
  }
  function buildContainerTypes(box) {
    const md = state.cfg && markersCalibrated() ? mapDataFor(state.cfg) : {};
    const types = {};
    for (const c of md.containers || []) if (inMapBounds(state.cfg, c)) (types[c.t] = types[c.t] || { n: c.n, count: 0 }).count++;
    const wrap = document.createElement("div");
    wrap.className = "ta-ctypes";
    const keys = Object.keys(types).sort((a, b) => types[b].count - types[a].count);
    if (!keys.length) {
      wrap.textContent = "このマップのコンテナデータはまだありません。";
      box.appendChild(wrap);
      return;
    }
    const tools = document.createElement("div");
    tools.className = "ta-btnrow";
    const setAll = (fn) => { for (const k of keys) state.containerTypes[k] = fn(k); store.set("containerTypes", state.containerTypes); buildCats(); updateChips(); rebuildMarkers(); };
    tools.append(btnAct("主要のみ", () => setAll((k) => DEFAULT_CONTAINER_RE.test(k))), btnAct("すべて", () => setAll(() => true)), btnAct("なし", () => setAll(() => false)));
    wrap.appendChild(tools);
    for (const k of keys) {
      const row = document.createElement("label");
      row.className = "ta-ctype";
      const cb = document.createElement("input");
      cb.type = "checkbox"; cb.checked = containerOn(k);
      cb.addEventListener("change", () => { state.containerTypes[k] = cb.checked; store.set("containerTypes", state.containerTypes); closePopup(); rebuildMarkers(); });
      const ic = document.createElement("span");
      ic.className = "ta-ctype-ico";
      ic.innerHTML = window.TA_ICONS.svg(window.TA_ICONS.containerIcon(k), 20);
      row.append(cb, ic, types[k].n + "（" + types[k].count + "）");
      wrap.appendChild(row);
    }
    box.appendChild(wrap);
  }
  function btnAct(text, fn) { const b = btn(text, "ta-btn ta-btn-sub ta-btn-xs"); b.addEventListener("click", fn); return b; }
  function updateDataInfo() {
    const d = state.data;
    const c = window.TA_DATA.countAll(d);
    const dl = $("#ta-data-info");
    dl.innerHTML = "";
    const item = (k, v) => { const dt = document.createElement("dt"); dt.textContent = k; const dd = document.createElement("dd"); dd.textContent = v; dl.append(dt, dd); };
    item("取得元", d.source);
    item("取得日時", d.fetchedAt || "不明");
    item("件数", c.maps + "マップ　脱出 " + c.extracts + "　スポーン " + c.spawns + "　鍵 " + c.locks + "　コンテナ " + c.containers +
      "　貴重品 " + c.loot + "　危険 " + c.hazards + "　タスク " + c.tasks + (d.prices ? "　価格 " + d.prices.length + "品目" : ""));
  }
  function updateStatus() {
    const cfg = state.cfg;
    const st = $("#ta-status");
    if (!cfg) return;
    const zoom = state.root ? " · ×" + (state.view.k / state.fitK).toFixed(1) : "";
    const src = state.mode === "sat" ? "衛星画像: tarkov.dev" : state.mode === "svg" ? "Map © The Hideout / CC BY-NC-SA 4.0" : cfg.name;
    const data = markersCalibrated() ? " · 脱出地点: tarkov.dev（通常モード, " + (state.data.fetchedAt || "") + "）" : "";
    st.textContent = src + data + zoom;
  }
  function refreshData() {
    updateDataInfo();
    if (state.cfg) { buildChips(); buildCats(); rebuildMarkers(); buildSpotList(); updateNotice(); updateStatus(); }
    buildTaskPanel();
    if (window.TA_PRICES) window.TA_PRICES.refresh();
  }

  // ---------------------------------------------------------------- version / first run
  const APP_VERSION = "1.2.2";
  const CHANGELOG = [
    ["1.2.2", "2026-12-15", "ゲーム内時刻が3時間進んで表示されていたのを修正しました。ずれたときに自分で合わせられる「時刻合わせ」を追加（左上の時計をクリック）。"],
    ["1.2.1", "2026-11-28", "タスクを選んで地図に出した目標地点・アイテムを、最初からハイライトした状態で表示するようにしました。タスク一覧を開いている間は「ハイライト中」の表示が一覧に隠れない位置に出ます。"],
    ["1.2.0", "2026-11-26", "アイテム価格の画面を追加（「価格」ボタン／P キー）。名前・英語名・略称で検索し、フリマ平均・トレーダー買取・1マスあたりの価値を比較できます。価格は「tarkov.dev から更新」を押した時点のものです。"],
    ["1.1.0", "2026-11-26", "スマホ・タブレットのタッチ操作に対応（2本指で拡大縮小、ダブルタップで拡大、長押しでマイスポット追加・編集）。スマホでは画面に合わせた配置に自動で切り替わります（PCの表示は変更なし）。"],
    ["1.0.0", "2026-11-26", "公開版。ハイライト表示（選んだ地点だけを明るく）、カラーテーマ5種、初回の案内、バージョン表示を追加。全マップ・全機能を総点検。"],
    ["0.9", "2026-11-26", "ゲーム内時刻（2つの時間帯）と、昼夜が切り替わるまでの現実の残り時間を表示。"],
    ["0.8", "2026-11-26", "画面を刷新（文字の拡大、ツールバー、マップ名の正式表記、Barlow Condensed）。鍵・コンテナ・危険・脱出地点のアイコンを種類別に。"],
    ["0.7", "2026-11-26", "タスク管理（トレーダー別一覧、選んだタスクの目標地点・アイテム位置を地図に表示）。"],
    ["0.6", "2026-11-26", "マイスポット（名前付きの漁り場所）を追加。"],
    ["0.5", "2026-11-26", "アイコンを図柄に変更、高額貴重品の専用アイコン、ボス名はホバー表示に。"],
    ["0.4", "2026-11-26", "スポーン・鍵・コンテナ・貴重品・危険地点のデータを追加（json.tarkov.dev から取得）。"],
    ["0.3", "2026-11-26", "衛星表示（図と同じ縮尺で切替）、Labyrinth・The Lab の脱出地点に対応。"],
    ["0.2", "2026-11-26", "Ground Zero に他マップの脱出地点が混入する問題を修正、Interchange の地下を表示。"],
    ["0.1", "2026-11-26", "初版。12マップのSVG表示、脱出地点、階層切替、個人メモ。"],
  ];
  $("#ta-version").textContent = "TARKOV ARCHIVE バージョン " + APP_VERSION + "（アプリ本体の更新は zip の上書きで反映されます）";
  $("#ta-changelog").innerHTML = "";
  for (const [v, d, text] of CHANGELOG) {
    const p = document.createElement("p");
    const b = document.createElement("b"); b.textContent = v + "（" + d + "）";
    p.append(b, document.createElement("br"), text);
    $("#ta-changelog").appendChild(p);
  }
  function showWelcome() { $("#ta-welcome").hidden = false; $("#ta-menu").hidden = true; $("#ta-welcome-update").focus(); }
  function closeWelcome() { $("#ta-welcome").hidden = true; store.set("welcomed", APP_VERSION); }
  $("#ta-welcome-close").addEventListener("click", closeWelcome);
  $("#ta-welcome-update").addEventListener("click", () => { closeWelcome(); $("#ta-menu").hidden = false; updateData(); });
  $("#ta-btn-guide").addEventListener("click", showWelcome);
  $("#ta-welcome").addEventListener("click", (e) => { if (e.target.id === "ta-welcome") closeWelcome(); });

  // ---------------------------------------------------------------- themes
  const THEMES = [
    { id: "olive", name: "オリーブドラブ", sw: ["#181b16", "#4f5a2f", "#cdbf8f", "#2a2e25"] },
    { id: "urban", name: "アーバン", sw: ["#171a1d", "#35575a", "#b9c7cc", "#262a2e"] },
    { id: "desert", name: "デザート", sw: ["#1c1813", "#6e5634", "#dcc69a", "#34302a"] },
    { id: "night", name: "ナイト", sw: ["#12161e", "#2f4268", "#aab8d8", "#1d232d"] },
    { id: "woodland", name: "ウッドランド", sw: ["#131a15", "#2f5a3a", "#cbb47a", "#233026"] },
  ];
  function applyTheme(id) {
    if (id && id !== "olive") document.documentElement.dataset.theme = id;
    else delete document.documentElement.dataset.theme;
    store.set("theme", id || "olive");
    buildThemes();
  }
  function buildThemes() {
    const box = $("#ta-themes");
    box.innerHTML = "";
    const cur = store.get("theme", "olive");
    for (const t of THEMES) {
      const b = document.createElement("button");
      b.className = "ta-theme";
      b.setAttribute("aria-pressed", String(cur === t.id));
      const sw = document.createElement("span");
      sw.className = "ta-theme-sw";
      for (const col of t.sw) { const i = document.createElement("i"); i.style.background = col; sw.appendChild(i); }
      b.append(sw, t.name);
      b.addEventListener("click", () => applyTheme(t.id));
      box.appendChild(b);
    }
  }
  buildThemes();

  // ---------------------------------------------------------------- menu
  $("#ta-btn-menu").addEventListener("click", () => { $("#ta-menu").hidden = !$("#ta-menu").hidden; if (!$("#ta-menu").hidden) $("#ta-taskpanel").hidden = true; });
  $("#ta-menu").addEventListener("click", (e) => { if (e.target.closest("[data-act=close]")) $("#ta-menu").hidden = true; });
  $("#ta-lang").value = state.lang;
  $("#ta-lang").addEventListener("change", (e) => {
    state.lang = e.target.value;
    store.set("lang", state.lang);
    $("#ta-update-log").textContent = "名称の言語は次回の「tarkov.dev から更新」で反映されます。";
  });
  $("#ta-btn-update").addEventListener("click", updateData);
  $("#ta-btn-snapshot").addEventListener("click", async () => {
    store.del("extracts");
    await window.TA_DATA.dbDel("dataset");
    state.data = window.TA_SNAPSHOT;
    $("#ta-update-log").textContent = "同梱データ（Streets / Factory）に戻しました。";
    refreshData();
  });
  $("#ta-btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ app: "TARKOV ARCHIVE", version: 2, extracts: state.data, memos: state.memos, spots: state.spots, tasks: { shown: [...state.taskTracked], done: [...state.taskDone] } })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tarkov-archive-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("#ta-file").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const log = $("#ta-update-log");
    try {
      const j = JSON.parse(await f.text());
      const ex = j.extracts || (j.maps ? j : null);
      if (ex && ex.maps) {
        for (const name of Object.keys(ex.maps)) {
          const md = window.TA_DATA.mapData(ex, name);
          for (const [k, list] of Object.entries(md)) {
            if (!Array.isArray(list)) throw new Error(name + "." + k + " は配列である必要があります");
            for (const r of list) if (typeof r.x !== "number" || typeof r.z !== "number") throw new Error(name + "." + k + " の各地点に x, z が必要です");
          }
          for (const r of md.extracts || []) if (!r.name) throw new Error("各脱出地点に name が必要です");
        }
        state.data = { version: 2, source: ex.source || "読み込みファイル（" + f.name + "）", fetchedAt: ex.fetchedAt || "", gameMode: ex.gameMode || "regular", maps: ex.maps,
          tasks: ex.tasks || [], traders: ex.traders || [], itemNames: ex.itemNames || {} };
        await window.TA_DATA.dbSet("dataset", state.data);
      }
      if (j.memos && typeof j.memos === "object") { state.memos = j.memos; store.set("memos", state.memos); }
      if (j.spots && typeof j.spots === "object") { state.spots = j.spots; store.set("spots", state.spots); }
      if (j.tasks && Array.isArray(j.tasks.shown)) { state.taskTracked = new Set(j.tasks.shown); state.taskDone = new Set(j.tasks.done || []); saveTaskState(); }
      log.textContent = "読み込みました：" + f.name;
      refreshData();
    } catch (err) {
      log.textContent = "読み込みに失敗しました：" + err.message;
    }
    e.target.value = "";
  });

  // ---------------------------------------------------------------- boot
  buildTabs();
  state.data = window.TA_SNAPSHOT;
  buildCats();
  loadData().then(() => {
    updateDataInfo();
    updateTaskBadges();
    if (!store.get("welcomed", null)) showWelcome(); // first run (friend's PC): explain the one required step
    return selectMap(store.get("map", "streets"));
  });

  // debugging/automation hook
  window.TA = { applyTheme, toggleHl, clearHl, tarkovMs, untilSwitch, state, rebuildMarkers, buildTaskPanel, showTaskOnMap, selectMap, setLevel, fit, zoomAt, toScreen, toggleMode, tiles, MAP_BY_KEY };
})();
