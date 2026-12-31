# PUBLISH.md — from an order email to a live page

Written for whoever picks this up cold. Everything here was run end to end on 31 Dec 2026
(order `ctvnr4`, page `https://eng0cr7.github.io/sturdy/p/ctvnr4/`). If a step below disagrees
with the code, the code wins — but read this first, it will save you an hour.

Repo: `ENG0CR7/sturdy`, branch `main`, GitHub Pages. Local checkout lives at `/workspace/site`
(the repo root is that directory). Publishing scripts live one level up, in `/workspace`.

---

## 1. The loop, start to finish

1. **The customer places the order** on the gallery page (`/gallery/`). They pick a design,
   write the name and the message, pick an occasion and a start date, write a question,
   choose a four-digit page code, upload a song and photos, then hit «إنشاء رابط», copy the
   order code into their transfer note, and hit «أكدت التحويل — ابعت الطلب».
2. **The order email lands** in `abokamalmostafa555@gmail.com` from `forms@flowform.to`.
   Subject: `طلب جديد — <design> — <name>`. The body carries every field, one per line:

   | Email line | Order JSON key | Notes |
   |---|---|---|
   | `كود الطلب:` | `code` | the order code, also the folder name under `p/` |
   | `المبلغ:` | — | ١٥٠ جنيه, informational only |
   | `التصميم:` | `design` | Arabic design name, maps to a slug (table in §4) |
   | `اسمك:` | `from` | the sender's own name, never printed on the page |
   | `اسم صاحب الصفحة:` | `name` | goes into «إلى …» |
   | `الرسالة:` | `message` | |
   | `المناسبة:` | — | see the gap in §7 |
   | `السؤال:` | `ask` | empty when the package has no reply field |
   | `كود الصفحة:` | `pageCode` | **the four-digit gate code** |
   | `تاريخ البداية:` | `startDate` | `YYYY-MM-DD`, the day count is computed in the page |
   | `شكل العداد:` | — | `a`/`b`/`c`; the gated templates ignore it today |
   | `الأغنية:` | `song`, `songName` | `<name> — https://litter.catbox.moe/xxx.mp3` |
   | `صورة 1..N:` | `photos[]` | one litterbox URL each |
   | `عدد الصور:` | — | |
   | `للرد:` | `replyTo` | the buyer's phone or email. It no longer routes anything: it is copied into the page's `META` and printed in the reply email so the owner knows who to forward the answer to |
   | `لينك الصفحة:` | — | the URL the page will live at |

3. **Write the order JSON** to `/workspace/orders/<code>.json`:

   ```json
   {"code":"ctvnr4","design":"فانوس","from":"أحمد","name":"منة",
    "message":"سنة حلوة يا منة، وعقبال مية سنة.",
    "ask":"إيه أكتر حاجة ضحكتك السنة دي؟","replyTo":"01005556677",
    "startDate":"2024-02-11","pageCode":"7391",
    "song":"https://litter.catbox.moe/s1bjrv.mp3","songName":"song (3).mp3",
    "photos":["https://litter.catbox.moe/wo5zi4.png"]}
   ```

   Keep `song` and `photos` as the **http URLs**, not local paths. `publish_page.py` downloads
   them itself; that download is the whole point (see §2).

4. **Publish:**

   ```bash
   cd /workspace/site
   python3 tools/publish_page.py /workspace/orders/<code>.json   # writes p/<code>/index.html + assets/
   MSG="Publish <code> (<design>, gate <code>)" python3 tools/push_site.py
   ```

   Both scripts live in the repo at `site/tools/`. They used to sit in `/workspace`, outside the
   repo, and a sandbox rebuild deleted them — keep them in the repo. `/workspace/publish_page.py`
   and `/workspace/push_site.py` are symlinks to them, so the old `cd /workspace` commands still
   work.

   `push_site.py` takes the commit message from `$MSG`:
   `MSG="Publish <code>" python3 push_site.py`. It globs `site/p/*/index.html` and
   `site/p/*/assets/*` automatically, so a new order folder needs no edit. It stages with
   `git add -A`, so a new top-level file (this document included) is pushed too.

   The push needs a GitHub token. It is in the vault as `GitHub token - sturdy and Sara`
   (key `password`); materialise it with `tools vault write-file --name "GitHub token - sturdy
   and Sara" --key password --return-channel app_chat`, which writes it to
   `/home/sandbox/.vault/github-token-sturdy-and-sara-b226b0/password` **in the workspace box**
   (that is where `push_site.py` reads it). Delete the file after the push.

