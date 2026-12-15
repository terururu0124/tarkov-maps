/* TARKOV ARCHIVE — item price search (a separate screen laid over the map; the map is untouched underneath).
   Data: state.data.prices, captured from json.tarkov.dev when the user presses 更新 (see compactPrices in data.js). */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const KEY = "ta.prices";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ q: ui.q, cat: ui.cat, sort: ui.sort })); } catch (e) {} };

  const CATS = [
    { id: "all", label: "すべて" },
    { id: "keys", label: "鍵", types: ["keys"] },
    { id: "barter", label: "バーター", types: ["barter"] },
    { id: "meds", label: "医薬品", types: ["meds"] },
    { id: "provisions", label: "食料", types: ["provisions"] },
    { id: "ammo", label: "弾薬", types: ["ammo", "ammoBox"] },
    { id: "gun", label: "武器", types: ["gun", "grenade"] },
    { id: "mods", label: "パーツ", types: ["mods"] },
    { id: "gear", label: "装備", types: ["wearable", "armor", "armorPlate", "backpack", "rig", "helmet", "headphones", "glasses"] },
    { id: "container", label: "収納", types: ["container"] },
  ];
  const SORTS = [
    { id: "slot", label: "1マスあたり", key: (r) => r.slot },
    { id: "flea", label: "フリマ平均", key: (r) => r.a },
    { id: "trader", label: "トレーダー買取", key: (r) => r.tr },
    { id: "change", label: "48時間の変動", key: (r) => (r.c == null ? -1e9 : r.c) },
  ];
  // value per inventory slot → colour band (left edge of each row)
  const TIERS = [
    { min: 100000, cls: "t5", label: "10万₽〜" },
    { min: 50000, cls: "t4", label: "5万₽〜" },
    { min: 25000, cls: "t3", label: "2.5万₽〜" },
    { min: 10000, cls: "t2", label: "1万₽〜" },
    { min: 0, cls: "t1", label: "1万₽未満" },
  ];
  const PAGE = 120;

  const saved = load();
  const ui = { q: saved.q || "", cat: CATS.some((c) => c.id === saved.cat) ? saved.cat : "all", sort: SORTS.some((s) => s.id === saved.sort) ? saved.sort : "slot", shown: PAGE, open: null };
  let rows = null, rowsFrom = null;

  // ---------------------------------------------------------------- data
  const yen = (v) => (v ? v.toLocaleString("ja-JP") + "₽" : "—");
  const norm = (s) => String(s || "").normalize("NFKC").toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)) // ひらがな → カタカナ
    .replace(/[\s\-_.・()（）]/g, "");
  function traderName(id) {
    const tr = ((window.TA && TA.state.data && TA.state.data.traders) || []).find((t) => t.id === id);
    return tr ? tr.n : "トレーダー";
  }
  function getRows() {
    const d = window.TA && TA.state.data;
    const list = d && d.prices;
    if (!list || !list.length) return null;
    if (rowsFrom === list) return rows;
    rowsFrom = list;
    rows = list.map((p) => {
      const noFlea = p.ty.includes("noFlea");
      const a = noFlea ? 0 : (p.a || p.l);
      const tr = p.sell.length ? p.sell[0][1] : 0;
      const best = Math.max(a, tr);
      const slot = Math.round(best / Math.max(1, p.w * p.h));
      return Object.assign({}, p, { a, noFlea, tr, slot, tier: TIERS.find((t) => slot >= t.min),
        hay: norm([p.n, p.e, p.s, p.se, p.nn].join(" ")), sn: norm(p.s), sne: norm(p.se) });
    });
    return rows;
  }
  function filtered() {
    const all = getRows() || [];
    const cat = CATS.find((c) => c.id === ui.cat);
    let list = cat.types ? all.filter((r) => r.ty.some((t) => cat.types.includes(t))) : all;
    const terms = ui.q.split(/\s+/).map(norm).filter(Boolean);
    const sortKey = SORTS.find((s) => s.id === ui.sort).key;
    if (terms.length) {
      list = list.filter((r) => terms.every((t) => r.hay.includes(t)));
      const q = terms.join("");
      const score = (r) => (r.sn === q || r.sne === q ? 0 : norm(r.n).startsWith(q) || norm(r.e).startsWith(q) ? 1 : r.sn.startsWith(q) || r.sne.startsWith(q) ? 2 : 3);
      list = list.map((r) => [score(r), r]).sort((x, y) => x[0] - y[0] || sortKey(y[1]) - sortKey(x[1])).map((x) => x[1]);
    } else {
      list = list.slice().sort((x, y) => sortKey(y) - sortKey(x));
    }
    return list;
  }
  function ago(ms) {
    if (!ms) return "";
    const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
    if (m < 60) return m + "分前";
    if (m < 48 * 60) return Math.round(m / 60) + "時間前";
    return Math.round(m / 1440) + "日前";
  }

  // ---------------------------------------------------------------- view
  const root = $("#ta-prices");
  const listEl = $("#ta-pr-list");
  const search = $("#ta-pr-q");
  const infoEl = $("#ta-pr-info");

  function buildBars() {
    const cats = $("#ta-pr-cats");
    cats.innerHTML = "";
    for (const c of CATS) {
      const b = el("button", "ta-pr-cat", c.label);
      b.setAttribute("aria-pressed", String(ui.cat === c.id));
      b.addEventListener("click", () => { ui.cat = c.id; ui.shown = PAGE; ui.open = null; save(); buildBars(); render(); });
      cats.appendChild(b);
    }
    const sorts = $("#ta-pr-sorts");
    sorts.innerHTML = "";
    sorts.appendChild(el("span", "ta-pr-lab", "並び順"));
    for (const s of SORTS) {
      const b = el("button", "ta-pr-sort", s.label);
      b.setAttribute("aria-pressed", String(ui.sort === s.id));
      b.addEventListener("click", () => { ui.sort = s.id; ui.shown = PAGE; save(); buildBars(); render(); });
      sorts.appendChild(b);
    }
    const lg = $("#ta-pr-legend");
    lg.innerHTML = "";
    lg.appendChild(el("span", "ta-pr-lab", "1マスの価値"));
    for (const t of TIERS) { const s = el("span", "ta-pr-lg " + t.cls); s.appendChild(el("i")); s.append(t.label); lg.appendChild(s); }
  }

  function icon(r, big) {
    const box = el("div", big ? "ta-pr-ico ta-pr-ico-big" : "ta-pr-ico");
    const ph = () => { box.innerHTML = ""; box.classList.add("ta-pr-ico-none"); box.appendChild(el("span", "", r.w + "×" + r.h)); };
    if (!/^[0-9a-f]{24}$/.test(r.id)) { ph(); return box; }
    const img = new Image();
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.src = "https://assets.tarkov.dev/" + r.id + (big ? "-grid-image.webp" : "-icon.webp");
    img.onerror = ph;
    box.appendChild(img);
    return box;
  }
  function changeEl(c) {
    if (c == null) return el("span", "ta-pr-chg", "");
    const s = el("span", "ta-pr-chg " + (c > 0 ? "up" : c < 0 ? "down" : ""), (c > 0 ? "▲" : c < 0 ? "▼" : "±") + Math.abs(c).toFixed(1) + "%");
    s.title = "48時間の変動";
    return s;
  }

  function rowEl(r) {
    const li = el("li", "ta-pr-row " + r.tier.cls);
    const head = el("button", "ta-pr-head");
    head.setAttribute("aria-expanded", String(ui.open === r.id));
    head.appendChild(icon(r));
    const nm = el("div", "ta-pr-name");
    nm.appendChild(el("b", "", r.n));
    const sub = el("div", "ta-pr-sub");
    if (r.s && r.s !== r.n) sub.appendChild(el("span", "ta-pr-short", r.s));
    sub.appendChild(el("span", "ta-pr-size", r.w + "×" + r.h + "マス"));
    if (r.e && r.e !== r.n) sub.appendChild(el("span", "ta-pr-en", r.e));
    nm.appendChild(sub);
    head.appendChild(nm);

    const fleaWins = r.a && r.a >= r.tr, trWins = r.tr && r.tr > r.a;
    const flea = el("div", "ta-pr-col ta-pr-flea" + (fleaWins ? " win" : ""));
    flea.appendChild(el("small", "", "フリマ平均"));
    if (r.noFlea) flea.appendChild(el("strong", "ta-pr-na", "出品不可"));
    else { flea.appendChild(el("strong", "", yen(r.a))); flea.appendChild(changeEl(r.c)); }
    const trd = el("div", "ta-pr-col ta-pr-trader" + (trWins ? " win" : ""));
    trd.appendChild(el("small", "", "トレーダー買取"));
    trd.appendChild(el("strong", "", yen(r.tr)));
    if (r.tr) trd.appendChild(el("span", "ta-pr-who", traderName(r.sell[0][0])));
    const slot = el("div", "ta-pr-col ta-pr-slot");
    slot.appendChild(el("small", "", "1マス"));
    slot.appendChild(el("strong", "", yen(r.slot)));
    head.append(flea, trd, slot);
    head.addEventListener("click", () => { ui.open = ui.open === r.id ? null : r.id; render(true); });
    li.appendChild(head);
    if (ui.open === r.id) li.appendChild(detailEl(r));
    return li;
  }

  function detailEl(r) {
    const d = el("div", "ta-pr-detail");
    d.appendChild(icon(r, true));
    const body = el("div", "ta-pr-dbody");

    // 24h range: low ── avg ── high, with the latest lowest offer marked
    const fl = el("section", "ta-pr-sec");
    fl.appendChild(el("h4", "", "フリマ"));
    if (r.noFlea) fl.appendChild(el("p", "ta-pr-note", "このアイテムはフリーマーケットに出品できません。"));
    else {
      const lo = r.lo || Math.min(r.a || Infinity, r.l || Infinity), hi = r.hi || Math.max(r.a, r.l);
      const grid = el("dl", "ta-pr-kv");
      const kv = (k, v, cls) => { grid.append(el("dt", "", k), el("dd", cls || "", v)); };
      kv("24時間平均", yen(r.a));
      kv("直近の最安値", yen(r.l));
      kv("24時間の幅", yen(lo) + " 〜 " + yen(hi));
      kv("48時間の変動", r.c == null ? "—" : (r.c > 0 ? "+" : "") + r.c.toFixed(1) + "%", r.c > 0 ? "up" : r.c < 0 ? "down" : "");
      fl.appendChild(grid);
      if (lo && hi && hi > lo) {
        const bar = el("div", "ta-pr-range");
        const pos = (v) => Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100)) + "%";
        bar.appendChild(el("i", "ta-pr-rg-track"));
        if (r.a) { const m = el("b", "ta-pr-rg-avg"); m.style.left = pos(r.a); m.title = "24時間平均"; bar.appendChild(m); }
        if (r.l) { const m = el("b", "ta-pr-rg-low"); m.style.left = pos(r.l); m.title = "直近の最安値"; bar.appendChild(m); }
        const lab = el("div", "ta-pr-rg-lab");
        lab.append(el("span", "", "安値 " + yen(lo)), el("span", "ta-pr-rg-key", ""), el("span", "", "高値 " + yen(hi)));
        lab.children[1].append(el("i", "k-avg"), "平均", el("i", "k-low"), "最安");
        fl.append(bar, lab);
      }
      fl.appendChild(el("p", "ta-pr-note", "実際に出品すると手数料がかかります。"));
    }
    body.appendChild(fl);

    const ts = el("section", "ta-pr-sec");
    ts.appendChild(el("h4", "", "トレーダーの買取"));
    if (!r.sell.length) ts.appendChild(el("p", "ta-pr-note", "買い取るトレーダーはいません。"));
    else {
      const max = r.sell[0][1];
      const ul = el("ul", "ta-pr-bars");
      for (const [id, rub] of r.sell) {
        const li = el("li");
        li.appendChild(el("span", "ta-pr-bn", traderName(id)));
        const b = el("span", "ta-pr-bb"); const f = el("i"); f.style.width = Math.max(2, (rub / max) * 100) + "%"; b.appendChild(f);
        li.append(b, el("span", "ta-pr-bv", yen(rub)));
        ul.appendChild(li);
      }
      ts.appendChild(ul);
    }
    if (r.buy) ts.appendChild(el("p", "ta-pr-buy", "購入：" + traderName(r.buy[0]) + (r.buy[2] ? " Lv" + r.buy[2] : "") + "　" + yen(r.buy[1])));
    body.appendChild(ts);

    const foot = el("div", "ta-pr-dfoot");
    if (r.t) foot.appendChild(el("span", "", "価格の時点：" + ago(r.t)));
    if (r.nn) {
      const a = el("a", "", "tarkov.dev で詳しく見る ↗");
      a.href = "https://tarkov.dev/item/" + encodeURIComponent(r.nn);
      a.target = "_blank"; a.rel = "noopener";
      foot.appendChild(a);
    }
    body.appendChild(foot);
    d.appendChild(body);
    return d;
  }

  function render(keepScroll) {
    const data = getRows();
    const top = listEl.scrollTop;
    listEl.innerHTML = "";
    $("#ta-pr-empty").hidden = true;
    if (!data) {
      infoEl.textContent = "";
      const e = $("#ta-pr-empty"); e.hidden = false;
      e.querySelector("p").textContent = "価格データがまだありません。下のボタン（メニューの「tarkov.dev から更新」と同じ）で、最新の価格を取得します（1分ほどかかります）。";
      e.querySelector("button").hidden = false;
      return;
    }
    const list = filtered();
    const newest = data.reduce((m, r) => Math.max(m, r.t || 0), 0);
    const d = TA.state.data;
    infoEl.textContent = list.length.toLocaleString() + "件" + (ui.q || ui.cat !== "all" ? "（全 " + data.length.toLocaleString() + "件）" : "") +
      "　価格の時点 " + (d.fetchedAt || "") + (newest ? "（" + ago(newest) + "に集計）" : "");
    if (!list.length) {
      const e = $("#ta-pr-empty"); e.hidden = false;
      e.querySelector("p").textContent = "「" + ui.q + "」に一致するアイテムはありません。英語名や略称（例：GPU、LEDX）でも探せます。";
      e.querySelector("button").hidden = true;
      return;
    }
    const frag = document.createDocumentFragment();
    for (const r of list.slice(0, ui.shown)) frag.appendChild(rowEl(r));
    listEl.appendChild(frag);
    if (list.length > ui.shown) {
      const li = el("li", "ta-pr-more");
      const b = el("button", "ta-btn ta-btn-sub", "さらに表示（残り " + (list.length - ui.shown).toLocaleString() + "件）");
      b.addEventListener("click", () => { ui.shown += PAGE * 2; render(true); });
      li.appendChild(b);
      listEl.appendChild(li);
    }
    listEl.scrollTop = keepScroll ? top : 0;
  }

  // ---------------------------------------------------------------- open / close
  function isOpen() { return !root.hidden; }
  function open() {
    if (isOpen()) { search.focus(); return; }
    root.hidden = false;
    $("#ta-app").classList.add("ta-pr-open");
    $("#ta-btn-prices").setAttribute("aria-pressed", "true");
    for (const s of ["#ta-menu", "#ta-taskpanel"]) $(s).hidden = true;
    search.value = ui.q;
    buildBars();
    render();
    if (!matchMedia("(pointer: coarse)").matches) search.focus();
  }
  function close() {
    if (!isOpen()) return;
    root.hidden = true;
    $("#ta-app").classList.remove("ta-pr-open");
    $("#ta-btn-prices").setAttribute("aria-pressed", "false");
    $("#ta-map").focus({ preventScroll: true });
  }
  function toggle() { if (isOpen()) close(); else open(); }
  function refresh() { rowsFrom = null; if (isOpen()) render(true); }

  let typing = 0;
  search.addEventListener("input", () => {
    clearTimeout(typing);
    typing = setTimeout(() => { ui.q = search.value.trim(); ui.shown = PAGE; ui.open = null; save(); render(); }, 120);
  });
  search.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") { if (search.value) { search.value = ""; ui.q = ""; save(); render(); } else close(); }
    if (e.key === "Enter") { clearTimeout(typing); ui.q = search.value.trim(); save(); render(); search.blur(); }
  });
  $("#ta-pr-clear").addEventListener("click", () => { search.value = ""; ui.q = ""; save(); render(); search.focus(); });
  $("#ta-pr-close").addEventListener("click", close);
  $("#ta-btn-prices").addEventListener("click", toggle);
  $("#ta-pr-update").addEventListener("click", () => { close(); $("#ta-menu").hidden = false; const b = $("#ta-btn-update"); if (b && !b.disabled) b.click(); });
  // the map's own tabs / task list need the map: leave the price screen when they are used
  $("#ta-maptabs").addEventListener("click", close);
  $("#ta-btn-tasks").addEventListener("click", close, true);
  $("#ta-btn-menu").addEventListener("click", close, true);
  // keep pointer / wheel input inside the price screen away from the map's pan and zoom handlers
  for (const t of ["pointerdown", "pointermove", "pointerup", "wheel", "contextmenu", "dblclick", "click"]) root.addEventListener(t, (e) => e.stopPropagation());
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select") || !$("#ta-welcome").hidden) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "p" || e.key === "P") { e.preventDefault(); toggle(); }
    else if (isOpen() && e.key === "Escape") close();
    else if (isOpen() && e.key === "/") { e.preventDefault(); search.focus(); search.select(); }
  });

  window.TA_PRICES = { open, close, toggle, isOpen, refresh };
})();
