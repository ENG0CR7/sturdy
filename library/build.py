#!/usr/bin/env python3
"""Build every demo page from the shared template + one JSON per design.

Usage (from the repo root, i.e. the folder that holds sturdy/):
    python3 library/build.py            # build all variants
    python3 library/build.py night      # build only variants/night.json

To add a design:
  1. copy library/variants/night.json to library/variants/<new>.json
  2. change "slug", "theme" (one of the themes already in the template),
     "password", "letter", "question", "final"
  3. run python3 library/build.py
  -> <repo>/<slug>/index.html is created and gets its own URL.

Nothing else needs touching: the template holds the layout, the animation,
the email/reply wiring and the theme colours.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)              # the folder the pages are served from
TEMPLATE = os.path.join(HERE, "template", "index.html")
BASE = os.path.join(HERE, "base.json")
VARIANTS = os.path.join(HERE, "variants")
MARKER = "const DEFAULT_CONFIG = __VARIANT_CONFIG__;\n"
CONFIG_RE = re.compile(r"const DEFAULT_CONFIG = (\{.*?\});\n", re.S)


def load_template():
    html = open(TEMPLATE, encoding="utf-8").read()
    if MARKER not in html:
        raise SystemExit("template is missing the __VARIANT_CONFIG__ placeholder")
    return html, json.load(open(BASE, encoding="utf-8"))


def build(path, tpl_html, base_cfg):
    v = json.load(open(path, encoding="utf-8"))
    theme = v["theme"]
    if theme not in base_cfg["themeSettings"]:
        raise SystemExit(f"{path}: theme {theme!r} is not in the template's themeSettings")
    name = v.get("name", "N")
    slug = v["slug"]

    cfg = json.loads(json.dumps(base_cfg))          # deep copy of the template defaults
    cfg["theme"] = theme
    cfg["colors"] = dict(base_cfg["themeSettings"][theme]["colors"])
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

    out_html = tpl_html.replace(
        MARKER, "const DEFAULT_CONFIG = " + json.dumps(cfg, ensure_ascii=False) + ";\n"
    )
    out_dir = os.path.join(ROOT, slug)
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(out_html)
    print(f"built {slug}/index.html  theme={theme}  password={cfg['password']}  "
          f"letter={len(cfg['paragraphs'][0]['text'])} chars")


def main():
    tpl_html, base_cfg = load_template()
    wanted = sys.argv[1:]
    files = sorted(f for f in os.listdir(VARIANTS) if f.endswith(".json"))
    if wanted:
        files = [f for f in files if f[:-5] in wanted]
        if not files:
            raise SystemExit(f"no variants match {wanted}")
    for f in files:
        build(os.path.join(VARIANTS, f), tpl_html, base_cfg)


if __name__ == "__main__":
    main()
