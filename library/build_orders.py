#!/usr/bin/env python3
"""Build the sixteen order pages from library/order.tmpl.

Each design keeps its own look: palette, font, corner radius, spacing, width
and entrance motion all come from library/variants/<design>.json plus the
theme defaults in library/base.json. What changes is the content: an order
page, not a letter.

    python3 library/build_orders.py            # all designs
    python3 library/build_orders.py night      # one design
"""
import copy
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TEMPLATE = os.path.join(HERE, "order.tmpl")
BASE = os.path.join(HERE, "base.json")
VARIANTS = os.path.join(HERE, "variants")

FONTS = {
    "amiri": "'Amiri', Georgia, serif",
    "tajawal": "'Tajawal', 'Segoe UI', sans-serif",
    "cairo": "'Cairo', 'Segoe UI', sans-serif",
}

HEADLINES = {
    "romantic":  "صفحة مخصوص <em>للي بتحبها</em> 💗",
    "night":     "كلمة في نص الليل، على <em>صفحة باسمها</em> 🌙",
    "modern":    "حاجة معمولة بذوق، <em>وباسم حد واحد</em>",
    "y2k":       "رسالة زي أيام الكاسيت <em>على النت</em> 💾",
    "editorial": "رسالة على ورق، <em>بس على النت</em>",
    "scrapbook": "دفتر صغير <em>باسمها</em>، فيه حكايتكم",
    "moon":      "رسالة تحت القمر، <em>بكلمة سر</em> 🌙",
    "awal":      "من أول مرة، <em>لآخر مرة</em>",
    "sleep":     "آخر حاجة تقراها <em>قبل ما تنام</em>",
    "plan":      "خطة من ٨ نقط، <em>على صفحة واحدة</em>",
    "nokia":     "١٦٠ حرف، <em>ووصلت</em>",
    "interview": "غلاف مجلة، <em>بس لشخص واحد</em>",
    "tickets":   "تذكرة لليوم اللي جاي <em>معاها</em>",
    "wish":      "أمنية على صفحة <em>وباسمها</em> ⭐",
    "morning":   "صباح الخير، <em>مكتوب على صفحة</em>",
    "rain":      "ليلة مطر، <em>ورسالة مستنياها</em>",
}

LEAD = ("صفحة بتتعمل مخصوص لشخص واحد: اسمها، وكلمة سر، ورسالة بتتكتب قدام عينها، "
        "ومعاها أغنية، وسؤال بترد عليه، وردّها بيوصلك إنت.")


def build(path):
    tpl = open(TEMPLATE, encoding="utf-8").read()
    base = json.load(open(BASE, encoding="utf-8"))
    v = json.load(open(path, encoding="utf-8"))
    theme = v["theme"]
    ts = base["themeSettings"][theme]

    colors = copy.deepcopy(ts["colors"]); colors.update(v.get("colors") or {})
    design = copy.deepcopy(ts.get("design") or {}); design.update(v.get("design") or {})
    font = FONTS.get(design.get("font", "amiri"), FONTS["amiri"])
    motion = v.get("motion", "rise")

    html = (tpl
            .replace("__BG__", colors["bg"])
            .replace("__ACCENT__", colors["accent"])
            .replace("__PRIMARY__", colors["primary"])
            .replace("__TEXT__", colors["text"])
            .replace("__RADIUS__", str(design.get("radius", 24)))
            .replace("__SPACING__", str(design.get("spacing", 36)))
            .replace("__WIDTH__", str(design.get("width", 620)))
            .replace("__FONT__", font)
            .replace("__MOTION__", motion.capitalize())
            .replace("__HEADLINE__", HEADLINES.get(os.path.basename(path)[:-5], "صفحة مخصوص <em>للي بتحبها</em>"))
            .replace("__LEAD__", LEAD))

    out_dir = os.path.join(ROOT, v["slug"])
    os.makedirs(out_dir, exist_ok=True)
    open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8").write(html)
    print(f"order page {v['slug']:18s} theme={theme:10s} font={design.get('font','amiri'):8s} "
          f"radius={design.get('radius',24):>3} width={design.get('width',620):>4} motion={motion}")


def main():
    wanted = sys.argv[1:]
    files = sorted(f for f in os.listdir(VARIANTS) if f.endswith(".json"))
    if wanted:
        files = [f for f in files if f[:-5] in wanted]
    for f in files:
        build(os.path.join(VARIANTS, f))


if __name__ == "__main__":
    main()
