/* TARKOV ARCHIVE — marker icons (original drawings, 24×24 viewBox).
 * Each marker = background shape (category colour) + pictogram.
 * Shapes keep extract types distinguishable without colour:
 *   PMC = circle, SCAV = square, SHARED = diamond, CO-OP = hexagon.
 */
(function () {
  "use strict";
  const OUT = "#0b0c0a"; // outline / dark pictogram colour

  // ---------------------------------------------------------------- pictograms (24×24, drawn in `fg`)
  const G = {
    // running person leaving (exit sign style)
    run: (fg) => `<circle cx="14.6" cy="4.2" r="2.3" fill="${fg}"/>
      <g fill="none" stroke="${fg}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13.2 7.6 10.6 13.4"/><path d="M12.6 8.4 16 10.8 18.6 9.6"/><path d="M12.2 8.6 8.6 9.6 6.8 12.6"/>
        <path d="M10.6 13.4 13.8 15.8 12.8 20.4"/><path d="M10.6 13.4 8.4 17.2 4.8 18.2"/></g>`,
    // two people side by side (co-operation)
    group: (fg) => `<g fill="${fg}"><circle cx="8" cy="7.4" r="3"/><circle cx="16" cy="7.4" r="3"/>
      <path d="M2.4 19.6c0-3.6 2.5-6.2 5.6-6.2s5.6 2.6 5.6 6.2Z"/><path d="M10.4 19.6c0-3.6 2.5-6.2 5.6-6.2s5.6 2.6 5.6 6.2Z"/></g>`,
    // standing person (spawn)
    person: (fg) => `<g fill="${fg}"><circle cx="12" cy="7" r="3.6"/><path d="M4.6 20.6c0-4.4 3.3-7.6 7.4-7.6s7.4 3.2 7.4 7.6Z"/></g>`,
    // skull (boss)
    skull: (fg, bg) => `<path fill="${fg}" d="M12 2.6c-4.8 0-8.2 3.4-8.2 7.9 0 2.6 1.2 4.6 3.1 5.7v3.4h2.6v-2.1h1.5v2.1h2v-2.1h1.5v2.1h2.6v-3.4c1.9-1.1 3.1-3.1 3.1-5.7 0-4.5-3.4-7.9-8.2-7.9Z"/>
      <circle cx="8.6" cy="10.8" r="2.3" fill="${bg}"/><circle cx="15.4" cy="10.8" r="2.3" fill="${bg}"/>
      <path fill="${bg}" d="M12 13.2l1.3 2.4h-2.6Z"/>`,
    // key
    key: (fg) => `<g fill="none" stroke="${fg}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="7.4" cy="12" r="4"/><path d="M11.4 12H21"/><path d="M17.6 12v3.4"/><path d="M20.6 12v2.6"/></g>`,
    // crosshair (sniper)
    crosshair: (fg) => `<g fill="none" stroke="${fg}" stroke-width="2.4" stroke-linecap="round">
      <circle cx="12" cy="12" r="6.6"/><path d="M12 2.6v5M12 16.4v5M2.6 12h5M16.4 12h5"/></g><circle cx="12" cy="12" r="1.6" fill="${fg}"/>`,
    // gem (valuables)
    gem: (fg) => `<path fill="${fg}" d="M6.2 4h11.6l4.2 5.4L12 21 2 9.4Z"/>
      <path fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.2" stroke-linejoin="round" d="M2.6 9.4h18.8M8.2 4.4 10 9.4 12 20.2 14 9.4l1.8-5"/>`,
    // --- valuables (generic, original pictograms) ---
    // graphics card: board with two fans and bracket
    gpu: (fg) => `<rect x="2.4" y="6.4" width="17.6" height="10.6" rx="1.4" fill="${fg}"/>
      <rect x="20" y="5.6" width="1.8" height="13.4" rx=".5" fill="${fg}"/><path d="M5 17v2.4M7.4 17v2.4M9.8 17v2.4M12.2 17v2.4" stroke="${fg}" stroke-width="1.4"/>
      <circle cx="7.6" cy="11.7" r="3.4" fill="#ffd8f3"/><circle cx="14.8" cy="11.7" r="3.4" fill="#ffd8f3"/>
      <circle cx="7.6" cy="11.7" r="1.1" fill="${fg}"/><circle cx="14.8" cy="11.7" r="1.1" fill="${fg}"/>`,
    // bitcoin: gold coin with B-and-bars symbol
    btc: (fg) => `<circle cx="12" cy="12" r="9.6" fill="#f2b632" stroke="${fg}" stroke-width="1.6"/>
      <path fill="none" stroke="${fg}" stroke-width="2.1" stroke-linejoin="round" d="M9 7.2h4.4a2.3 2.3 0 0 1 0 4.6H9Zm0 4.6h5a2.5 2.5 0 0 1 0 5H9Z"/>
      <path stroke="${fg}" stroke-width="1.6" stroke-linecap="round" d="M10.4 5.4v1.8M12.8 5.4v1.8M10.4 16.8v1.8M12.8 16.8v1.8M7.6 7.2H9M7.6 16.8H9"/>`,
    // medical scanner (LEDX-like device): handheld body + screen + cross
    ledx: (fg) => `<rect x="6.2" y="2.4" width="11.6" height="19.2" rx="2.6" fill="${fg}"/>
      <rect x="8.2" y="4.6" width="7.6" height="7.4" rx="1" fill="#9fe3ff"/>
      <path d="M12 5.8v5M9.5 8.3h5" stroke="#d11f3f" stroke-width="1.8"/>
      <circle cx="12" cy="16.6" r="2.1" fill="#ffd8f3"/>`,
    // intelligence: folder with a classified stripe
    folder: (fg) => `<path fill="${fg}" d="M2.6 5.6h7l2 2.2h9.8v11.6H2.6Z"/>
      <rect x="5" y="11" width="14" height="3.2" fill="#ff5a5a"/><rect x="5" y="15.4" width="9" height="1.4" fill="#ffd8f3"/>`,
    // handheld game console
    console: (fg) => `<rect x="5.4" y="2.2" width="13.2" height="19.6" rx="2.2" fill="${fg}"/>
      <rect x="7.4" y="4.4" width="9.2" height="7.6" rx=".8" fill="#b7f0a0"/>
      <path d="M8.6 15.6h3.4M10.3 13.9v3.4" stroke="#ffd8f3" stroke-width="1.5"/><circle cx="15" cy="14.6" r="1.1" fill="#ffd8f3"/><circle cx="13.8" cy="17" r="1.1" fill="#ffd8f3"/>`,
    // gold jewellery: ring with stone
    ring: (fg) => `<circle cx="12" cy="14.4" r="6.4" fill="none" stroke="#f2b632" stroke-width="3"/>
      <circle cx="12" cy="14.4" r="6.4" fill="none" stroke="${fg}" stroke-width=".9" opacity=".6"/>
      <path fill="#9fe3ff" stroke="${fg}" stroke-width="1.2" stroke-linejoin="round" d="M8.8 4.6h6.4l1.6 2.2L12 10.6 7.2 6.8Z"/>`,
    // military electronics: microchip
    chip: (fg) => `<rect x="6" y="6" width="12" height="12" rx="1.4" fill="${fg}"/><rect x="9" y="9" width="6" height="6" rx=".6" fill="#ffd8f3"/>
      <path stroke="${fg}" stroke-width="1.6" d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3"/>`,
    // crate (container)
    box: (fg) => `<g fill="none" stroke="${fg}" stroke-width="2.4" stroke-linejoin="round"><rect x="3.4" y="5.4" width="17.2" height="14" rx="1.4"/>
      <path d="M3.4 10.2h17.2"/></g><rect x="10" y="9" width="4" height="3.6" rx=".6" fill="${fg}"/>`,
    // exclamation (hazard)
    excl: (fg) => `<g fill="${fg}"><rect x="10.3" y="5" width="3.4" height="10" rx="1.4"/><circle cx="12" cy="19" r="2"/></g>`,
    // backpack (personal loot spot)
    bag: (fg) => `<path fill="${fg}" d="M8.6 5.2a3.4 3.4 0 0 1 6.8 0v.6h-1.9v-.6a1.5 1.5 0 0 0-3 0v.6H8.6Z"/>
      <rect x="4.6" y="6.6" width="14.8" height="14.6" rx="3.4" fill="${fg}"/>
      <rect x="7.6" y="13" width="8.8" height="5.4" rx="1.2" fill="#e4f7a0"/><path d="M7.6 15h8.8" stroke="${fg}" stroke-width="1.2"/>`,
    // task objective: flag
    flag: (fg) => `<path d="M6 21.4V3" stroke="${fg}" stroke-width="2.4" stroke-linecap="round"/>
      <path fill="${fg}" d="M7.2 3.4h11.6l-2.8 4.2 2.8 4.2H7.2Z"/>`,
    // task item: package with exclamation
    qbox: (fg) => `<path fill="${fg}" d="M3 7.4 12 3l9 4.4v9.8L12 21.6 3 17.2Z"/>
      <rect x="10.7" y="7.6" width="2.6" height="6.6" rx="1" fill="#ffe14d"/><circle cx="12" cy="17" r="1.5" fill="#ffe14d"/>`,
    // task item spawn: magnifier
    lens: (fg) => `<g fill="none" stroke="${fg}" stroke-width="2.8" stroke-linecap="round"><circle cx="10" cy="10" r="6"/><path d="M14.6 14.6 20.6 20.6"/></g>`,
    // --- containers ---
    pc: (fg) => `<rect x="6.6" y="2.4" width="10.8" height="19.2" rx="1.6" fill="${fg}"/>
      <path d="M8.8 5.6h6.4M8.8 7.8h6.4" stroke="#f0d2a8" stroke-width="1.3"/><circle cx="12" cy="17.4" r="1.6" fill="#f0d2a8"/>`,
    safe: (fg) => `<rect x="3.2" y="3.2" width="17.6" height="16" rx="1.6" fill="${fg}"/><path d="M5 19.2v2M19 19.2v2" stroke="${fg}" stroke-width="2.2"/>
      <circle cx="11" cy="11.2" r="4.2" fill="none" stroke="#f0d2a8" stroke-width="1.8"/><circle cx="11" cy="11.2" r="1.2" fill="#f0d2a8"/>
      <path d="M17.6 8.6v5.2" stroke="#f0d2a8" stroke-width="1.8" stroke-linecap="round"/>`,
    // dead body: lying figure with crossed-out eye
    body: (fg) => `<circle cx="5.4" cy="14.2" r="2.8" fill="${fg}"/><rect x="8.6" y="12" width="13" height="4.6" rx="2.1" fill="${fg}"/>
      <path d="M9.6 16.4 7.2 20M20 16.4l1.6 3.4" stroke="${fg}" stroke-width="2" stroke-linecap="round"/>
      <path d="M10 4.6l4 4M14 4.6l-4 4" stroke="${fg}" stroke-width="2.2" stroke-linecap="round"/>`,
    rifle: (fg) => `<path fill="${fg}" d="M1.8 10.2h3.4l1.2 1.6h6.4V10h9.4v2.2h-4.4v1.6h-4.6l-1 4.6H9.4l.6-4.6H6.6l-1.8 3.2H1.8Z"/>`,
    ammo: (fg) => `<g fill="${fg}"><path d="M4.4 21V10.4c0-2.4 1.1-4.6 2.1-6 1 1.4 2.1 3.6 2.1 6V21Z"/><path d="M9.9 21V10.4c0-2.4 1.1-4.6 2.1-6 1 1.4 2.1 3.6 2.1 6V21Z"/><path d="M15.4 21V10.4c0-2.4 1.1-4.6 2.1-6 1 1.4 2.1 3.6 2.1 6V21Z"/></g>`,
    grenade: (fg) => `<ellipse cx="11" cy="14.4" rx="6.2" ry="7" fill="${fg}"/><rect x="8.4" y="5" width="5.2" height="3.4" rx=".8" fill="${fg}"/>
      <path d="M13.6 6.2 18.8 4.6l1.2 3.6" stroke="${fg}" stroke-width="1.8" fill="none" stroke-linejoin="round"/><circle cx="18" cy="9.8" r="1.8" fill="none" stroke="${fg}" stroke-width="1.5"/>`,
    med: () => `<rect x="2.6" y="2.6" width="18.8" height="18.8" rx="3" fill="#f4efe4"/><path d="M12 6.4v11.2M6.4 12h11.2" stroke="#d42a2a" stroke-width="4"/>`,
    wrench: (fg) => `<path fill="${fg}" d="M15.6 2.6a5.4 5.4 0 0 0-5.2 6.8L2.9 16.9a2.2 2.2 0 0 0 3.1 3.1l7.5-7.5a5.4 5.4 0 0 0 6.8-6.6l-3.3 3.3-2.8-.6-.6-2.8 3.3-3.3a5.3 5.3 0 0 0-1.3-.1Z"/>`,
    barrel: (fg) => `<path fill="${fg}" d="M6 3.4h12c1.1 2.6 1.6 5.4 1.6 8.6s-.5 6-1.6 8.6H6C4.9 18 4.4 15.2 4.4 12S4.9 6 6 3.4Z"/>
      <path d="M4.9 8.6h14.2M4.9 15.4h14.2" stroke="#f0d2a8" stroke-width="1.5"/>`,
    jacket: (fg) => `<path fill="${fg}" d="M8.4 2.8 12 5.4l3.6-2.6 5 2.2 1.4 9.2-3.2.8V21H5.2v-6.2l-3.2-.8L3.4 5Z"/><path d="M12 5.4V21" stroke="#f0d2a8" stroke-width="1.3"/>`,
    duffle: (fg) => `<path d="M8 8.6V7a4 4 0 0 1 8 0v1.6" fill="none" stroke="${fg}" stroke-width="2"/><rect x="2.8" y="8.6" width="18.4" height="11.2" rx="5.2" fill="${fg}"/>
      <path d="M8 11.4v5.6M16 11.4v5.6" stroke="#f0d2a8" stroke-width="1.4"/>`,
    can: (fg) => `<ellipse cx="12" cy="5.4" rx="6.6" ry="2.4" fill="${fg}"/><path fill="${fg}" d="M5.4 5.4h13.2v13.2c0 1.3-3 2.4-6.6 2.4s-6.6-1.1-6.6-2.4Z"/>
      <rect x="5.4" y="9.4" width="13.2" height="5.4" fill="#f0d2a8"/>`,
    register: (fg) => `<rect x="5" y="3" width="9" height="5" rx="1" fill="${fg}"/><path fill="${fg}" d="M3 10h18l1 11H2Z"/>
      <g fill="#f0d2a8"><rect x="5.4" y="12.4" width="2.4" height="2"/><rect x="9" y="12.4" width="2.4" height="2"/><rect x="12.6" y="12.4" width="2.4" height="2"/><rect x="5.4" y="16" width="13.2" height="2.6"/></g>`,
    cabinet: (fg) => `<rect x="4.6" y="2.4" width="14.8" height="19.4" rx="1.2" fill="${fg}"/>
      <path d="M4.6 8.8h14.8M4.6 15.2h14.8" stroke="#f0d2a8" stroke-width="1.3"/><path d="M10 5.6h4M10 12h4M10 18.4h4" stroke="#f0d2a8" stroke-width="1.8" stroke-linecap="round"/>`,
    // --- locks ---
    padlock: (fg) => `<path d="M7.6 10.6V7.8a4.4 4.4 0 0 1 8.8 0v2.8" fill="none" stroke="${fg}" stroke-width="2.4"/><rect x="4.6" y="10.4" width="14.8" height="11" rx="2" fill="${fg}"/>
      <circle cx="12" cy="15.2" r="1.7" fill="#fbe7a8"/><path d="M12 15.6v2.6" stroke="#fbe7a8" stroke-width="1.6"/>`,
    car: (fg) => `<path fill="${fg}" d="M5.4 8.4 7.4 4.8h9.2l2 3.6 2.4.8v6.4H3V9.2Z"/><rect x="7.6" y="6" width="3.8" height="2.6" fill="#fbe7a8"/><rect x="12.6" y="6" width="3.8" height="2.6" fill="#fbe7a8"/>
      <circle cx="7.4" cy="16.4" r="2.4" fill="${fg}" stroke="#fbe7a8" stroke-width="1.2"/><circle cx="16.6" cy="16.4" r="2.4" fill="${fg}" stroke="#fbe7a8" stroke-width="1.2"/>`,
    keyStar: (fg) => `<g fill="none" stroke="${fg}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.4" cy="13.6" r="4"/><path d="M11.4 13.6H21M17.6 13.6V17M20.6 13.6v2.6"/></g>
      <path fill="${fg}" d="m15.6 1.8 1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4Z"/>`,
    card: (fg) => `<rect x="2.4" y="5" width="19.2" height="14" rx="2.2" fill="${fg}"/><rect x="2.4" y="8" width="19.2" height="2.6" fill="#d8ecff"/>
      <rect x="5" y="13" width="4.6" height="3.6" rx=".6" fill="#ffd24a"/><path d="M12 14h6.4M12 16.4h4.4" stroke="#d8ecff" stroke-width="1.2"/>`,
    // --- hazards ---
    mine: (fg) => `<path fill="${fg}" d="M4 17.4c0-4.6 3.6-8.2 8-8.2s8 3.6 8 8.2Z"/><rect x="2.6" y="17.2" width="18.8" height="2.6" rx="1" fill="${fg}"/>
      <path d="M12 9.2V5.4M7.4 10.8 5.4 7.6M16.6 10.8l2-3.2" stroke="${fg}" stroke-width="2" stroke-linecap="round"/>`,
    // --- extracts ---
    flare: (fg) => `<path d="M6.4 21.4 12.6 11" stroke="${fg}" stroke-width="2.6" stroke-linecap="round"/>
      <g stroke="${fg}" stroke-width="2" stroke-linecap="round"><path d="M15.6 3v3M15.6 12v3M10.6 8h3M17.6 8h3M12.2 4.6l2 2M17 9.4l2 2M19 4.6l-2 2"/></g><circle cx="15.6" cy="8" r="1.6" fill="${fg}"/>`,
    // pencil (memo)
    pencil: (fg) => `<g fill="${fg}"><path d="M15.6 3.4l5 5L9.2 19.8l-6 1 1-6Z"/></g><path d="M13.4 5.6l5 5" stroke="#e8e4d6" stroke-width="1.4"/>`,
  };

  // ---------------------------------------------------------------- background shapes
  const S = {
    // high-value loot: same colour as the category, gold rim
    circleGold: (bg) => `<circle cx="12" cy="12" r="10.6" fill="${bg}" stroke="#ffd24a" stroke-width="2.2"/><circle cx="12" cy="12" r="11.6" fill="none" stroke="${OUT}" stroke-width=".9"/>`,
    circle: (bg) => `<circle cx="12" cy="12" r="10.6" fill="${bg}" stroke="${OUT}" stroke-width="1.6"/>`,
    square: (bg) => `<rect x="1.6" y="1.6" width="20.8" height="20.8" rx="3.2" fill="${bg}" stroke="${OUT}" stroke-width="1.6"/>`,
    diamond: (bg) => `<path d="M12 .8 23.2 12 12 23.2.8 12Z" fill="${bg}" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`,
    hex: (bg) => `<path d="M6.4 1.6h11.2L23 12l-5.4 10.4H6.4L1 12Z" fill="${bg}" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`,
    pin: (bg) => `<path d="M12 .9C7.3.9 3.9 4.3 3.9 8.9c0 5.8 8.1 14.2 8.1 14.2s8.1-8.4 8.1-14.2C20.1 4.3 16.7.9 12 .9Z" fill="${bg}" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`,
    tri: (bg) => `<path d="M12 1.4 23.2 21.8H.8Z" fill="${bg}" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`,
    rsqGold: (bg) => `<rect x="1.6" y="1.6" width="20.8" height="20.8" rx="5" fill="${bg}" stroke="#ffd24a" stroke-width="2.2"/><rect x=".6" y=".6" width="22.8" height="22.8" rx="5.8" fill="none" stroke="${OUT}" stroke-width=".9"/>`,
    rsq: (bg) => `<rect x="1.6" y="1.6" width="20.8" height="20.8" rx="5" fill="${bg}" stroke="${OUT}" stroke-width="1.6"/>`,
  };
  // pictogram placement inside each shape: [translate x, translate y, scale]
  const FIT = { rsqGold: [3.8, 3.8, 0.68], circleGold: [4.4, 4.4, 0.64], circle: [4.2, 4.2, 0.65], square: [3.6, 3.6, 0.7], diamond: [5.2, 5.2, 0.57], hex: [4.4, 4.4, 0.64], pin: [6.2, 3.1, 0.48], tri: [7, 8.6, 0.42], rsq: [3.6, 3.6, 0.7] };

  // type → icon definition; size in px, anchor "center" or "bottom" (pins point at the spot)
  const DEF = {
    PMC: { shape: "circle", bg: "#3fcf62", g: "run", size: 27 },
    SCAV: { shape: "square", bg: "#4a9bff", g: "run", size: 25 },
    SHARED: { shape: "diamond", bg: "#f5c832", g: "run", size: 30 },
    COOP: { shape: "hex", bg: "#b878ff", g: "group", size: 28 },
    PSPAWN: { shape: "pin", bg: "#5fe07c", g: "person", size: 24, anchor: "bottom" },
    SSPAWN: { shape: "pin", bg: "#6fb3ff", g: "person", size: 22, anchor: "bottom" },
    SNIPER: { shape: "pin", bg: "#3fd6d0", g: "crosshair", size: 22, anchor: "bottom" },
    BOSS: { shape: "circle", bg: "#e8392b", g: "skull", fg: "#fff", size: 26 },
    LOCK: { shape: "rsq", bg: "#e8b93a", g: "key", size: 23 },
    // valuable keys: magenta-red with a gold rim (marked rooms), blue (keycards)
    LOCK_MARKED: { shape: "rsqGold", bg: "#e0306a", g: "keyStar", fg: "#fff", size: 28 },
    LOCK_CARD: { shape: "rsqGold", bg: "#3d7bf0", g: "card", fg: "#0b1a3a", size: 28 },
    LOOT: { shape: "circle", bg: "#ff6fd6", g: "gem", fg: "#2a0a22", size: 21 },
    LOOT_GPU: { shape: "circleGold", bg: "#ff6fd6", g: "gpu", fg: "#2a0a22", size: 29 },
    LOOT_BTC: { shape: "circleGold", bg: "#ff6fd6", g: "btc", fg: "#2a0a22", size: 29 },
    LOOT_LEDX: { shape: "circleGold", bg: "#ff6fd6", g: "ledx", fg: "#2a0a22", size: 29 },
    LOOT_INTEL: { shape: "circleGold", bg: "#ff6fd6", g: "folder", fg: "#2a0a22", size: 28 },
    LOOT_TETRIZ: { shape: "circleGold", bg: "#ff6fd6", g: "console", fg: "#2a0a22", size: 28 },
    LOOT_GOLD: { shape: "circleGold", bg: "#ff6fd6", g: "ring", fg: "#2a0a22", size: 28 },
    LOOT_CHIP: { shape: "circleGold", bg: "#ff6fd6", g: "chip", fg: "#2a0a22", size: 28 },
    CONT: { shape: "rsq", bg: "#c98b45", g: "box", size: 22 },
    HAZ: { shape: "tri", bg: "#ff8a1f", g: "excl", size: 22 },
    QZONE: { shape: "rsq", bg: "#ffe14d", g: "flag", size: 24 },
    QITEM: { shape: "circle", bg: "#ffe14d", g: "qbox", size: 25 },
    QLOOT: { shape: "circle", bg: "#ffe14d", g: "lens", size: 21 },
    SPOT: { shape: "pin", bg: "#b8e64a", g: "bag", size: 27, anchor: "bottom" },
    MEMO: { shape: "pin", bg: "#e8e4d6", g: "pencil", size: 25, anchor: "bottom" },
  };

  // high-value item → icon. Matched on tarkov.dev normalizedName (k) first, then on the name (EN/JA).
  const LOOT_RULES = [
    ["LOOT_BTC", /physical-bitcoin/, /bitcoin|ビットコイン/i],
    ["LOOT_GPU", /graphics-card/, /graphics card|グラフィックカード|グラフィックボード|ビデオカード/i],
    ["LOOT_LEDX", /ledx/, /ledx/i],
    ["LOOT_TETRIZ", /tetriz/, /tetriz/i],
    ["LOOT_INTEL", /intelligence-folder|secure-flash-drive|ssd-drive|secured-tape/, /intelligence folder|secure flash drive|ssd drive|インテリジェンス|機密/i],
    ["LOOT_CHIP", /virtex|power-filter|vpx-flash|military-circuit|military-gyrotachometer|cpu-fan|processor/, /virtex|power filter|vpx|military circuit|gyrotachometer|processor|プロセッサ/i],
    ["LOOT_GOLD", /roler|golden|gold-|-gold|chain|skull-ring|rooster|lion-statue|antique/, /roler|gold|chain|rooster|bronze lion|ロレックス|ゴールド|金の|金製|チェーン/i],
  ];
  function lootIcon(items) {
    for (const it of items) {
      for (const [type, reKey, reName] of LOOT_RULES) {
        if ((it.k && reKey.test(it.k)) || (!it.k && reName.test(it.n || ""))) return type;
      }
    }
    return "LOOT";
  }

  function def(type) {
    const i = type.indexOf(":");
    if (i < 0) return DEF[type];
    const base = DEF[type.slice(0, i)];
    return base && G[type.slice(i + 1)] ? { ...base, g: type.slice(i + 1) } : base;
  }
  // ---------------------------------------------------------------- icon pickers
  const CONTAINER_RULES = [
    ["pc", /pc-block|computer/], ["safe", /safe/], ["body", /dead-scav|scav-body|body/], ["med", /med(case|bag|ical)|medicine/],
    ["grenade", /grenade/], ["ammo", /ammo/], ["rifle", /weapon|rifle|gun/], ["barrel", /cache|stash|buried|barrel/],
    ["wrench", /tool|technical/], ["jacket", /jacket/], ["duffle", /bag|duffle|backpack|suitcase/], ["can", /ration|food|grocer/],
    ["register", /cash|register/], ["cabinet", /drawer|filing|cabinet|shelf/],
  ];
  function containerIcon(t) {
    for (const [g, re] of CONTAINER_RULES) if (re.test(t || "")) return "CONT:" + g;
    return "CONT";
  }
  /** l: { n: key name, k: lock type, kk: key normalizedName } */
  function lockIcon(l) {
    const id = (l.kk || "") + " " + (l.n || "");
    if (/keycard|key ?card|キーカード/i.test(id)) return "LOCK_CARD";
    if (/marked|マーク/i.test(id)) return "LOCK_MARKED";
    if (l.k === "trunk") return "LOCK:car";
    if (l.k === "container") return "LOCK:padlock";
    return "LOCK";
  }
  function hazardIcon(h) {
    const s = (h.h || "") + " " + (h.n || "");
    if (/mine/i.test(s)) return "HAZ:mine";
    if (/sniper/i.test(s)) return "HAZ:crosshair";
    return "HAZ";
  }
  function extractIcon(e) {
    const s = (e.nameEn || "") + " " + (e.name || "") + " " + (e.key || "");
    if (e.type !== "COOP" && /v-ex|_car|car extract/i.test(s)) return e.type + ":car";
    if (e.type !== "COOP" && /flare|フレア/i.test(s)) return e.type + ":flare";
    return e.type;
  }

  function svg(type, sizeOverride) {
    const d = def(type);
    if (!d) return "";
    const size = sizeOverride || d.size;
    const [tx, ty, sc] = FIT[d.shape];
    const fg = d.fg || OUT;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">` +
      S[d.shape](d.bg) + `<g transform="translate(${tx} ${ty}) scale(${sc})">${G[d.g](fg, d.bg)}</g></svg>`;
  }
  /** Layout for a marker icon: element offset so the anchor sits on the map point. */
  function layout(type) {
    const d = def(type) || { size: 22 };
    const s = d.size;
    const bottom = d.anchor === "bottom";
    return { size: s, left: -s / 2, top: bottom ? -s : -s / 2, labelX: s / 2 + 4, labelY: bottom ? -s * 0.8 : -11 };
  }

  window.TA_ICONS = { svg, layout, lootIcon, containerIcon, lockIcon, hazardIcon, extractIcon, DEF };
})();
