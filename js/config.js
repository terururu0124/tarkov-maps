// 自動生成: tools/build_data.py（出典: the-hideout/tarkov-dev src/data/maps.json, MIT License）
window.TA_MAPS = [
 {
  "key": "streets",
  "name": "Streets of Tarkov",
  "short": "STREETS",
  "apiKeys": [
   "streets-of-tarkov"
  ],
  "apiAliases": {},
  "svg": "StreetsOfTarkov.svg",
  "svgCalibrated": true,
  "transform": [
   0.38,
   0,
   0.38,
   0
  ],
  "rotation": 180,
  "bounds": [
   [
    323,
    -295
   ],
   [
    -280,
    532
   ]
  ],
  "svgBounds": [
   [
    323,
    -295
   ],
   [
    -280,
    532
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -6,
     10
    ]
   }
  ],
  "baseLayer": "Ground_Level",
  "baseLabel": "地上",
  "baseLabelSat": "地上",
  "levels": [
   {
    "id": "2nd Floor",
    "label": "2F",
    "svgLayer": "Second_Floor",
    "tilePath": null,
    "show": false,
    "extents": [
     {
      "height": [
       10,
       15
      ]
     },
     {
      "height": [
       5,
       10
      ],
      "bounds": [
       [
        [
         -190,
         222
        ],
        [
         -162,
         237.5
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "3rd Floor",
    "label": "3F",
    "svgLayer": "Third_Floor",
    "tilePath": null,
    "show": false,
    "extents": [
     {
      "height": [
       15,
       20
      ]
     }
    ]
   },
   {
    "id": "4th Floor",
    "label": "4F",
    "svgLayer": "Fourth_Floor",
    "tilePath": null,
    "show": false,
    "extents": [
     {
      "height": [
       20,
       25
      ]
     }
    ]
   },
   {
    "id": "5th Floor",
    "label": "5F",
    "svgLayer": "Fifth_Floor",
    "tilePath": null,
    "show": false,
    "extents": [
     {
      "height": [
       25,
       10000
      ]
     }
    ]
   },
   {
    "id": "Underground",
    "label": "地下",
    "svgLayer": "Underground_Level",
    "tilePath": null,
    "show": false,
    "extents": [
     {
      "height": [
       -10000,
       -6
      ]
     },
     {
      "height": [
       -10000,
       0
      ],
      "bounds": [
       [
        [
         -13,
         -16
        ],
        [
         28,
         33
        ]
       ]
      ]
     },
     {
      "height": [
       -10000,
       2
      ],
      "bounds": [
       [
        [
         151,
         344
        ],
        [
         275,
         418
        ]
       ]
      ]
     }
    ]
   }
  ]
 },
 {
  "key": "groundzero",
  "name": "Ground Zero",
  "short": "GZ",
  "apiKeys": [
   "ground-zero",
   "ground-zero-21"
  ],
  "apiAliases": {},
  "svg": "GroundZero.svg",
  "svgCalibrated": true,
  "transform": [
   0.524,
   167.3,
   0.524,
   65.1
  ],
  "rotation": 180,
  "bounds": [
   [
    249,
    -124
   ],
   [
    -99,
    364
   ]
  ],
  "svgBounds": [
   [
    249,
    -124
   ],
   [
    -99,
    364
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -1000,
     28
    ]
   }
  ],
  "baseLayer": "Ground_Level",
  "baseLabel": "地上",
  "baseLabelSat": "地上",
  "tiles": {
   "path": "https://assets.tarkov.dev/maps/groundzero/main_summer/{z}/{x}/{y}.png",
   "size": 256,
   "minZoom": 1,
   "maxZoom": 6
  },
  "levels": [
   {
    "id": "2nd Floor",
    "label": "2F",
    "svgLayer": "Second_Floor",
    "tilePath": "https://assets.tarkov.dev/maps/groundzero/2nd/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       28,
       32.3
      ]
     },
     {
      "height": [
       26,
       31
      ],
      "bounds": [
       [
        [
         98,
         216
        ],
        [
         91,
         228
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "3rd Floor",
    "label": "3F",
    "svgLayer": "Third_Floor",
    "tilePath": "https://assets.tarkov.dev/maps/groundzero/3rd/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       32.3,
       1000
      ]
     }
    ]
   },
   {
    "id": "Garage",
    "label": "地下駐車場",
    "svgLayer": "Underground_Level",
    "tilePath": "https://assets.tarkov.dev/maps/groundzero/garage/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       -1000,
       21
      ],
      "bounds": [
       [
        [
         117,
         -100
        ],
        [
         43,
         190
        ]
       ],
       [
        [
         143,
         49
        ],
        [
         117,
         80
        ]
       ]
      ]
     }
    ]
   }
  ]
 },
 {
  "key": "customs",
  "name": "Customs",
  "short": "CUSTOMS",
  "apiKeys": [
   "customs"
  ],
  "apiAliases": {},
  "svg": "Customs.svg",
  "svgCalibrated": true,
  "transform": [
   0.239,
   168.65,
   0.239,
   136.35
  ],
  "rotation": 180,
  "bounds": [
   [
    698,
    -307
   ],
   [
    -372,
    237
   ]
  ],
  "svgBounds": [
   [
    698,
    -307
   ],
   [
    -372,
    237
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -1000,
     1000
    ]
   }
  ],
  "baseLayer": "Ground_Level",
  "baseLabel": "地上",
  "baseLabelSat": "地上",
  "tiles": {
   "path": "https://assets.tarkov.dev/maps/customs_0.16/main/{z}/{x}/{y}.png",
   "size": 256,
   "minZoom": 2,
   "maxZoom": 6
  },
  "levels": [
   {
    "id": "2nd Floor",
    "label": "2F",
    "svgLayer": "Second_Floor",
    "tilePath": "https://assets.tarkov.dev/maps/customs_0.16/2nd/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       2.7,
       6.5
      ],
      "bounds": [
       [
        [
         243,
         190
        ],
        [
         165,
         125
        ]
       ],
       [
        [
         116,
         -83
        ],
        [
         72,
         -170
        ]
       ],
       [
        [
         356,
         -30
        ],
        [
         341,
         -84
        ]
       ],
       [
        [
         334,
         -52
        ],
        [
         321,
         -59
        ]
       ],
       [
        [
         589,
         10
        ],
        [
         577,
         -1
        ]
       ],
       [
        [
         580,
         -104
        ],
        [
         532,
         -134
        ]
       ],
       [
        [
         625,
         -120
        ],
        [
         599,
         -139
        ]
       ]
      ]
     },
     {
      "height": [
       5.7,
       1000
      ],
      "bounds": [
       [
        [
         580,
         -104
        ],
        [
         532,
         -134
        ]
       ],
       [
        [
         -199,
         -90
        ],
        [
         -223,
         -131
        ]
       ],
       [
        [
         239,
         3
        ],
        [
         169,
         -160
        ]
       ],
       [
        [
         336,
         -56
        ],
        [
         316,
         -95
        ]
       ],
       [
        [
         584,
         -46
        ],
        [
         556,
         -92
        ]
       ],
       [
        [
         93,
         0
        ],
        [
         65,
         -22
        ]
       ]
      ]
     },
     {
      "height": [
       14,
       15
      ],
      "bounds": [
       [
        [
         497,
         -44
        ],
        [
         450,
         -90
        ]
       ]
      ]
     },
     {
      "height": [
       3.9,
       7.6
      ],
      "bounds": [
       [
        [
         73,
         57
        ],
        [
         22,
         -38
        ]
       ]
      ]
     },
     {
      "height": [
       4.4,
       6.5
      ],
      "bounds": [
       [
        [
         119,
         -57
        ],
        [
         100,
         -42
        ]
       ]
      ]
     },
     {
      "height": [
       4.6,
       7.9
      ],
      "bounds": [
       [
        [
         279,
         -79
        ],
        [
         246,
         -1.4
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "3rd Floor",
    "label": "3F",
    "svgLayer": "Third_Floor",
    "tilePath": "https://assets.tarkov.dev/maps/customs_0.16/3rd/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       5.7,
       1000
      ],
      "bounds": [
       [
        [
         243,
         190
        ],
        [
         165,
         125
        ]
       ]
      ]
     },
     {
      "height": [
       7.7,
       11.3
      ],
      "bounds": [
       [
        [
         73,
         -73
        ],
        [
         22,
         -38
        ]
       ]
      ]
     },
     {
      "height": [
       6.7,
       11.6
      ],
      "bounds": [
       [
        [
         126,
         -64
        ],
        [
         88,
         -35
        ]
       ]
      ]
     },
     {
      "height": [
       8.0,
       11.1
      ],
      "bounds": [
       [
        [
         279,
         -79
        ],
        [
         246,
         -1.4
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "4th Floor",
    "label": "4F",
    "svgLayer": null,
    "tilePath": "https://assets.tarkov.dev/maps/customs_0.16/4th/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       11.2,
       54.7
      ],
      "bounds": [
       [
        [
         279,
         -79
        ],
        [
         246,
         -1.4
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "Underground",
    "label": "地下",
    "svgLayer": "Underground_Level",
    "tilePath": "https://assets.tarkov.dev/maps/customs_0.16/underground/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       -1000,
       0.5
      ],
      "bounds": [
       [
        [
         635,
         -137
        ],
        [
         620,
         -125
        ]
       ],
       [
        [
         473,
         -122
        ],
        [
         458,
         -110
        ]
       ],
       [
        [
         314,
         -173
        ],
        [
         308,
         -184
        ]
       ],
       [
        [
         349,
         -88
        ],
        [
         323,
         -32
        ]
       ],
       [
        [
         219,
         -158
        ],
        [
         193,
         -137
        ]
       ],
       [
        [
         122,
         -61
        ],
        [
         88,
         -40
        ]
       ]
      ]
     }
    ]
   }
  ]
 },
 {
  "key": "factory",
  "name": "Factory",
  "short": "FACTORY",
  "apiKeys": [
   "factory"
  ],
  "apiAliases": {},
  "svg": "Factory.svg",
  "svgCalibrated": true,
  "transform": [
   1.629,
   119.9,
   1.629,
   139.3
  ],
  "rotation": 90,
  "bounds": [
   [
    77,
    -64.5
   ],
   [
    -65.5,
    67.4
   ]
  ],
  "svgBounds": [
   [
    77,
    -64.5
   ],
   [
    -65.5,
    67.4
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -1,
     3
    ]
   }
  ],
  "baseLayer": "Ground_Floor",
  "baseLabel": "1F",
  "baseLabelSat": "1F",
  "tiles": {
   "path": "https://assets.tarkov.dev/maps/factory/main/{z}/{x}/{y}.png",
   "size": 256,
   "minZoom": 1,
   "maxZoom": 6
  },
  "levels": [
   {
    "id": "2nd Floor",
    "label": "2F",
    "svgLayer": "Second_Floor",
    "tilePath": "https://assets.tarkov.dev/maps/factory/2nd/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       3,
       6
      ]
     }
    ]
   },
   {
    "id": "3rd Floor",
    "label": "3F",
    "svgLayer": "Third_Floor",
    "tilePath": "https://assets.tarkov.dev/maps/factory/3rd/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       6,
       10000
      ]
     }
    ]
   },
   {
    "id": "Tunnels",
    "label": "地下",
    "svgLayer": "Basement",
    "tilePath": "https://assets.tarkov.dev/maps/factory/tunnels/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       -10000,
       -1
      ]
     }
    ]
   }
  ]
 },
 {
  "key": "interchange",
  "name": "Interchange",
  "short": "INTERCH.",
  "apiKeys": [
   "interchange"
  ],
  "apiAliases": {},
  "svg": "Interchange.svg",
  "svgCalibrated": true,
  "transform": [
   0.265,
   150.6,
   0.265,
   134.6
  ],
  "rotation": 180,
  "bounds": [
   [
    598,
    -442
   ],
   [
    -433,
    426
   ]
  ],
  "svgBounds": [
   [
    598,
    -442
   ],
   [
    -433,
    426
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -1000000000.0,
     1000000000.0
    ]
   }
  ],
  "baseLayer": "Ground_Level",
  "baseLabel": "地下",
  "baseLabelSat": "地上",
  "baseTitle": "地下駐車場（SVGのGround_Level。屋外の地形も同じ層に含まれます）",
  "tiles": {
   "path": "https://assets.tarkov.dev/maps/interchange/main/{z}/{x}/{y}.png",
   "size": 256,
   "minZoom": 1,
   "maxZoom": 6
  },
  "levels": [
   {
    "id": "2nd Floor",
    "label": "1F",
    "svgLayer": "First_Floor",
    "tilePath": null,
    "show": true,
    "extents": [
     {
      "height": [
       25,
       34
      ],
      "bounds": [
       [
        [
         120,
         218
        ],
        [
         -222,
         -327
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "3rd Floor",
    "label": "2F",
    "svgLayer": "Second_Floor",
    "tilePath": null,
    "show": false,
    "extents": [
     {
      "height": [
       34,
       1000
      ],
      "bounds": [
       [
        [
         120,
         218
        ],
        [
         -222,
         -327
        ]
       ]
      ]
     }
    ]
   }
  ]
 },
 {
  "key": "reserve",
  "name": "Reserve",
  "short": "RESERVE",
  "apiKeys": [
   "reserve"
  ],
  "apiAliases": {},
  "svg": "Reserve.svg",
  "svgCalibrated": true,
  "transform": [
   0.395,
   122.0,
   0.395,
   137.65
  ],
  "rotation": 180,
  "bounds": [
   [
    289,
    -293
   ],
   [
    -303,
    244
   ]
  ],
  "svgBounds": [
   [
    289,
    -274
   ],
   [
    -303,
    272
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -7,
     10000
    ]
   }
  ],
  "baseLayer": "Ground_Level",
  "baseLabel": "地上",
  "baseLabelSat": "地上",
  "tiles": {
   "path": "https://assets.tarkov.dev/maps/reserve/main/{z}/{x}/{y}.png",
   "size": 256,
   "minZoom": 2,
   "maxZoom": 6
  },
  "levels": [
   {
    "id": "2nd Floor",
    "label": "2F",
    "svgLayer": null,
    "tilePath": "https://assets.tarkov.dev/maps/reserve/2nd/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       22.1,
       25.7
      ],
      "bounds": [
       [
        [
         1,
         164
        ],
        [
         -17,
         199
        ]
       ]
      ]
     },
     {
      "height": [
       -3.5,
       -0.64
      ],
      "bounds": [
       [
        [
         -77,
         26
        ],
        [
         -177,
         106
        ]
       ],
       [
        [
         62,
         59
        ],
        [
         51,
         108
        ]
       ]
      ]
     },
     {
      "height": [
       -3.5,
       -0.64
      ],
      "bounds": [
       [
        [
         -104,
         -37
        ],
        [
         -177,
         5
        ]
       ]
      ]
     },
     {
      "height": [
       -3.9,
       -0.6
      ],
      "bounds": [
       [
        [
         -47,
         -47
        ],
        [
         -85,
         -18
        ]
       ]
      ]
     },
     {
      "height": [
       -4.3,
       -2.2
      ],
      "bounds": [
       [
        [
         -19.91,
         -13
        ],
        [
         -78,
         39
        ]
       ]
      ]
     },
     {
      "height": [
       -3.8,
       -1.1
      ],
      "bounds": [
       [
        [
         99,
         -50
        ],
        [
         -2,
         7
        ]
       ]
      ]
     },
     {
      "height": [
       -1.9,
       11.3
      ],
      "bounds": [
       [
        [
         191,
         -175
        ],
        [
         137,
         -120
        ]
       ]
      ]
     },
     {
      "height": [
       1,
       8
      ],
      "bounds": [
       [
        [
         -109,
         -156
        ],
        [
         -119,
         -147
        ]
       ],
       [
        [
         289,
         -92
        ],
        [
         299,
         -82
        ]
       ],
       [
        [
         3,
         -210
        ],
        [
         -7,
         -200
        ]
       ],
       [
        [
         195,
         -260
        ],
        [
         185,
         -250
        ]
       ],
       [
        [
         276,
         17
        ],
        [
         266,
         27
        ]
       ]
      ]
     },
     {
      "height": [
       -4.1,
       -1.2
      ],
      "bounds": [
       [
        [
         -128,
         -139
        ],
        [
         -146,
         -120
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "3rd Floor",
    "label": "3F",
    "svgLayer": null,
    "tilePath": "https://assets.tarkov.dev/maps/reserve/3rd/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       25.7,
       29.3
      ],
      "bounds": [
       [
        [
         1,
         164
        ],
        [
         -17,
         199
        ]
       ]
      ]
     },
     {
      "height": [
       -0.64,
       2.23
      ],
      "bounds": [
       [
        [
         -77,
         26
        ],
        [
         -177,
         106
        ]
       ]
      ]
     },
     {
      "height": [
       -0.64,
       2.23
      ],
      "bounds": [
       [
        [
         -104,
         -37
        ],
        [
         -177,
         5
        ]
       ]
      ]
     },
     {
      "height": [
       -0.6,
       10
      ],
      "bounds": [
       [
        [
         -47,
         -47
        ],
        [
         -85,
         -18
        ]
       ]
      ]
     },
     {
      "height": [
       -2.2,
       2.14
      ],
      "bounds": [
       [
        [
         -19.91,
         -13
        ],
        [
         -78,
         39
        ]
       ]
      ]
     },
     {
      "height": [
       -1.1,
       1.6
      ],
      "bounds": [
       [
        [
         99,
         -50
        ],
        [
         -2,
         7
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "4th Floor",
    "label": "4F",
    "svgLayer": null,
    "tilePath": "https://assets.tarkov.dev/maps/reserve/4th/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       29.3,
       36
      ],
      "bounds": [
       [
        [
         1,
         164
        ],
        [
         -17,
         199
        ]
       ]
      ]
     },
     {
      "height": [
       2.23,
       5
      ],
      "bounds": [
       [
        [
         -77,
         26
        ],
        [
         -177,
         106
        ]
       ]
      ]
     },
     {
      "height": [
       2.15,
       6.6
      ],
      "bounds": [
       [
        [
         -19.91,
         -13
        ],
        [
         -78,
         39
        ]
       ]
      ]
     },
     {
      "height": [
       1.6,
       4.7
      ],
      "bounds": [
       [
        [
         99,
         -50
        ],
        [
         -2,
         7
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "5th Floor",
    "label": "5F",
    "svgLayer": null,
    "tilePath": "https://assets.tarkov.dev/maps/reserve/5th/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       5,
       9.5
      ],
      "bounds": [
       [
        [
         -77,
         26
        ],
        [
         -177,
         106
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "Bunkers",
    "label": "地下壕",
    "svgLayer": "Bunkers",
    "tilePath": "https://assets.tarkov.dev/maps/reserve/bunkers/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       -10000,
       -7.27
      ],
      "bounds": [
       [
        [
         128,
         -208
        ],
        [
         18,
         -33
        ]
       ],
       [
        [
         -46,
         -42
        ],
        [
         -176,
         127
        ]
       ]
      ]
     },
     {
      "height": [
       -10000,
       -12
      ],
      "bounds": [
       [
        [
         -40,
         124
        ],
        [
         -124,
         189
        ]
       ]
      ]
     },
     {
      "height": [
       -10000,
       18
      ],
      "bounds": [
       [
        [
         23,
         173
        ],
        [
         -65,
         189
        ]
       ]
      ]
     },
     {
      "height": [
       -7.27,
       -3.2
      ],
      "bounds": [
       [
        [
         74,
         -196
        ],
        [
         19,
         -149
        ]
       ]
      ]
     },
     {
      "height": [
       -11,
       -4.6
      ],
      "bounds": [
       [
        [
         -246,
         -79
        ],
        [
         -274,
         -53
        ]
       ],
       [
        [
         238,
         -26
        ],
        [
         126,
         45
        ]
       ]
      ]
     }
    ]
   }
  ]
 },
 {
  "key": "woods",
  "name": "Woods",
  "short": "WOODS",
  "apiKeys": [
   "woods"
  ],
  "apiAliases": {},
  "svg": "Woods.svg",
  "svgCalibrated": true,
  "transform": [
   0.1855,
   112.95,
   0.1855,
   167.85
  ],
  "rotation": 180,
  "bounds": [
   [
    646,
    -914
   ],
   [
    -761,
    442
   ]
  ],
  "svgBounds": [
   [
    646,
    -914
   ],
   [
    -761,
    442
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -1000000000.0,
     1000000000.0
    ]
   }
  ],
  "baseLayer": "Ground_Level",
  "baseLabel": "地上",
  "baseLabelSat": "地上",
  "tiles": {
   "path": "https://assets.tarkov.dev/maps/woods/main_0.16/{z}/{x}/{y}.png",
   "size": 256,
   "minZoom": 2,
   "maxZoom": 6
  },
  "levels": []
 },
 {
  "key": "shoreline",
  "name": "Shoreline",
  "short": "SHORE",
  "apiKeys": [
   "shoreline"
  ],
  "apiAliases": {},
  "svg": "Shoreline.svg",
  "svgCalibrated": true,
  "transform": [
   0.16,
   83.2,
   0.16,
   111.1
  ],
  "rotation": 180,
  "bounds": [
   [
    504,
    -415
   ],
   [
    -1056,
    618
   ]
  ],
  "svgBounds": [
   [
    504,
    -415
   ],
   [
    -1056,
    618
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -1000,
     -1
    ]
   }
  ],
  "baseLayer": "Ground_Level",
  "baseLabel": "地上",
  "baseLabelSat": "地上",
  "tiles": {
   "path": "https://assets.tarkov.dev/maps/shoreline/main_summer/{z}/{x}/{y}.png",
   "size": 256,
   "minZoom": 2,
   "maxZoom": 6
  },
  "levels": [
   {
    "id": "2nd Floor",
    "label": "2F",
    "svgLayer": "Second_Floor",
    "tilePath": null,
    "show": false,
    "extents": [
     {
      "height": [
       -1,
       2
      ]
     }
    ]
   },
   {
    "id": "3rd Floor",
    "label": "3F",
    "svgLayer": "Third_Floor",
    "tilePath": null,
    "show": false,
    "extents": [
     {
      "height": [
       2,
       1000
      ]
     }
    ]
   },
   {
    "id": "Underground",
    "label": "地下",
    "svgLayer": "Underground_Level",
    "tilePath": null,
    "show": false,
    "extents": [
     {
      "height": [
       -1000,
       -5
      ],
      "bounds": [
       [
        [
         -137,
         -68
        ],
        [
         -237,
         -104
        ]
       ],
       [
        [
         -234,
         -134
        ],
        [
         -268,
         -163
        ]
       ]
      ]
     }
    ]
   }
  ]
 },
 {
  "key": "lighthouse",
  "name": "Lighthouse",
  "short": "LIGHTH.",
  "apiKeys": [
   "lighthouse"
  ],
  "apiAliases": {},
  "svg": "Lighthouse.svg",
  "svgCalibrated": true,
  "transform": [
   0.2,
   0,
   0.2,
   0
  ],
  "rotation": 180,
  "bounds": [
   [
    515,
    -998
   ],
   [
    -545,
    725
   ]
  ],
  "svgBounds": [
   [
    515,
    -998
   ],
   [
    -545,
    725
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -1000000000.0,
     1000000000.0
    ]
   }
  ],
  "baseLayer": "Ground_Level",
  "baseLabel": "地上",
  "baseLabelSat": "地上",
  "levels": []
 },
 {
  "key": "lab",
  "name": "The Lab",
  "short": "LAB",
  "apiKeys": [
   "the-lab"
  ],
  "apiAliases": {},
  "svg": "Labs.svg",
  "svgCalibrated": false,
  "transform": [
   0.575,
   281.2,
   0.575,
   193.7
  ],
  "rotation": 270,
  "bounds": [
   [
    -80,
    -477
   ],
   [
    -287,
    -193
   ]
  ],
  "svgBounds": [
   [
    -80,
    -477
   ],
   [
    -287,
    -193
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -0.9,
     3
    ]
   }
  ],
  "baseLayer": "First_Level",
  "baseLabel": "1F",
  "baseLabelSat": "1F",
  "tiles": {
   "path": "https://assets.tarkov.dev/maps/labs_v4/1st/{z}/{x}/{y}.png",
   "size": 175,
   "minZoom": 2,
   "maxZoom": 6
  },
  "levels": [
   {
    "id": "Second Level",
    "label": "2F",
    "svgLayer": "Second_Level",
    "tilePath": "https://assets.tarkov.dev/maps/labs_v4/2nd/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       3,
       10000
      ],
      "bounds": [
       [
        [
         -101,
         -422
        ],
        [
         -271,
         -270
        ]
       ]
      ]
     }
    ]
   },
   {
    "id": "Technical",
    "label": "技術階",
    "svgLayer": "Technical_Level",
    "tilePath": "https://assets.tarkov.dev/maps/labs_v4/technical/{z}/{x}/{y}.png",
    "show": false,
    "extents": [
     {
      "height": [
       -10000,
       -0.9
      ]
     }
    ]
   }
  ]
 },
 {
  "key": "terminal",
  "name": "Terminal",
  "short": "TERMINAL",
  "apiKeys": [
   "terminal"
  ],
  "apiAliases": {},
  "svg": "Terminal.svg",
  "svgCalibrated": true,
  "transform": [
   0.2,
   0,
   0.2,
   0
  ],
  "rotation": 180,
  "bounds": [
   [
    463,
    -580
   ],
   [
    -433,
    475
   ]
  ],
  "svgBounds": [
   [
    463,
    -580
   ],
   [
    -433,
    475
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -1000000000.0,
     1000000000.0
    ]
   }
  ],
  "baseLayer": "Ground_Level",
  "baseLabel": "地上",
  "baseLabelSat": "地上",
  "levels": []
 },
 {
  "key": "labyrinth",
  "name": "Labyrinth",
  "short": "LABYR.",
  "apiKeys": [
   "the-labyrinth"
  ],
  "apiAliases": {
   "the-labyrinth": [
    "labyrinth"
   ]
  },
  "svg": null,
  "svgCalibrated": false,
  "transform": [
   2.115,
   85.5,
   2.115,
   128.0
  ],
  "rotation": 270,
  "bounds": [
   [
    -52,
    -37
   ],
   [
    53,
    76
   ]
  ],
  "svgBounds": [
   [
    -52,
    -37
   ],
   [
    53,
    76
   ]
  ],
  "baseExtents": [
   {
    "height": [
     -1000000000.0,
     1000000000.0
    ]
   }
  ],
  "baseLayer": null,
  "baseLabel": "地上",
  "baseLabelSat": "地上",
  "tiles": {
   "path": "https://assets.tarkov.dev/maps/labyrinth/main/{z}/{x}/{y}.png",
   "size": 256,
   "minZoom": 1,
   "maxZoom": 6
  },
  "levels": []
 }
];
