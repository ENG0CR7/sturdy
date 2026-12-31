#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build one customer page from an order JSON. Does NOT push.

    python3 tools/publish_page.py /workspace/orders/<code>.json

Reads site/d/<slug>/index.html, fills the customer's fields, downloads the
song and photos into site/p/<code>/assets/ and rewrites every src to the
local copy. Refuses to write a page that still points at litter.catbox.moe.
"""
import json, os, re, sys, html, urllib.request, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)

DESIGNS = {
    # the eight in the gallery
    "ظرف مختوم": "makhtoum", "درج مقفول": "moqfal",
    "حكايتنا": "hikayatna-asl", "رسالة خاصة": "khasa",
    "ستارة": "setara", "تذكرة": "tazkara",
    "فانوس": "fanoos", "كاسيت": "kasit", "رسالة حب": "rasala-hob",
    # out of the gallery, still buildable for pages already sold
    "مظروف": "mazrouf", "درج": "darg", "ظرف بريدي": "barid",
    "رسالة من القلب": "risala", "حكايتنا القديم": "hikayatna",
}
# (what the customer pays, the list price it is discounted from)
PRICES = {"hikayatna-asl": (150, 200), "khasa": (150, 200),
          "hikayatna": (150, 200), "risala": (150, 200)}
DEFAULT_PRICES = (100, 150)
# these two carry their content in a var ORDER={...} line instead of template text
ORDER_TEMPLATES = {"hikayatna", "risala"}
PLACEHOLDER_NAME = "اسمها"
LEGACY_NAME = "سارة"        # the old placeholder; accepted while designs are converted
DEFAULT_NAME = "اسمها"
DEFAULT_MSG = "كل سنة وانتوا مع بعض، وكل يوم بيزيد حبي ليك."
DEFAULT_ASK = "إيه أحلى حاجة حصلت ليك السنة دي؟"
REPLY_EMAIL = "abokamalmostafa555@gmail.com"   # every page emails its reply here (Mustafa, 31 Dec 2026)
DEFAULT_CODE = "4729"
DEFAULT_START = "2023-05-14"
UA = {"User-Agent": "Mozilla/5.0 (compatible; sturdy-publish/1.0)"}


def die(msg):
    print("ERROR: " + msg, file=sys.stderr)
    sys.exit(1)


def fetch(url, dest):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=90) as r:
        data = r.read()
        ctype = r.headers.get("Content-Type", "")
    if not data:
        die("empty download: " + url)
    with open(dest, "wb") as f:
        f.write(data)
    return len(data), ctype


def ext_for(url, ctype, fallback):
    path = urllib.parse.urlparse(url).path
    ext = os.path.splitext(path)[1].lower()
    if ext in (".mp3", ".m4a", ".wav", ".ogg", ".aac", ".opus"):
        return ext
    if ext in (".png", ".jpg", ".jpeg", ".webp", ".gif"):
        return ext
    guess = {
        "audio/mpeg": ".mp3", "audio/mp4": ".m4a", "audio/x-m4a": ".m4a",
        "audio/wav": ".wav", "audio/ogg": ".ogg", "audio/aac": ".aac",
        "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp",
        "image/gif": ".gif",
    }.get((ctype or "").split(";")[0].strip().lower())
    return guess or fallback


def wa_number(raw):
    """Normalise a phone number only so it can be recognised; never used for the reply link."""
    d = re.sub(r"\D", "", raw or "")
    if d.startswith("00"):
        d = d[2:]
    return d



def replace_line(doc, prefix, newline):
    out, hit = [], 0
    for line in doc.split("\n"):
        if line.strip().startswith(prefix):
            out.append(newline); hit += 1
        else:
            out.append(line)
    return "\n".join(out), hit


def build_order_page(doc, slug, order, name, message, ask, start, page_code, reply,
                     photo_meta, song_ext, sale):
    """The two rich designs: all content lives in one ORDER object."""
    order_js = {
        "name": name, "from": order.get("from") or "", "message": message, "ask": ask,
        "date": start, "code": page_code, "phone": reply, "price": "%d جنيه" % sale,
        "timeline": order.get("timeline") or [], "voices": order.get("voiceAssets") or [],
        "poem": order.get("poem") or "", "poemSub": order.get("poemSub") or "",
        "closing": order.get("closing") or "",
    }
    doc, n = replace_line(doc, "var ORDER = ",
                          "var ORDER = " + json.dumps(order_js, ensure_ascii=False) + ";")
    if n != 1:
        die("template %s has no single 'var ORDER = ...' line" % slug)
    if "var PHOTOS = " in doc:
        photos = ["assets/photo-%d%s" % (i + 1, e) for i, e in enumerate(photo_meta)]
        doc, n2 = replace_line(doc, "var PHOTOS = ", "var PHOTOS = " + json.dumps(photos) + ";")
        if n2 != 1:
            die("template %s has no single 'var PHOTOS = ...' line" % slug)
    doc = doc.replace("assets/song.mp3", "assets/song" + song_ext)
    # the static placeholder name in the markup (the envelope title and the seal)
    doc = doc.replace(">إلى " + PLACEHOLDER_NAME + "<", ">إلى " + html.escape(name, quote=False) + "<")
    doc = doc.replace(">" + PLACEHOLDER_NAME + "<", ">" + html.escape(name, quote=False) + "<")
    if PLACEHOLDER_NAME in doc:
        die("built page still shows the placeholder name %r — the order name did not fill" % PLACEHOLDER_NAME)
    if '"name": "%s"' % name not in doc.replace('"name":"', '"name": "'):
        die("built page does not carry the customer's name")
    return doc


def build(order):
    code = (order.get("code") or "").strip()
    design = (order.get("design") or "").strip()
    name = (order.get("name") or "").strip()
    message = (order.get("message") or "").strip()
    ask = (order.get("ask") or "").strip()
    reply = (order.get("replyTo") or "").strip()
    start = (order.get("startDate") or "").strip()
    page_code = str(order.get("pageCode") or "").strip()
    song_url = (order.get("song") or "").strip()
    song_name = (order.get("songName") or "").strip()
    photos = [p for p in (order.get("photos") or []) if p]

    if not code:
        die("order has no code")
    if design not in DESIGNS:
        die("unknown design %r (known: %s)" % (design, ", ".join(DESIGNS)))
    if not name:
        die("order has no name")
    if not message:
        die("order has no message")
    if not re.fullmatch(r"\d{4}", page_code):
        die("pageCode %r is not four digits" % page_code)
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", start):
        die("startDate %r is not YYYY-MM-DD" % start)
    if not reply:
        print("WARN: no replyTo in the order; the reply button keeps the template number")
    if not song_url:
        die("order has no song url")

    slug = DESIGNS[design]
    tpl_path = os.path.join(SITE, "d", slug, "index.html")
    if not os.path.exists(tpl_path):
        die("template missing: " + tpl_path)
    with open(tpl_path, encoding="utf-8") as f:
        doc = f.read()

    sale, list_price = PRICES.get(slug, DEFAULT_PRICES)
    out_dir = os.path.join(SITE, "p", code)
    assets = os.path.join(out_dir, "assets")
    os.makedirs(assets, exist_ok=True)

    # ---- assets first: if the download dies the page is never written
    song_bytes, ctype = fetch(song_url, os.path.join(assets, "song.bin"))
    song_ext = ext_for(song_url, ctype, ".mp3")
    os.replace(os.path.join(assets, "song.bin"), os.path.join(assets, "song" + song_ext))

    photo_meta = []
    for i, url in enumerate(photos, 1):
        raw = os.path.join(assets, "photo-%d.bin" % i)
        n, ctype = fetch(url, raw)
        ext = ext_for(url, ctype, ".png")
        os.replace(raw, os.path.join(assets, "photo-%d%s" % (i, ext)))
        photo_meta.append(ext)

    # ---- optional voice notes (the rich design can show them; the form collects none yet)
    voice_assets = []
    for i, url in enumerate([v for v in (order.get("voices") or []) if v], 1):
        raw = os.path.join(assets, "voice-%d.bin" % i)
        n, ctype = fetch(url, raw)
        ext = ext_for(url, ctype, ".mp3")
        os.replace(raw, os.path.join(assets, "voice-%d%s" % (i, ext)))
        voice_assets.append("assets/voice-%d%s" % (i, ext))
    order["voiceAssets"] = voice_assets

    if slug in ORDER_TEMPLATES:
        doc = build_order_page(doc, slug, order, name, message, ask, start, page_code,
                               reply, photo_meta, song_ext, sale)
        if "litter.catbox.moe" in doc:
            die("built page still points at litter.catbox.moe — refusing to write it")
        if page_code != DEFAULT_CODE and DEFAULT_CODE in doc:
            die("built page still contains the default gate code %s" % DEFAULT_CODE)
        with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as f:
            f.write(doc)
        print(json.dumps({
            "code": code, "design": design, "slug": slug, "name": name,
            "pageCode": page_code, "startDate": start, "reply": reply, "price": "%d جنيه" % sale,
            "song": "assets/song" + song_ext,
            "photos": ["assets/photo-%d%s" % (i + 1, e) for i, e in enumerate(photo_meta)],
            "voices": voice_assets, "out": out_dir,
        }, ensure_ascii=False, indent=1))
        return

    # ---- text substitutions (the six flat templates)
    esc = lambda s: html.escape(s, quote=False)
    doc, n1 = re.subn(r'(<em[^>]*>)(?:' + re.escape(DEFAULT_NAME) + '|' + re.escape(LEGACY_NAME) + r')(</em>)',
                      lambda m: m.group(1) + esc(name) + m.group(2), doc)
    doc, n2 = re.subn(r'(<p class="msg">)' + re.escape(DEFAULT_MSG) + r'(</p>)',
                      lambda m: m.group(1) + esc(message) + m.group(2), doc)
    if ask:
        doc, n3 = re.subn(re.escape(DEFAULT_ASK), lambda m: esc(ask), doc)
    else:
        n3 = 0
        print("WARN: order has no question; the template's default question stays")
    doc = doc.replace('--code:"%s"' % DEFAULT_CODE, '--code:"%s"' % page_code)  # mazrouf's unused CSS var
    doc, n4 = re.subn(r"var CODE\s*=\s*'[^']*'", "var CODE = '%s'" % page_code, doc)
    doc, n5 = re.subn(r"START\s*=\s*'[^']*'", "START='%s'" % start, doc)
    doc, n6 = re.subn(r'(<b id="startDate">)[^<]*(</b>)',
                      lambda m: m.group(1) + start + m.group(2), doc)

    # reply box metadata: what the reply email must carry so the order is identifiable
    meta = json.dumps({"design": design, "to": name, "from": order.get("from") or "",
                       "phone": reply, "price": "%d جنيه" % sale},
                      ensure_ascii=False, separators=(",", ":"))
    doc, n7 = re.subn(r"var META=\{[^}]*\};", lambda m: "var META=" + meta + ";", doc)

    # ---- photos
    tags = list(re.finditer(r'<img src="assets/p\d+\.png"[^>]*>', doc))
    if not tags:
        die("template %s has no photo slot" % slug)
    if not photo_meta:
        print("WARN: order has no photos; leaving the template placeholders")
    else:
        pieces, last = [], 0
        for i, m in enumerate(tags):
            pieces.append(doc[last:m.start()])
            if i < len(photo_meta):
                pieces.append('<img src="assets/photo-%d%s" alt="">' % (i + 1, photo_meta[i]))
            else:
                pieces.append("<!--DROP-->")
            last = m.end()
        pieces.append(doc[last:])
        doc = "".join(pieces)
        # an empty wrapper would leave a blank polaroid / frame behind
        doc = re.sub(r'<div class="frame">\s*<!--DROP-->\s*</div>', "", doc)
        doc = re.sub(r"\s*<!--DROP-->", "", doc)
        # more photos than slots: repeat the last slot's markup
        extra = len(photo_meta) - len(tags)
        if extra > 0:
            tmpl_tag = '<img src="assets/photo-1%s" alt="">' % photo_meta[0]
            add = "".join('<img src="assets/photo-%d%s" alt="">' % (len(tags) + k + 1, photo_meta[len(tags) + k - 1])
                          for k in range(extra))
            idx = doc.rfind('<img src="assets/photo-')
            end = doc.find(">", idx) + 1
            doc = doc[:end] + add + doc[end:]

    # ---- song: the display label first, so the src path is not caught by it
    if song_name:
        doc = re.sub(r'(?<!assets/)song\.mp3', lambda m: esc(song_name), doc)
    doc, n8 = re.subn(r'src="assets/song\.mp3"', 'src="assets/song%s"' % song_ext, doc)

    if PLACEHOLDER_NAME in doc:
        die("built page still shows the placeholder name %r — the order name did not fill" % PLACEHOLDER_NAME)
    if "litter.catbox.moe" in doc:
        die("built page still points at litter.catbox.moe — refusing to write it")
    if page_code != DEFAULT_CODE and DEFAULT_CODE in doc:
        die("built page still contains the default gate code %s" % DEFAULT_CODE)
    for field, hits in (("name", n1), ("message", n2), ("question", n3), ("code", n4), ("start", n5), ("reply meta", n7)):
        if hits == 0:
            die("substitution for %s matched nothing — the template placeholder changed" % field)
    if n7 == 0:
        die("template has no var META={...} line — the reply email would carry no order details")

    with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(doc)

    print(json.dumps({
        "code": code, "design": design, "slug": slug, "name": name,
        "pageCode": page_code, "startDate": start, "reply": reply,
        "song": "assets/song" + song_ext, "song_bytes": song_bytes,
        "photos": ["assets/photo-%d%s" % (i + 1, e) for i, e in enumerate(photo_meta)],
        "out": out_dir,
    }, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        die("usage: publish_page.py <order.json>")
    with open(sys.argv[1], encoding="utf-8") as f:
        build(json.load(f))
