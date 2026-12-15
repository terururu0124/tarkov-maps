// 同梱スナップショット（初回表示・オフライン用）
// 出典: https://json.tarkov.dev/regular/maps（通常モード / regular）および maps_en（英語名）
// 取得日: 2026-11-26。座標は小数第2位まで。
// アプリ内の「データ更新」で tarkov.dev API から最新・全マップ分に置き換わります。
// faction: tarkov.dev の値（pmc / scav / shared）。CO-OP は名称の "(Co-Op)" 表記で判定します。
window.TA_SNAPSHOT = {
  source: "json.tarkov.dev/regular（同梱スナップショット）",
  fetchedAt: "2026-11-26",
  gameMode: "regular",
  maps: {
    "streets-of-tarkov": [
      { key: "E1", name: "Stylobate Building Elevator", faction: "pmc", x: -44.74, y: 11.04, z: -72.15, top: 13.04, bottom: 9.04 },
      { key: "E2", name: "Sewer River", faction: "pmc", x: -267.04, y: -1.53, z: 219.48, top: -0.48, bottom: -2.59 },
      { key: "E3", name: "Damaged House", faction: "pmc", x: -245.41, y: 6.17, z: 344.82, top: 8.25, bottom: 4.08 },
      { key: "E4", name: "Crash Site", faction: "pmc", x: 312.74, y: 6.8, z: 405.96, top: 10.41, bottom: 3.19 },
      { key: "E5", name: "Collapsed Crane", faction: "pmc", x: 216.12, y: 3.44, z: 272.7, top: 6.93, bottom: -0.05 },
      { key: "E6", name: "Scav Checkpoint", faction: "pmc", x: 211.34, y: -8.16, z: 82.31, top: -4.91, bottom: -11.41 },
      { key: "E7", name: "Expo Checkpoint", faction: "pmc", x: 213.12, y: -0.74, z: -104.96, top: 5.61, bottom: -7.09 },
      { key: "E7_car", name: "Primorsky Ave Taxi V-Ex", faction: "pmc", x: -2.19, y: 3.2, z: 461.23, top: 4.77, bottom: 1.63 },
      { key: "E8_yard", name: "Courtyard", faction: "pmc", x: -150.51, y: 2.55, z: 500.13, top: 4.55, bottom: 0.56 },
      { key: "E9_sniper", name: "Klimov Street (Flare)", faction: "pmc", x: -263.41, y: 6.5, z: 43.19, top: 14.96, bottom: -1.96 },
      { key: "Exit_E10_coop", name: "Pinewood Basement (Co-Op)", faction: "shared", x: -114.28, y: -2.05, z: 64.88, top: 0.74, bottom: -4.84 },
      { key: "streets_secret_onyx", name: "Smugglers' Basement", faction: "pmc", x: 75.99, y: -0.6, z: 50.01, top: 0.9, bottom: -2.1 },
      { key: "scav_e2", name: "Entrance to Catacombs", faction: "scav", x: -249.01, y: 2.57, z: 243.8, top: 4.55, bottom: 0.58 },
      { key: "scav_e3", name: "Ventilation Shaft", faction: "scav", x: -124.13, y: 3.11, z: 423.93, top: 7.22, bottom: -0.99 },
      { key: "scav_e4", name: "Sewer Manhole", faction: "scav", x: 276.11, y: 5.36, z: 345.39, top: 8.37, bottom: 2.34 },
      { key: "scav_e5", name: "Near Kamchatskaya Arch", faction: "scav", x: 259.57, y: -3.93, z: 48.72, top: -1.94, bottom: -5.91 },
      { key: "scav_e6", name: "Basement Entrance", faction: "scav", x: -249.01, y: 2.57, z: 243.8, top: 4.55, bottom: 0.58 },
      { key: "scav_e7", name: "Cardinal Apartment Complex Parking", faction: "scav", x: 104.84, y: 0.13, z: -161.17, top: 2.11, bottom: -1.85 },
      { key: "scav_e8", name: "Klimov Shopping Mall Exfil", faction: "scav", x: -163.82, y: 1.59, z: -5.66, top: 2.63, bottom: 0.56 }
    ],
    "factory": [
      { key: "Gate m", name: "Med Tent Gate", faction: "pmc", x: -17.53, y: 1.99, z: -61.27, top: 3.76, bottom: 0.22 },
      { key: "Cellars", name: "Cellars", faction: "pmc", x: 73.89, y: -3.29, z: -29.08, top: -0.92, bottom: -5.66 },
      { key: "Gate 3", name: "Gate 3", faction: "scav", x: 58.71, y: 1.59, z: 60.87, top: 3.04, bottom: 0.14 },
      { key: "Gate 3", name: "Gate 3", faction: "pmc", x: 58.43, y: 3.17, z: 63.3, top: 6.67, bottom: -0.33 },
      { key: "factory_secret_ark", name: "Smugglers' Passage", faction: "pmc", x: 48.03, y: -1.61, z: -28.86, top: -0.11, bottom: -3.11 },
      { key: "Gate_o", name: "Courtyard Gate", faction: "pmc", x: 23.76, y: 1.36, z: 68.94, top: 3.13, bottom: -0.41 },
      { key: "Camera Bunker Door", name: "Camera Bunker Door", faction: "scav", x: -15.72, y: -1.65, z: 40.11, top: -0.65, bottom: -2.65 },
      { key: "Gate 2", name: "Gate 2", faction: "pmc", x: 44.89, y: 0.59, z: -53.48, top: 1.09, bottom: 0.09 },
      { key: "Office Window", name: "Office Window", faction: "scav", x: 17.83, y: 8.73, z: 39.89, top: 9.23, bottom: 8.23 },
      { key: "Gate 0", name: "Gate 0", faction: "pmc", x: -63.67, y: 2.85, z: 55.88, top: 4.4, bottom: 1.31 }
    ]
  }
};