5. **Wait for the Pages build**, 45–90 seconds. Before screenshotting anything, confirm the
   live HTML actually contains the new page's marker:

   ```bash
   curl -s https://eng0cr7.github.io/sturdy/p/<code>/ | grep -o "var CODE[^;]*;"
   ```

   An early screenshot of a stale build has already fooled us once.

6. **The gate.** The page code from the order email is the only thing that opens the page.
   `publish_page.py` sets it by rewriting `var CODE = '…'` in the design template. No gate
   code, no page — if `pageCode` is missing from the order JSON the script silently falls back
   to `4729`, which is wrong for a real order. Always carry the customer's own four digits.

---

## 2. The trap: upload links die in 72 hours

The customer's song and photos are uploaded from the browser to **litterbox**
(`litter.catbox.moe`), which keeps files for **72 hours** and then deletes them. A page that
points at those URLs is a page with a broken song and broken photos three days later, and the
customer will not tell you — they will just see a dead page.

So the publish step must pull the bytes into the page's own folder before they expire.
`publish_page.py` does exactly that: for every `song`/`photos` URL it downloads the file into
`site/p/<code>/assets/` (`song.mp3`, `photo-1.png`, `photo-2.png`, …) and rewrites the `src`
in the built HTML to the relative `assets/…` path. It also rewrites the song filename shown
under the player to the name from the order.

What that means in practice:

- **Publish the same day the email lands.** If a page sits unpublished for three days the
  links are already dead and the assets are unrecoverable — you would have to ask the customer
  to send the song and photos again.
- **Never hand-edit a published page to point at a `litter.catbox.moe` URL.** That undoes the
  one guarantee this pipeline exists for.
- The downloaded files are what get committed and pushed, so once published the page is
  self-contained forever.

Check it after publishing, every time:

```bash
cd /workspace
curl -s -o /tmp/s.mp3 <the litterbox song url>
cmp /tmp/s.mp3 site/p/<code>/assets/song.mp3 && echo SONG_IDENTICAL
curl -s -o /tmp/p.png <the litterbox photo url>
cmp /tmp/p.png site/p/<code>/assets/photo-1.png && echo PHOTO_IDENTICAL
```

---

## 3. Verifying a published page really works

Do all of this at a **390 px viewport** — that is the phone the customers use, and the one the
layouts were tuned for. A desktop check proves nothing.

1. Open `https://eng0cr7.github.io/sturdy/p/<code>/`.
2. The gate must be there and must look like the design's own material (the lantern says
   «الفانوس مطفي», the cassette says its own line). Wrong code shakes gently and reveals
   nothing.
3. Type the customer's four-digit page code. The page must open.
4. Check the content: «إلى <name>», the message, the day counter, the photo in the design's
   photo slot, the question card, and the reply button. `grep -o 'var META=[^;]*;'` must show the
   order's design, «إلى» name, buyer name and buyer number, and the page must contain no `wa.me`
   or `mailto:` at all.
5. Check the sources are local, not temporary:

   ```bash
   curl -s https://eng0cr7.github.io/sturdy/p/<code>/ | grep -o 'src="[^"]*"'
   ```

   You want `assets/song.mp3` and `assets/photo-1.png`. Any `litter.catbox.moe` in that output
   is a bug — the download step did not run.
6. Check the bytes actually served: fetch the asset URLs, confirm HTTP 200 and the same size
   as the uploaded file, `cmp` against the local copy.
7. Check the song **plays**, not just that the file exists: press the design's music button and
   read `document.querySelector('audio').currentTime` a few seconds later. It must be advancing
   with `paused: false`. Calling `audio.play()` from a script is blocked by autoplay policy and
   proves nothing — click the button.

