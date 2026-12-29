#!/usr/bin/env python3
"""Build every demo page from the shared template + one JSON per design.

    python3 library/build.py            # build all variants
    python3 library/build.py night      # build only variants/night.json

To add a design: copy a variant JSON, change slug/theme/letter/password,
run the command, commit. A new look that is not one of the themes in
library/base.json is the only case that needs template CSS work.
"""
import copy
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TEMPLATE = os.path.join(HERE, "template", "index.html")
BASE = os.path.join(HERE, "base.json")
VARIANTS = os.path.join(HERE, "variants")
MARKER = "const DEFAULT_CONFIG = __VARIANT_CONFIG__;\n"


def build(path):
    tpl = open(TEMPLATE, encoding="utf-8").read()
    if MARKER not in tpl:
        raise SystemExit("template is missing the __VARIANT_CONFIG__ placeholder")
    base = json.load(open(BASE, encoding="utf-8"))
    v = json.load(open(path, encoding="utf-8"))

    theme = v["theme"]
    if theme not in base["themeSettings"]:
        raise SystemExit(f"{path}: theme {theme!r} is not in base.json themeSettings")
    name = v.get("name", "N")
    slug = v["slug"]

    cfg = copy.deepcopy(base)
    ts = cfg["themeSettings"][theme]
    colors = dict(ts["colors"]); colors.update(v.get("colors") or {})
    design = dict(ts.get("design") or {}); design.update(v.get("design") or {})
    ts["colors"] = colors
    ts["design"] = design

    cfg["theme"] = theme
    cfg["colors"] = colors
    cfg["password"] = v["password"]
    cfg["title"] = v["title"]
    cfg["subtitle"] = v.get("subtitle", f"إلى {name}")
    cfg["recipientName"] = v.get("recipientName", f"{name} (تجربة)")
    cfg["paragraphs"] = [{
        "text": v["letter"].replace("{name}", name),
        "question": v["question"],
        "song": v.get("song", "../music/bahebak.mp3"),
        "songName": os.path.basename(v.get("song", "bahebak.mp3")),
        "label": v["label"],
    }]
    cfg["final"]["title"] = v["final"]["title"]
    cfg["final"]["thanks"] = v["final"]["thanks"].replace("{name}", name)
    if v["final"].get("button"):
        cfg["final"]["button"] = v["final"]["button"]
    if v.get("typingSpeed"):
        cfg["typingSpeed"] = v["typingSpeed"]

    out = tpl.replace(MARKER, "const DEFAULT_CONFIG = " + json.dumps(cfg, ensure_ascii=False) + ";\n")
    if v.get("motion"):
        out = out.replace("<body>", f'<body data-motion="{v["motion"]}">', 1)

    out_dir = os.path.join(ROOT, slug)
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(out)
    print(f"built {slug:18s} theme={theme:10s} pw={cfg['password']:10s} "
          f"letter={len(cfg['paragraphs'][0]['text']):4d}  song={cfg['paragraphs'][0]['songName']}")


def main():
    wanted = sys.argv[1:]
    files = sorted(f for f in os.listdir(VARIANTS) if f.endswith(".json"))
    if wanted:
        files = [f for f in files if f[:-5] in wanted]
        if not files:
            raise SystemExit(f"no variants match {wanted}")
    for f in files:
        build(os.path.join(VARIANTS, f))


if __name__ == "__main__":
    main()
