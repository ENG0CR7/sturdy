# Demo library

Every demo page is generated from one shared template. Adding a design is a
new JSON file and one command.

```
sturdy/
  library/
    template/page.tmpl    the page source: layout, typing animation, password
                          gate, reply + email wiring, end states. Placeholder:
                          `const DEFAULT_CONFIG = __VARIANT_CONFIG__;`
                          Kept as .tmpl on purpose: it is not a page, so the
                          public repo never serves a readable letter.
    base.json             shared defaults: the 7 theme colour sets
                          (romantic, modern, night, y2k, editorial, scrapbook,
                          moon), final-screen copy, typingSpeed
    variants/<name>.json  one design: slug, theme, password, letter, question,
                          final copy, name slot
    build.py              template + base.json + variant -> <slug>/index.html
  music/<track>.mp3       the clip for each design (kept locally; the repo
                          only carries the root page's song while the demos
                          are unpublished)
  demo/index.html         romantic
  demo-night/index.html   night
  demo-modern/index.html  modern
  demo-y2k/index.html     y2k
```

## Add a design

1. `cp library/variants/night.json library/variants/<new>.json`
2. Edit it:
   - `slug` - the folder, so the URL: `https://eng0cr7.github.io/sturdy/<slug>/`
   - `theme` - any key in `library/base.json` -> `themeSettings`
   - `password` - what the visitor types to open the letter
   - `letter` - the letter itself. `{name}` is replaced by the `name` slot.
     Line breaks are `\n\n`. First line is normally `{name}،`.
   - `question` - the one line the page asks after the letter
   - `final` - copy of the last screen
3. `python3 library/build.py` (or `python3 library/build.py <new>`)
4. Commit and push. The page is live at `/<slug>/`.

Adding a whole new theme (a look that does not exist yet) means adding CSS for
`body[data-theme="<key>"]` in the template plus its colours in `base.json`.
That is the only case that touches the template.

## Recording a reel

`/workspace/reel/drive.js` takes a page slug, display URL, password and two
reply lines and renders the vertical reel with the URL typing, password gate,
letter typing, reply box and the ENG. MOHAREB end card.

## Order pages

The same design files build the public order pages:

```
library/order.tmpl        the order page: brand, pitch, one WhatsApp button.
                          No letter, no price, no name.
library/build_orders.py   variants + base.json + order.tmpl -> <slug>/index.html
```

`python3 library/build_orders.py` rewrites all sixteen `demo*/index.html` as
order pages, each keeping its design's palette, font, radius, spacing and
entrance motion. `library/build.py` is the letter version, used only when a
real order comes in and the page is rebuilt for one person.