Worked example, the numbers from the 31 Dec run: song `48527` bytes, photo `5629` bytes, both
byte-identical on the live site, audio `readyState 4`, `currentTime 3.1` after pressing play.

---

## 4. The gallery and the six designs

`/gallery/` is the shop front: header «ست تصاميم، وصفحة واحدة», a grid of six cards, and the
in-page editor (`editor.js` + `editor.css`) that opens over it. Tapping a card opens the editor
with that design preselected; `/build/` redirects to the gallery.

| Arabic name (card, email) | Slug | Demo page | Arrangement |
|---|---|---|---|
| مظروف | `mazrouf` | `/d/mazrouf/` | envelope and letter — the reference design |
| درج | `darg` | `/d/darg/` | letter sheet plus three brass drawers (photos / counter + song / question) |
| كاسيت | `kasit` | `/d/kasit/` | LCD counter on the cassette body, photo in the tape window, liner-notes question card |
| ستارة | `setara` | `/d/setara/` | polaroids on a wire, marquee with lights, stage board counter, gramophone, torn ticket question |
| فانوس | `fanoos` | `/d/fanoos/` | brass cap, glass with the counter as the flame, photo in the glass, tag, knob play button |
| تذكرة | `tazkara` | `/d/tazkara/` | ADMIT ONE stub, DATE/place fields, photo window, tear-here question card |
| حكايتنا | `hikayatna` | `/d/hikayatna/` | envelope, counter, flip cards, dated timeline, gallery, open-when notes, letter overlay |
| رسالة من القلب | `risala` | `/d/risala/` | sealed envelope, letter that types itself out, poem box, love counter, copy, reply box |

**The two rich designs work differently.** They do not use the `<em>سارة</em>` text substitution: every
field lives in one `var ORDER = {...}` line at the top of their script (plus `var PHOTOS = [...]` in
`hikayatna`), and `build_order_page()` rewrites those two lines from the order. Their extra sections
(timeline, poem, closing, voice notes) are optional keys in the order JSON:
`timeline` (list of `date|title|text`), `poem`, `poemSub`, `closing`, `voices` (list of audio URLs, pulled
into `assets/voice-N.*`). Without them the page ships with one real timeline entry — the start date — and
no poem, rather than inventing dates. `رسالة من القلب` has no photo section at all, so it ignores
`photos`.

**The `/d/<slug>/` pages are the templates.** `publish_page.py` copies `site/d/<slug>/index.html`
and substitutes into it, so:

- Do not rebuild, restyle or "clean up" a `/d/` page while chasing a publishing bug — every
  published page inherits it.
- The substitution is **string matching on the template's placeholder text**: the name
  `<em>سارة</em>` (or `<em id="toName">`), the default message «كل سنة وانتوا مع بعض، وكل يوم
  بيزيد حبي ليك.», the default question «إيه أحلى حاجة حصلت ليك السنة دي؟», the `var META={…}` line (design, «إلى» name, buyer name, buyer number), the date `2023-05-14`, and `var CODE = '…'`. Change any of those
  strings in a design and that field silently stops being filled in. If you must change one,
  change the regex in `build_gated()` in the same commit.
- Each design also has its own photo slot markup (`.photos`, `.wire` polaroids, `.tapewin`
  cassette window, `.glassimg` lantern glass). The script rewrites all of them; a **new**
  design needs its photo slot added to that list or the customer's photo will not appear.

The **root page is not ours** — it is Roma's real page and the site root stays untouched.
Nothing in this pipeline pushes `index.html` at the repo root. Do not "fix" it.

---

## 5. Traps that already cost us time

- **The editor submits were dead for a while.** `sendOrder()` in `editor.js` read `pk.styles`
  before `var pk` was assigned, and later `var btn = this` under `'use strict'` threw because the
  click handler calls it from inside a wrapper. Both threw *before* the network call, so the
  sheet sat on «بنبعت الطلب…» forever and no order ever reached the inbox. Fixed in
  `df9930e83c` and `4ceb9207be`. If an order "submits" but no email arrives, open the console
  and look at `sendOrder` — the failure is in the client, not in FlowForm.
- **`editor.js` is cached.** After any edit, bump the query string in `gallery/index.html`
  (`editor.js?v=N` → `N+1`) or the phone keeps running the old file. It is at `v=10` today.
