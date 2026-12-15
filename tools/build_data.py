"""Build TARKOV ARCHIVE data files from the-hideout sources.

usage: python3 -I build_data.py <tarkov-dev maps.json> <svg repo dir> <out app dir>
"""
import json
import os
import sys

MAPS_JSON, SVG_DIR, OUT = sys.argv[1], sys.argv[2], sys.argv[3]

ORDER = [
    # our key, tarkov-dev config key, svg file, API normalizedName(s) (variants), name, short label
    ("streets", "streets-of-tarkov", "StreetsOfTarkov.svg", ["streets-of-tarkov"], "Streets of Tarkov", "STREETS"),
    ("groundzero", "ground-zero", "GroundZero.svg", ["ground-zero", "ground-zero-21"], "Ground Zero", "GZ"),
    ("customs", "customs", "Customs.svg", ["customs"], "Customs", "CUSTOMS"),
    ("factory", "factory", "Factory.svg", ["factory"], "Factory", "FACTORY"),
    ("interchange", "interchange", "Interchange.svg", ["interchange"], "Interchange", "INTERCH."),
    ("reserve", "reserve", "Reserve.svg", ["reserve"], "Reserve", "RESERVE"),
    ("woods", "woods", "Woods.svg", ["woods"], "Woods", "WOODS"),
    ("shoreline", "shoreline", "Shoreline.svg", ["shoreline"], "Shoreline", "SHORE"),
    ("lighthouse", "lighthouse", "Lighthouse.svg", ["lighthouse"], "Lighthouse", "LIGHTH."),
    ("lab", "the-lab", "Labs.svg", ["the-lab"], "The Lab", "LAB"),
    ("terminal", "terminal", "Terminal.svg", ["terminal"], "Terminal", "TERMINAL"),
    ("labyrinth", "the-labyrinth", None, ["the-labyrinth"], "Labyrinth", "LABYR."),
]
# alternative API names to try when the primary one has no data
API_ALIASES = {"the-labyrinth": ["labyrinth"]}

LEVEL_JA = {
    "2nd Floor": "2F", "3rd Floor": "3F", "4th Floor": "4F", "5th Floor": "5F",
    "Underground": "地下", "Garage": "地下駐車場", "Tunnels": "地下", "Bunkers": "地下壕",
    "Second Level": "2F", "Technical": "技術階",
}
BASE_JA = {"factory": "1F", "lab": "1F", "interchange": "地下"}
BASE_JA_SAT = {"factory": "1F", "lab": "1F"}
BASE_TITLE = {"interchange": "地下駐車場（SVGのGround_Level。屋外の地形も同じ層に含まれます）"}
# Interchange: tarkov.dev counts the underground garage as floor 1, so its "2nd Floor"
# (SVG First_Floor) is the mall's ground floor in game.
LEVEL_OVERRIDE = {"interchange": {"2nd Floor": "1F", "3rd Floor": "2F"}}
# The Lab: tarkov.dev has no SVG for it, but Labs.svg has these floor groups
LAB_SVG_LAYERS = {"Second Level": "Second_Level", "Technical": "Technical_Level"}

cfgs = {}
for group in json.load(open(MAPS_JSON, encoding="utf-8")):
    for m in group.get("maps", []):
        if m.get("projection") == "interactive":
            cfgs[m["key"]] = m

out_maps = []
for key, tdkey, svg, api_keys, name, short in ORDER:
    c = cfgs[tdkey]
    has_svg = bool(svg and os.path.exists(os.path.join(SVG_DIR, svg)))
    entry = {
        "key": key, "name": name, "short": short, "apiKeys": api_keys,
        "apiAliases": {k: API_ALIASES[k] for k in api_keys if k in API_ALIASES},
        "svg": svg if has_svg else None,
        # tarkov.dev places this SVG with these bounds → markers can be drawn on it
        "svgCalibrated": has_svg and bool(c.get("svgPath")),
        "transform": c["transform"],
        "rotation": c.get("coordinateRotation", 0),
        "bounds": c["bounds"],
        "svgBounds": c.get("svgBounds") or c["bounds"],
        "baseExtents": [{"height": c.get("heightRange") or [-1e9, 1e9]}],
        "baseLayer": c.get("svgLayer") or ("First_Level" if key == "lab" else None),
        "baseLabel": BASE_JA.get(key, "地上"),
        "baseLabelSat": BASE_JA_SAT.get(key, "地上"),
    }
    if key in BASE_TITLE:
        entry["baseTitle"] = BASE_TITLE[key]
    if c.get("tilePath"):
        entry["tiles"] = {"path": c["tilePath"], "size": c.get("tileSize") or 256,
                          "minZoom": c.get("minZoom", 1), "maxZoom": c.get("maxZoom", 6)}
    levels = []
    for layer in c.get("layers") or []:
        svg_layer = layer.get("svgLayer") or (LAB_SVG_LAYERS.get(layer["name"]) if key == "lab" else None)
        if not svg_layer and not layer.get("tilePath"):
            continue
        levels.append({
            "id": layer["name"],
            "label": LEVEL_OVERRIDE.get(key, {}).get(layer["name"]) or LEVEL_JA.get(layer["name"], layer["name"]),
            "svgLayer": svg_layer if has_svg else None,
            "tilePath": layer.get("tilePath"),
            "show": bool(layer.get("show")),
            "extents": [{"height": e["height"], **({"bounds": [b[:2] for b in e["bounds"]]} if e.get("bounds") else {})}
                        for e in layer.get("extents") or []],
        })
    entry["levels"] = levels
    out_maps.append(entry)

os.makedirs(os.path.join(OUT, "js"), exist_ok=True)
os.makedirs(os.path.join(OUT, "maps"), exist_ok=True)
with open(os.path.join(OUT, "js", "config.js"), "w", encoding="utf-8") as f:
    f.write("// 自動生成: tools/build_data.py（出典: the-hideout/tarkov-dev src/data/maps.json, MIT License）\n")
    f.write("window.TA_MAPS = " + json.dumps(out_maps, ensure_ascii=False, indent=1) + ";\n")

# Wrap each SVG in a JS file so the app also works when opened directly via file://
for e in out_maps:
    if not e.get("svg"):
        continue
    with open(os.path.join(SVG_DIR, e["svg"]), encoding="utf-8") as f:
        text = f.read()
    with open(os.path.join(OUT, "maps", e["key"] + ".js"), "w", encoding="utf-8") as f:
        f.write("// " + e["svg"] + " — the-hideout/tarkov-dev-svg-maps (CC BY-NC-SA 4.0)\n")
        f.write("window.TA_registerSvg(" + json.dumps(e["key"]) + "," + json.dumps(text) + ");\n")

for e in out_maps:
    print(e["key"], "svg" if e["svg"] else "-", "cal" if e["svgCalibrated"] else "-", "tiles" if e.get("tiles") else "-",
          [(l["label"], "s" if l["svgLayer"] else "", "t" if l["tilePath"] else "") for l in e["levels"]])
