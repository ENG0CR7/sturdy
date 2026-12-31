# DESIGN-CHECKLIST.md — what a design must satisfy to be publishable

For whoever builds a design page. The pipeline is `tools/publish_page.py` + `tools/push_site.py`;
`PUBLISH.md` explains the order loop. This file is the contract a `/d/<slug>/` page has to meet.

Two kinds of design exist. Pick the one that matches yours; do not mix them.

---

## 1. The flat kind (the six: مظروف، درج، كاسيت، ستارة، فانوس، تذكرة)

`publish_page.py` builds these by **string-matching placeholder text** inside `d/<slug>/index.html`.
Every one of these must appear exactly once, or the build dies loudly instead of shipping a wrong page:

| What | Exact string in the template | Replaced with |
|---|---|---|
| recipient name | `<em>اسمها</em>` (and `<em id="toName">اسمها</em>` if present) | the order's `name` |
| message | `<p class="msg">كل سنة وانتوا مع بعض، وكل يوم بيزيد حبي ليك.</p>` | the order's `message` |
| question | `إيه أحلى حاجة حصلت ليك السنة دي؟` | the order's `ask` |
| gate code | `var CODE='4729'` or `var CODE = '4729'` | the customer's four digits |
| start date | `START='2023-05-14'` | the order's `startDate` |
| photo slots | `<img src="assets/p1.png">`, `assets/p2.png` … | `assets/photo-1.png`, `photo-2.png` … (extra slots dropped, extra photos added) |
| song | `src="assets/song.mp3"` and a visible `song.mp3` label | `assets/song.<ext>` and the customer's file name |
| reply meta | one line `var META={...};` | design, «إلى» name, buyer name, buyer number, price |
| reply button | `document.getElementById('ansBtn')` handler posting to `https://flowform.to/` + the owner's address | left as is |

The name substitution accepts `<em>اسمها</em>` **or** the legacy `<em>سارة</em>` while designs are
being converted, but ship `اسمها`. If you change any of those strings, change the regex in
`build()` in the same commit.

## 2. The rich kind (حكايتنا، رسالة من القلب)

These carry their content in one object, not in template text:

- `var ORDER = {...};` — a single line. The builder rewrites that whole line.
- `var PHOTOS = [...];` — only if the design shows photos.
- Keys the builder writes: `name`, `from`, `message`, `ask`, `date`, `code`, `phone`, `price`,
  `timeline` (`date|title|text` lines), `voices`, `poem`, `poemSub`, `closing`.
- The page must read the gate code from `ORDER.code`, the letter from `ORDER.message`, the name from
  `ORDER.name`, the song from `assets/song.mp3`, the photos from `PHOTOS`, and the reply must carry
  `ORDER.phone` and `ORDER.price`.

A template — flat or rich — must ship with the same neutral placeholder name, `اسمها` and a neutral placeholder
message — never a real person's name or letter. The builder refuses to write a page that still
contains the placeholder name, or that has no name or message in the order.

---

## 3. Both kinds must satisfy

1. **Gate.** A four-digit code that comes from the order (`pageCode`). Wrong code shows an error and
   reveals nothing. The page must be unreadable before the code is entered.
2. **Assets from the order.** The song and photos are downloaded into `p/<code>/assets/` and every
   `src` points at `assets/…`. A built page may not contain `litter.catbox.moe` anywhere; the
   builder refuses to write one that does.
3. **The reply box.** «ابعت الرد» POSTs `application/x-www-form-urlencoded` with
   `redirect:'manual'` to `https://flowform.to/` + `['abokamalmostafa','555','@gmail','.com'].join('')`
   and sends: `_subject` = `رد على صفحة <code> — <design>`, `نوع الرسالة`, `كود الصفحة`, `التصميم`,
   `المبلغ`, `اسم صاحب الصفحة`, `اسم الزبون`, `رقم الزبون`, `الرد`, `لينك الصفحة`, `الوقت`, `_gotcha`.
   No `wa.me`, no `mailto:`.
4. **No editor in the page.** No settings panel, no contenteditable admin, no IndexedDB config,
   no download-a-copy button. A visitor must not be able to change what the page says.
5. **390px first.** The page is opened on a phone with one thumb. Check it at 390x844.
6. **Self-contained.** No build step, no bundler: `d/<slug>/index.html` plus `d/<slug>/assets/`.

---

## 4. Registering a new design — who edits what

Two agents are building designs at the same time as this file was written, so the shared files are
owned by one person (the pipeline owner). **A design agent touches only its own folder:**

```
d/<slug>/index.html
d/<slug>/assets/            (p1.png, p2.png, song.mp3 for the demo)
```

Do not edit `gallery/index.html`, `editor.js`, `tools/publish_page.py`, `PUBLISH.md` or this file —
two agents editing them at once is how a card disappears or a price goes wrong. Send the pipeline
owner, with the finished folder:

| | |
|---|---|
| Arabic design name (exactly as it appears in the order email) | e.g. `حكايتنا` |
| slug (the folder name) | e.g. `hikayatna` |
| list price (struck through) | e.g. `200` |
| the price the customer pays | e.g. `150` |

and the owner registers it in the four places in one commit:

1. `tools/publish_page.py` — `DESIGNS` (Arabic name → slug), and `PRICES` / `ORDER_TEMPLATES` if it
   is not a default flat design.
2. `gallery/index.html` — one `a.card` with `data-design="<Arabic name>"`, `href="../d/<slug>/"`, and
   its `.pr` row (struck list price, paying price, discount badge). Premium designs go above the
   rule, the flat ones below it.
3. `editor.js` — `PALETTE` (so the editor opens it) and `PRICE` (so the order email's `المبلغ:` is
   right for the design the customer picked).
4. `d/<slug>/` — the folder itself.

Change a price in all of those in the same commit.

## 5. Verify before you call it done

```bash
cd /workspace/site
python3 tools/publish_page.py /workspace/orders/<code>.json   # must print the order summary, not die
grep -c litter.catbox.moe p/<code>/index.html                 # must be 0
grep -o 'var CODE[^;]*;' p/<code>/index.html                  # must be the customer's code
```

Then open the page at 390px, enter the code, and check: the name, the message, the counter, the
photo, the song playing from `assets/`, and «ابعت الرد» actually landing an email with the code and
the price in it. A source read is not a check.