- **Duplicate element ids.** The payment sheet's code span was once also `id="mhCode"`, the same
  id as the page-code field, so the sheet showed the wrong value. The sheet's is `#mhPayCode`.
  Check ids before adding anything to the editor template.
- **Arabic name rendering.** Reem Kufi draws Arabic name lines with doubled-looking strokes
  («إلى سارة» looked printed twice). The name line in كاسيت، ستارة، تذكرة is Tajawal bold for
  that reason. It was never a duplicated node or a text-shadow — it is the glyphs.
- **The upload inputs are hidden.** To test an order by script you must make `#mhSongPick` and
  `#mhPhotoPick` visible first, then drive the file inputs; the page takes the file and clears
  the input, which is normal.
- **The editor keeps everything in memory.** A reload loses the whole order draft; the uploads
  that already went to litterbox are orphaned. Fill the form in one pass.
- **Where a reply goes.** Since 31 Dec 2026 «ابعت الرد» emails the answer to
  `abokamalmostafa555@gmail.com` (see §8). It is not WhatsApp, not `mailto:`, and not the
  buyer's number. The transfer number `01159691190` on the payment sheet is separate and
  deliberate; the buyer's own number never appears on the page, only inside the reply payload.
- **Prices.** One offer only: ١٥٠ جنيه. No tiers, no أساسي/مميز wording anywhere.
- **Pages build lag.** 45–90 s; a 60 s sleep has been too short, see §1 step 5.
- **The publish scripts were not in the repo.** `publish_page.py` and `push_site.py` lived in
  `/workspace` and were gone on the next sandbox rebuild. They now live in `site/tools/`.
  `publish_page.py` refuses to write a page when a template placeholder stops matching (name,
  message, question, `var CODE`, `START`) or when the built HTML still points at
  `litter.catbox.moe`, so a silent fallback to the default gate code 4729 cannot ship.

---

## 6. Quick reference

```bash
# order in, page out
cd /workspace/site
python3 tools/publish_page.py /workspace/orders/<code>.json
MSG="Publish <code>" python3 tools/push_site.py
sleep 50
curl -s https://eng0cr7.github.io/sturdy/p/<code>/ | grep -o "var CODE[^;]*;"
```

- No page may contain `wa.me` or `mailto:` — replies go by email, §8. `grep -rl 'wa\.me\|mailto:'
  d/ p/` must print nothing.
- Published pages so far: `p/r26fmd`, `p/fef3cx`, `p/gated1` (test, code 8142), `p/ctvnr4`
  (code 7391, the full end-to-end proof).
- Order JSONs live in `/workspace/orders/`.
- The old `/demo-*` pages are earlier work, still pushed by `push_site.py`; leave them alone
  until someone decides to remove them.

---

## 7. Known gaps, so you do not chase them as bugs

- **Nothing publishes itself.** The order email arriving does not build or push anything; a
  person or an agent still has to run the two commands in §1 step 4. Automating this — a watcher
  on `forms@flowform.to` that publishes on arrival — is the obvious next step and was offered
  but not built.
- **The occasion is not on the gated page.** `build_gated()` never substitutes an occasion
  element; the templates have none. It is in the order email only.
- **`شكل العداد` (counter style a/b/c) is ignored** by the gated build.
- **Confirming the transfer is manual, by design.** The page exists as soon as it is published;
  nothing checks that the money arrived. The order code in the transfer note is what the owner
  matches in his wallet.

---

## 8. The reply box: how a recipient's answer reaches Mustafa

Every gated page has a question card with a textarea and «ابعت الرد». What that button does:

1. It POSTs `application/x-www-form-urlencoded` to
   `https://flowform.to/` + `['abokamalmostafa','555','@gmail','.com'].join('')` — the same
   FlowForm endpoint the order form uses, written in the same obfuscated way so the address is
   not sitting in the HTML for scrapers. `redirect:'manual'`, exactly like `editor.js`, because
   the endpoint answers with a redirect and the page only needs to know the request left.
2. FlowForm emails the submission to `abokamalmostafa555@gmail.com` from `forms@flowform.to`.
   The subject is `رد على صفحة <CODE> — <design>`, so replies sort apart from orders in the inbox.
3. The fields it sends, all of which the builder injects through `var META={...}`:

   | Field | Value |
   |---|---|
   | `_subject` | `رد على صفحة <CODE> — <design>` |
   | `نوع الرسالة: ` | `رد على صفحة` |
   | `كود الصفحة: ` | the page's gate code — the order key |
   | `التصميم: ` | the Arabic design name |
   | `اسم صاحب الصفحة: ` | the «إلى …» name |
   | `اسم الزبون: ` | the buyer's own name (`from` in the order) |
   | `رقم الزبون: ` | the buyer's number (`replyTo` in the order) |
   | `الرد: ` | what the recipient typed |
   | `لينك الصفحة: ` | the page URL |
   | `الوقت: ` | `toLocaleString('ar-EG')` |
   | `_gotcha` | empty honeypot, same as the order form |

   No CORS preflight: `application/x-www-form-urlencoded` is a simple request type.
4. The button shows «بنبعت…» then «اتبعت ✓», clears the textarea and replaces the line under it
   with «وصل الرد ✓». On failure it restores the button and says «مش عارفين نبعت دلوقتي — جرّب تاني».

**Testing it for real** (there is no other honest test): open a published page at 390 px, enter
the gate code, type something in the box, tap «ابعت الرد», then read the mail in
`abokamalmostafa555@gmail.com` and confirm the subject carries the code and the body carries the
design, both names, the buyer's number and the text. Do this after any change to the handler.
The line under the box reads «الرد بيوصل لصاحب الصفحة» — neutral, and true: it reaches the page
owner (through Mustafa), without exposing the forwarding to the recipient.

---

## 9. Prices

Two levels, both shown as a discount on the gallery cards, and the discounted number is the one that
travels into the order, the reply email and the built page:

| designs | list (struck through) | the customer pays |
|---|---|---|
| the six flat ones | ١٥٠ | **١٠٠** |
| حكايتنا، رسالة من القلب | ٢٠٠ | **١٥٠** |

- `tools/publish_page.py` holds the map in `PRICES` / `DEFAULT_PRICES` and writes the paying price into
  the page: `META.price` for the six, `ORDER.price` for the two rich ones. The reply email prints it as
  `المبلغ:`.
- `editor.js` holds the same numbers in `PRICE` and `amount()` is computed from the chosen design, so the
  order email's `المبلغ:` is right for that design.
- `gallery/index.html` carries them on the cards (`.pr` row: struck list price, paying price, discount
  badge). The entry line only says «من ١٠٠ جنيه» — do not turn it back into a price table.
- Changing a price means changing all three places in the same commit.

---

## 10. The launch offer (first 5 orders free)

`offer.json` at the repo root is the whole mechanism — one file, no server:

```json
{"label":"أول 5 طلبات — أي تصميم مجاني","sub":"أي تصميم من التسعة، البريميوم كمان","total":5,"used":0,"active":true}
```

- `gallery/index.html` fetches it and shows the banner with «فاضل N طلبات مجانية» — the count in Latin digits on purpose (the Arabic ٥ reads as 0). When `used >= total`, or
  `active` is false, the banner does not render at all.
- `editor.js` fetches the same file. While the offer is live the payment block is hidden, the amount
  reads «مجاني — العرض ساري», the button reads «ابعت الطلب — مجاني», and the order email carries
  `المبلغ: مجاني — ٠ جنيه` plus `العرض: <label> (N من 5)`.
- **The counter is moved by the pipeline, not by the browser** (a static site cannot count
  submissions). When a free order email arrives: handle it, then edit `used` in `offer.json` and push.
  The banner and the editor pick it up on the next load.
- **Closing the offer:** set `used` to `total` (or `active:false`) and push. Nothing else.
- **The honest limit:** the count is by arrival order in the inbox, and a push is what publishes it.
  If a sixth free order arrives before that push, it is not free — say so to the customer, do not
  quietly honour it.
- Free orders go through the identical path: same form, same email, same four-digit code, same
  builder. The only thing skipped is waiting for the transfer confirmation before publishing.
