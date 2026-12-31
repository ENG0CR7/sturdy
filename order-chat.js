/* ENG. MOHAREB — order chat. Shared by the gallery and the sixteen design pages.
   Orders are emailed to the studio address; the page URL and design name ride along. */
(function () {
  'use strict';

  var ENDPOINT = 'https://flowform.to/' + ['abokamalmostafa', '555', '@gmail', '.com'].join('');
  var MAILTO   = ['abokamalmostafa', '555', '@gmail', '.com'].join('');
  var PAY_NUMBER = '01159691190';
  var PAY_WA = '201159691190';
  /* Transfer-screenshot upload. Set endpoint to a free anonymous host that expires files on its
     own (uguu.se style, no account). While it is empty the chat skips the upload step and the
     order email carries no screenshot line. */
  /* Asset upload (transfer screenshot, song, photos). Needs a host that allows browser uploads
     from this page (CORS) and expires files on its own. Empty endpoint = uploads off: the chat
     then asks for a song link and the customer writes the order code in the transfer note. */
  var UPLOAD = {
    /* song + photos: catbox (permanent) first, litterbox (72h) only if catbox is unreachable */
    asset: [
      { endpoint: 'https://catbox.moe/user/api.php', field: 'fileToUpload',
        extra: { reqtype: 'fileupload', userhash: '' }, permanent: true },
      { endpoint: 'https://litterbox.catbox.moe/resources/internals/api.php', field: 'fileToUpload',
        extra: { reqtype: 'fileupload', time: '72h' }, permanent: false }
    ],
    /* transfer screenshot: temporary on purpose */
    shot: [
      { endpoint: 'https://litterbox.catbox.moe/resources/internals/api.php', field: 'fileToUpload',
        extra: { reqtype: 'fileupload', time: '24h' }, permanent: false }
    ],
    maxMB: 40
  };

  var DESIGNS = ['وردي دافي','نص الليل','تحت القمر','قبل ما تنامي','أمنية ونجمة','ليلة مطر','صباح الخير','أول مرة','مودرن هادي','ورق مجلة','غلاف مجلة','خطة مرتبة','تذكرتين','دفتر صغير','١٦٠ حرف','أيام الكاسيت'];
  var PALETTE = {
    'وردي دافي':      { bg:'#fff1f4', accent:'#b85d78', primary:'#e7a7b8', font:"'Amiri', Georgia, serif", dark:false },
    'نص الليل':       { bg:'#0b1224', accent:'#e9c978', primary:'#7185d8', font:"'Amiri', Georgia, serif", dark:true },
    'تحت القمر':      { bg:'#080f24', accent:'#d8c8ff', primary:'#79a7d8', font:"'Amiri', Georgia, serif", dark:true },
    'قبل ما تنامي':   { bg:'#0a0f1e', accent:'#b8c6ff', primary:'#4a5c9e', font:"'Tajawal', 'Segoe UI', sans-serif", dark:true },
    'أمنية ونجمة':    { bg:'#0a0a1f', accent:'#cbb8ff', primary:'#6a7bd8', font:"'Cairo', 'Segoe UI', sans-serif", dark:true },
    'ليلة مطر':       { bg:'#071a1c', accent:'#d9b06a', primary:'#3f7d7a', font:"'Amiri', Georgia, serif", dark:true },
    'صباح الخير':     { bg:'#fff8ef', accent:'#d98c4a', primary:'#f0c48a', font:"'Tajawal', 'Segoe UI', sans-serif", dark:false },
    'أول مرة':        { bg:'#fff5f0', accent:'#a8324a', primary:'#e0a2a8', font:"'Cairo', 'Segoe UI', sans-serif", dark:false },
    'مودرن هادي':     { bg:'#f4f3ef', accent:'#9b765e', primary:'#b9a18d', font:"'Tajawal', 'Segoe UI', sans-serif", dark:false },
    'ورق مجلة':       { bg:'#fffaf2', accent:'#ef654f', primary:'#252525', font:"'Amiri', Georgia, serif", dark:false },
    'غلاف مجلة':      { bg:'#ffffff', accent:'#111111', primary:'#777777', font:"'Tajawal', 'Segoe UI', sans-serif", dark:false },
    'خطة مرتبة':      { bg:'#f2efe6', accent:'#6b7d4f', primary:'#9aa87c', font:"'Amiri', Georgia, serif", dark:false },
    'تذكرتين':        { bg:'#f3efe2', accent:'#b06a3b', primary:'#d9a86c', font:"'Amiri', Georgia, serif", dark:false },
    'دفتر صغير':      { bg:'#f8edf2', accent:'#9879b5', primary:'#d99ab2', font:"'Cairo', 'Segoe UI', sans-serif", dark:false },
    '١٦٠ حرف':        { bg:'#101820', accent:'#7bf1a8', primary:'#3fa9f5', font:"'Cairo', 'Segoe UI', sans-serif", dark:true },
    'أيام الكاسيت':   { bg:'#17152b', accent:'#65f5dc', primary:'#c78bff', font:"'Tajawal', 'Segoe UI', sans-serif", dark:true }
  };
  function palOf(name) {
    return PALETTE[name] || { bg:'#0b1224', accent:'#e9c978', primary:'#7185d8', font:"'Amiri', Georgia, serif", dark:true };
  }

  var OCCASIONS = ['عيد ميلاد','ذكرى','عيد حب','خطوبة أو جواز','من غير مناسبة'];
  var PACKAGES = [
    { name: 'أساسي — ١٥٠ جنيه', reply: false, desc: [
      'صفحة باسم اللي بتحبه، فيها الرسالة والأغنية.',
      'من غير أي تعديل، ومن غير خاصية الرد.'
    ] },
    { name: 'مميز — ٢٠٠ جنيه', reply: true, desc: [
      'كل حاجة في الأساسي، وكمان تعديل مجاني لمدة ٣ أيام، وخاصية الرد: اللي بيستلم الصفحة يرد عليك، والرد يوصلنا واحنا نبعتهولك.'
    ] },
    { name: 'بريميوم — ٣٠٠ جنيه', reply: true, desc: [
      'كل حاجة في المميز، وكمان تسليم في ساعة، ولينك باسمه.'
    ] }
  ];

  function pkgNames() {
    return PACKAGES.map(function (p) { return p.name; });
  }

  function pkgOf(name) {
    for (var i = 0; i < PACKAGES.length; i++) if (PACKAGES[i].name === name) return PACKAGES[i];
    return null;
  }

  function packageText() {
    var p = pkgOf(answers.package);
    return p ? p.name + ' — ' + p.desc.join(' ') : answers.package;
  }

  var PAGE_URL = location.origin + location.pathname;

  var overlay, sheet, logBox, chipsBox, form, field, sendBtn, closeBtn, dots;
  var answers = { design: '', from: '', name: '', message: '', occasion: '', package: '', replyTo: '', code: '', receipt: '', startDate: '', song: null, photos: [] };
  var pending = null;      // {resolve, kind, opts}
  var busy = false, finished = false, built = false;

  /* ---------- small helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function scrollDown() { if (logBox) logBox.scrollTop = logBox.scrollHeight; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function bot(text) {
    var t = el('div', 'oc-msg oc-bot oc-typing');
    t.appendChild(el('i')); t.appendChild(el('i')); t.appendChild(el('i'));
    logBox.appendChild(t); scrollDown();
    return wait(420).then(function () {
      t.parentNode && t.parentNode.removeChild(t);
      var m = el('div', 'oc-msg oc-bot', text);
      logBox.appendChild(m); scrollDown();
      return wait(60);
    });
  }
  function me(text) { logBox.appendChild(el('div', 'oc-msg oc-me', text)); scrollDown(); }

  function setStep(n) {
    if (!dots) return;
    for (var i = 0; i < dots.children.length; i++) dots.children[i].className = i < n ? 'on' : '';
  }

  /* ---------- waiting for an answer ---------- */
  function askText(opts) {
    return new Promise(function (resolve) {
      pending = { kind: 'text', opts: opts || {}, resolve: resolve };
      field.value = '';
      field.placeholder = (opts && opts.placeholder) || 'اكتب هنا…';
      field.rows = 1;
      field.style.height = '';
      field.disabled = false;
      sendBtn.disabled = false;
      setTimeout(function () { try { field.focus(); } catch (e) {} }, 60);
    });
  }

  function askChoice(items, opts) {
    return new Promise(function (resolve) {
      pending = { kind: 'choice', opts: opts || {}, resolve: resolve };
      chipsBox.innerHTML = '';
      items.forEach(function (item) {
        var c = el('button', 'oc-chip', item);
        c.type = 'button';
        c.addEventListener('click', function () { answer(item); });
        chipsBox.appendChild(c);
      });
      field.disabled = true; sendBtn.disabled = true;
      field.placeholder = 'اختار من فوق ☝️';
      scrollDown();
    });
  }

  function clearChips() { chipsBox.innerHTML = ''; }

  function answer(value) {
    if (!pending) return;
    var p = pending; pending = null;
    clearChips();
    field.disabled = false; sendBtn.disabled = false;
    me(value);
    p.resolve(value);
  }

  function reject(text) {
    return bot(text).then(function () {
      if (pending) { field.focus(); }
    });
  }

  /* ---------- validation ---------- */
  function validPhone(v) { var d = (v || '').replace(/[^\d+]/g, ''); return d.replace(/\D/g, '').length >= 10; }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v || '').trim()); }

  /* ---------- the conversation ---------- */
  async function runFlow() {
    finished = false;

    if (answers.design) {
      await bot('أهلاً 👋 التصميم اللي اخترته: ' + answers.design + ' ✨');
    } else {
      await bot('أهلاً 👋 أنا من فريق ENG. MOHAREB. هسألك كام سؤال صغير وأبعت طلبك على طول.');
      await bot('اختار التصميم اللي عجبك 👇');
      answers.design = await askChoice(DESIGNS);
    }
    setStep(1);

    await bot('اختار الباقة الأول 👇 كل باقة واللي فيها:');
    showPackages();
    do {
      answers.package = await askChoice(pkgNames());
    } while (!pkgOf(answers.package));
    setStep(2);

    if (pkgOf(answers.package).reply) {
      await bot('عشان الرد يوصلك، اكتب رقمك أو إيميلك');
      do {
        answers.replyTo = (await askText({ placeholder: '01xxxxxxxxx أو name@example.com' })).trim();
        if (!validPhone(answers.replyTo) && !validEmail(answers.replyTo)) await reject('اكتب رقم أو إيميل صحيح من فضلك');
      } while (!validPhone(answers.replyTo) && !validEmail(answers.replyTo));
    } else {
      answers.replyTo = '';
    }

    await bot('اسمك إنت إيه؟ بيتكتب إن الصفحة منك.');
    do {
      answers.from = (await askText({ placeholder: 'مثلاً: محمد' })).trim();
      if (answers.from.length < 2) await reject('اكتب اسمك من فضلك');
    } while (answers.from.length < 2);

    await bot('الصفحة لمين؟ اكتب اسم اللي بتحبه 💛');
    do {
      answers.name = (await askText({ placeholder: 'مثلاً: سارة' })).trim();
      if (answers.name.length < 2) await reject('اكتب الاسم من فضلك');
    } while (answers.name.length < 2);
    setStep(3);

    await bot('اكتب الرسالة اللي عايزها على الصفحة. خد وقتك، دي أهم خطوة.');
    do {
      answers.message = (await askText({ placeholder: 'اكتب رسالتك هنا…', multiline: true })).trim();
      if (answers.message.length < 10) await reject('اكتب الرسالة كاملة (١٠ حروف على الأقل)');
    } while (answers.message.length < 10);
    setStep(4);

    await bot('المناسبة إيه؟');
    answers.occasion = await askChoice(OCCASIONS.concat(['حاجة تانية']));
    if (answers.occasion === 'حاجة تانية') {
      await bot('اكتب المناسبة');
      answers.occasion = (await askText({ placeholder: 'مثلاً: عيد جوازنا' })).trim() || 'مناسبة خاصة';
    }
    setStep(5);

    await bot('أغنية الصفحة 🎵 ارفع ملف mp3 أو m4a، أو الصق لينك يوتيوب أو سبوتيفاي في الرسالة تحت.');
    answers.song = await askSong();
    while (answers.song && answers.song.kind === 'link' && !/^https?:\/\/\S+$/i.test(answers.song.url || '')) {
      await bot('اللينك مش شكله صح. الصق اللينك كامل يبدأ بـ https://');
      answers.song = await askSong();
    }

    if (hasUploads()) {
      await bot('صور مع بعض؟ تقدر تضيف لحد ٦ صور للصفحة (اختياري).');
      answers.photos = await askPhotos();
    } else {
      answers.photos = [];
    }

    await bot('تاريخ حبكم بدأ إمتى؟ الصفحة هتعرض عدّاد بيفضل يزيد كل يوم من التاريخ ده.');
    answers.startDate = await askDate();

    await bot('جاهزة 👀 شوف المعاينة الأول، وبعدين نبعت الطلب.');
    await showPreview();

    await bot('تمام، دي خلاصة طلبك 👇');
    var action = await showSummary();
    if (action === 'edit') return runFlow();
    if (!pkgOf(answers.package)) {
      await bot('لحظة، ناقص أعرف الباقة 👇');
      do {
        answers.package = await askChoice(pkgNames());
      } while (!pkgOf(answers.package));
      await bot('تمام، دي خلاصة طلبك 👇');
      var again2 = await showSummary();
      if (again2 === 'edit') return runFlow();
    }
  }

  function showSummary() {
    return new Promise(function (resolve) {
      var card = el('div', 'oc-summary');
      [['التصميم', answers.design], ['اسمك', answers.from], ['اسم صاحب الصفحة', answers.name],
       ['الرسالة', answers.message], ['المناسبة', answers.occasion],
       ['بداية الحب', arDate(answers.startDate) + ' — ' + counterParts(answers.startDate).days + ' يوم'],
       ['الأغنية', songLine()],
       ['الصور', answers.photos && answers.photos.length ? answers.photos.length + ' صور' : 'من غير صور'],
       ['الباقة', answers.package]]
        .concat(answers.replyTo ? [['للرد', answers.replyTo]] : [])
        .forEach(function (row) {
          var r = el('div', 'oc-row');
          r.appendChild(el('span', '', row[0]));
          r.appendChild(el('b', '', row[1]));
          card.appendChild(r);
        });

      var actions = el('div', 'oc-actions');
      var go = el('button', 'oc-go', 'ابعت الطلب');
      go.type = 'button';
      var look = el('button', 'oc-again', 'شوف المعاينة');
      look.type = 'button';
      var again = el('button', 'oc-again', 'تعديل');
      again.type = 'button';
      actions.appendChild(go); actions.appendChild(look); actions.appendChild(again);
      card.appendChild(actions);
      logBox.appendChild(card); scrollDown();

      field.value = ''; field.style.height = '';
      field.disabled = true; sendBtn.disabled = true; field.placeholder = 'اضغط «ابعت الطلب»';

      go.addEventListener('click', function () {
        go.disabled = true; again.disabled = true;
        card.removeChild(actions);
        me('ابعت الطلب');
        resolve('send');
      });
      look.addEventListener('click', function () { showPreview(); });
      again.addEventListener('click', function () {
        card.removeChild(actions);
        answers.from = ''; answers.name = ''; answers.message = ''; answers.occasion = ''; answers.package = ''; answers.replyTo = ''; answers.code = ''; answers.receipt = ''; answers.startDate = ''; answers.song = null; answers.photos = [];
        logBox.removeChild(card);
        resolve('edit');
      });
    });
  }

  function orderText() {
    return [
      'طلب صفحة جديدة — ENG. MOHAREB',
      'كود الطلب: ' + answers.code,
      'المبلغ: ' + payAmount(),
      'التصميم: ' + answers.design,
      'اسمك: ' + answers.from,
      'اسم صاحب الصفحة: ' + answers.name,
      'الرسالة: ' + answers.message,
      'المناسبة: ' + answers.occasion,
      'تاريخ البداية: ' + answers.startDate + ' (' + counterParts(answers.startDate).days + ' يوم)',
      'الأغنية: ' + songLine(),
      (answers.photos && answers.photos.length ? 'الصور (' + answers.photos.length + '): ' + answers.photos.map(photoLine).join(' | ') : null),
      'الباقة: ' + answers.package,
      (answers.replyTo ? 'للرد: ' + answers.replyTo : null),
      (answers.receipt ? 'صورة التحويل: ' + answers.receipt : null),
      'لينك الصفحة: ' + pageLink(),
      'صفحة الطلب: ' + PAGE_URL
    ].filter(Boolean).join('\n');
  }

  function waText() {
    return [
      'صورة تحويل — طلب صفحة ENG. MOHAREB',
      'التصميم: ' + answers.design,
      'الاسم: ' + answers.name,
      'الباقة: ' + answers.package,
      'المبلغ: ' + payAmount()
    ].join('\n');
  }

  function makeCode() {
    var abc = 'abcdefghjkmnpqrstuvwxyz23456789';
    var buf = new Uint8Array(6);
    try { (window.crypto || window.msCrypto).getRandomValues(buf); }
    catch (e) { for (var k = 0; k < 6; k++) buf[k] = Math.floor(Math.random() * 256); }
    var out = '';
    for (var i = 0; i < 6; i++) out += abc[buf[i] % abc.length];
    return out;
  }

  function pageLink() {
    return 'https://eng0cr7.github.io/sturdy/p/' + (answers.code || '');
  }

  function showPageLink() {
    var box = el('div', 'oc-pay');
    var row = el('div', 'oc-pay-num');
    var a = el('a', 'oc-page-link', pageLink());
    a.href = pageLink(); a.target = '_blank'; a.rel = 'noopener';
    row.appendChild(a);
    var cp = el('button', 'oc-copy', 'انسخ اللينك');
    cp.type = 'button';
    cp.addEventListener('click', function () { copyText(pageLink(), cp); });
    row.appendChild(cp);
    box.appendChild(row);
    box.appendChild(el('div', 'oc-pay-note', 'اللينك ده بيشتغل بعد ما نتأكد من التحويل.'));
    logBox.appendChild(box); scrollDown();
  }

  function payAmount() {
    var parts = (answers.package || '').split('—');
    return (parts[1] || '').trim();
  }

  function showPackages() {
    var box = el('div', 'oc-packs');
    PACKAGES.forEach(function (p) {
      var b = el('div', 'oc-pack');
      b.appendChild(el('b', 'oc-pack-name', p.name));
      p.desc.forEach(function (line) { b.appendChild(el('span', 'oc-pack-line', line)); });
      box.appendChild(b);
    });
    logBox.appendChild(box); scrollDown();
  }

  function copyText(txt, btn) {
    function done() { btn.textContent = 'اتنسخ ✓'; }
    function legacy() {
      var t = document.createElement('textarea');
      t.value = txt; t.setAttribute('readonly', '');
      t.style.position = 'fixed'; t.style.top = '0'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { legacy(); done(); });
    } else { legacy(); done(); }
  }

  function showPayment() {
    var box = el('div', 'oc-pay');
    var head = el('div', 'oc-pay-head');
    head.appendChild(el('b', '', 'الدفع — اتصالات كاش'));
    head.appendChild(el('span', 'oc-pay-amt', 'المبلغ: ' + payAmount()));
    box.appendChild(head);

    var num = el('div', 'oc-pay-num');
    num.appendChild(el('span', '', PAY_NUMBER));
    var cp = el('button', 'oc-copy', 'انسخ الرقم');
    cp.type = 'button';
    cp.addEventListener('click', function () { copyText(PAY_NUMBER, cp); });
    num.appendChild(cp);
    box.appendChild(num);

    var codeRow = el('div', 'oc-pay-num');
    codeRow.appendChild(el('span', '', answers.code || ''));
    var cc = el('button', 'oc-copy', 'انسخ الكود');
    cc.type = 'button';
    cc.addEventListener('click', function () { copyText(answers.code || '', cc); });
    codeRow.appendChild(cc);
    box.appendChild(codeRow);
    box.appendChild(el('div', 'oc-pay-imp', 'مهم: اكتب كود الطلب في خانة الملاحظات في التحويل'));
    logBox.appendChild(box); scrollDown();
  }

  function hasUploads() { return !!(UPLOAD.asset && UPLOAD.asset.length) || !!(UPLOAD.shot && UPLOAD.shot.length); }

  function postTo(target, file) {
    var body = new FormData();
    Object.keys(target.extra || {}).forEach(function (k) { body.append(k, target.extra[k]); });
    body.append(target.field, file, file.name || 'file');
    return fetch(target.endpoint, { method: 'POST', body: body })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) {
        t = (t || '').trim();
        if (/^https?:\/\/\S+$/.test(t)) return t;
        try {
          var j = JSON.parse(t);
          if (j && j.files && j.files[0] && j.files[0].url) return j.files[0].url;
          if (j && j.url) return j.url;
        } catch (e) {}
        return '';
      })
      .catch(function () { return ''; });
  }

  async function uploadFile(file, kind) {
    var targets = UPLOAD[kind || 'asset'] || UPLOAD.asset;
    for (var i = 0; i < targets.length; i++) {
      var url = await postTo(targets[i], file);
      if (url) return { url: url, permanent: !!targets[i].permanent };
    }
    return null;
  }

  async function askUpload() {
    if (!hasUploads()) return;
    await bot('ارفع صورة التحويل 👇');
    answers.receipt = await new Promise(function (resolve) {
      var wrap = el('div', 'oc-upload');
      var input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*'; input.className = 'oc-file';
      var go = el('button', 'oc-copy oc-pay-mail', 'ارفع الصورة');
      go.type = 'button';
      var skip = el('button', 'oc-copy', 'كمّل من غير الصورة');
      skip.type = 'button';
      var status = el('div', 'oc-pay-note', '');
      wrap.appendChild(input); wrap.appendChild(go); wrap.appendChild(skip); wrap.appendChild(status);
      logBox.appendChild(wrap); scrollDown();

      go.addEventListener('click', function () {
        if (!input.files || !input.files[0]) { status.textContent = 'اختار الصورة الأول'; return; }
        go.disabled = true; skip.disabled = true;
        status.textContent = 'بنرفع الصورة…';
        uploadFile(input.files[0], 'shot').then(function (res) {
          if (res && res.url) {
            status.textContent = 'وصلت الصورة ✓';
            wrap.parentNode && wrap.parentNode.removeChild(wrap);
            resolve(res.url);
          } else {
            status.textContent = 'الصورة مش رضيت تترفع. جرّب تاني، أو كمّل واكتب الكود في الملاحظات.';
            go.disabled = false; skip.disabled = false;
          }
        });
      });
      skip.addEventListener('click', function () {
        wrap.parentNode && wrap.parentNode.removeChild(wrap);
        resolve('');
      });
    });
    if (answers.receipt) await bot('وصلت صورة التحويل ✓');
    else await bot('صورة التحويل مش اترفعت. اكتب كود الطلب (' + answers.code + ') في خانة الملاحظات في التحويل عشان نعرف طلبك.');
  }

  /* ---------- builder widgets ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function arDate(iso) {
    try { return new Date(iso + 'T00:00:00').toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return iso; }
  }
  function counterParts(iso) {
    var start = new Date(iso + 'T00:00:00');
    var ms = Date.now() - start.getTime();
    if (!(ms > 0)) ms = 0;
    return { days: Math.floor(ms / 86400000), hours: Math.floor(ms % 86400000 / 3600000), mins: Math.floor(ms % 3600000 / 60000) };
  }
  function daysLine(iso) {
    var c = counterParts(iso);
    return c.days + ' يوم و' + c.hours + ' ساعة و' + c.mins + ' دقيقة';
  }

  function songLine() {
    if (!answers.song) return 'من غير أغنية';
    if (answers.song.kind === 'upload') {
      return (answers.song.name || 'ملف مرفوع') + ' — ' + answers.song.url + (answers.song.permanent ? '' : ' (لينك مؤقت ٧٢ ساعة)');
    }
    return answers.song.url;
  }
  function photoUrl(p) { return (p && p.url) || p || ''; }
  function photoLine(p) { var u = photoUrl(p); return u + (p && p.url && p.permanent === false ? ' (مؤقت ٧٢ ساعة)' : ''); }
  function anyTemporary() {
    if (answers.song && answers.song.kind === 'upload' && !answers.song.permanent) return true;
    return (answers.photos || []).some(function (p) { return p && p.url && p.permanent === false; });
  }

  function askSong() {
    return new Promise(function (resolve) {
      var done = false;
      var wrap = el('div', 'oc-upload');
      function finish(v) {
        if (done) return;
        done = true;
        if (pending && pending.kind === 'text') pending = null;
        wrap.parentNode && wrap.parentNode.removeChild(wrap);
        resolve(v);
      }
      if (hasUploads()) {
        var input = document.createElement('input');
        input.type = 'file';
        input.accept = 'audio/mpeg,audio/mp4,.mp3,.m4a,audio/*';
        input.className = 'oc-file';
        var go = el('button', 'oc-copy oc-pay-mail', 'ارفع الأغنية');
        go.type = 'button';
        var status = el('div', 'oc-pay-note', '');
        wrap.appendChild(input); wrap.appendChild(go); wrap.appendChild(status);
        go.addEventListener('click', function () {
          var f = input.files && input.files[0];
          if (!f) { status.textContent = 'اختار ملف الأغنية الأول'; return; }
          if (f.size > UPLOAD.maxMB * 1024 * 1024) { status.textContent = 'الملف أكبر من ' + UPLOAD.maxMB + ' ميجا. جرّب ملف أصغر أو لينك.'; return; }
          go.disabled = true;
          status.textContent = 'بنرفع الأغنية… استنى شوية';
          uploadFile(f, 'asset').then(function (res) {
            if (res && res.url) { status.textContent = 'وصلت الأغنية ✓'; finish({ kind: 'upload', url: res.url, name: f.name, permanent: res.permanent }); }
            else { status.textContent = 'الأغنية مش رضيت تترفع. جرّب ملف أصغر، أو الصق لينك يوتيوب/سبوتيفاي في الرسالة.'; go.disabled = false; }
          });
        });
      }
      logBox.appendChild(wrap); scrollDown();
      pending = { kind: 'text', opts: { placeholder: 'الصق لينك يوتيوب أو سبوتيفاي…' }, resolve: function (v) { finish({ kind: 'link', url: v }); } };
      field.value = ''; field.style.height = '';
      field.disabled = false; sendBtn.disabled = false;
      field.placeholder = 'الصق لينك يوتيوب أو سبوتيفاي…';
      setTimeout(function () { try { field.focus(); } catch (e) {} }, 60);
    });
  }

  function askPhotos() {
    return new Promise(function (resolve) {
      var urls = [];
      var wrap = el('div', 'oc-upload');
      var input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*'; input.multiple = true; input.className = 'oc-file';
      var go = el('button', 'oc-copy oc-pay-mail', 'ارفع الصور');
      go.type = 'button';
      var done = el('button', 'oc-copy', 'كمّل من غير صور');
      done.type = 'button';
      var status = el('div', 'oc-pay-note', '');
      var thumbs = el('div', 'oc-thumbs');
      wrap.appendChild(input); wrap.appendChild(go); wrap.appendChild(thumbs); wrap.appendChild(done); wrap.appendChild(status);
      logBox.appendChild(wrap); scrollDown();
      field.disabled = true; sendBtn.disabled = true; field.placeholder = 'ارفع الصور من فوق ☝️';

      function render() {
        thumbs.innerHTML = '';
        urls.forEach(function (u, i) {
          var t = el('div', 'oc-thumb');
          var im = document.createElement('img'); im.src = u.url; im.alt = '';
          var x = el('button', 'oc-thumb-x', '×'); x.type = 'button';
          x.addEventListener('click', function () { urls.splice(i, 1); render(); });
          t.appendChild(im); t.appendChild(x); thumbs.appendChild(t);
        });
        done.textContent = urls.length ? 'خلصت (' + urls.length + ' صور)' : 'كمّل من غير صور';
      }
      render();

      go.addEventListener('click', async function () {
        var files = input.files ? Array.prototype.slice.call(input.files) : [];
        if (!files.length) { status.textContent = 'اختار الصور الأول'; return; }
        var room = 6 - urls.length;
        if (room <= 0) { status.textContent = 'الحد ٦ صور'; return; }
        files = files.slice(0, room);
        go.disabled = true;
        for (var i = 0; i < files.length; i++) {
          status.textContent = 'بنرفع صورة ' + (i + 1) + ' من ' + files.length + '…';
          var res = await uploadFile(files[i], 'asset');
          if (res && res.url) { urls.push({ url: res.url, permanent: res.permanent }); render(); }
          else { status.textContent = 'صورة مش رضيت تترفع. جرّب صورة تانية.'; }
        }
        input.value = '';
        go.disabled = false;
        if (urls.length) status.textContent = 'وصلت ' + urls.length + ' صورة ✓';
      });
      done.addEventListener('click', function () {
        wrap.parentNode && wrap.parentNode.removeChild(wrap);
        resolve(urls.slice());
      });
    });
  }

  function askDate() {
    return new Promise(function (resolve) {
      var wrap = el('div', 'oc-upload');
      var input = document.createElement('input');
      input.type = 'date'; input.className = 'oc-date';
      input.min = '1950-01-01';
      input.max = isoDate(new Date());
      var go = el('button', 'oc-copy oc-pay-mail', 'تمام');
      go.type = 'button';
      var status = el('div', 'oc-pay-note', '');
      wrap.appendChild(input); wrap.appendChild(go); wrap.appendChild(status);
      logBox.appendChild(wrap); scrollDown();
      field.disabled = true; sendBtn.disabled = true; field.placeholder = 'اختار التاريخ من فوق ☝️';
      go.addEventListener('click', function () {
        var v = (input.value || '').trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { status.textContent = 'اختار التاريخ الأول'; return; }
        if (new Date(v + 'T00:00:00').getTime() > Date.now()) { status.textContent = 'التاريخ لازم يكون في الماضي'; return; }
        wrap.parentNode && wrap.parentNode.removeChild(wrap);
        resolve(v);
      });
    });
  }

  var previewTimer = null;
  function showPreview() {
    return new Promise(function (resolve) {
      var pal = palOf(answers.design);
      var pv = el('div', 'oc-pv');
      pv.style.setProperty('--pv-bg', pal.bg);
      pv.style.setProperty('--pv-accent', pal.accent);
      pv.style.setProperty('--pv-primary', pal.primary);
      pv.style.setProperty('--pv-font', pal.font);
      pv.style.setProperty('--pv-text', pal.dark ? '#eef2ff' : '#1d2230');

      var bar = el('div', 'oc-pv-bar');
      bar.appendChild(el('b', '', 'معاينة الصفحة'));
      var back = el('button', 'oc-pv-back', 'رجوع للطلب');
      back.type = 'button';
      bar.appendChild(back);
      pv.appendChild(bar);

      var card = el('div', 'oc-pv-card');
      card.appendChild(el('div', 'oc-pv-seal', 'M'));
      card.appendChild(el('div', 'oc-pv-brand', 'ENG. MOHAREB'));
      var h = el('h2', 'oc-pv-h');
      h.appendChild(el('span', '', 'إلى '));
      h.appendChild(el('em', '', answers.name));
      card.appendChild(h);
      card.appendChild(el('p', 'oc-pv-msg', answers.message));

      var counter = el('div', 'oc-pv-count');
      var num = el('b', '', '0');
      counter.appendChild(num);
      counter.appendChild(el('span', '', 'يوم'));
      counter.appendChild(el('small', '', 'من ' + arDate(answers.startDate)));
      var live = el('i', '', '');
      counter.appendChild(live);
      card.appendChild(counter);

      if (answers.song) {
        var song = el('div', 'oc-pv-song');
        song.appendChild(el('span', 'oc-pv-song-ico', '♪'));
        var meta = el('div', 'oc-pv-song-meta');
        meta.appendChild(el('b', '', 'أغنية الصفحة'));
        if (answers.song.kind === 'upload') {
          meta.appendChild(el('small', '', answers.song.name || 'ملف مرفوع'));
          var au = document.createElement('audio');
          au.controls = true; au.preload = 'metadata'; au.src = answers.song.url;
          song.appendChild(meta); song.appendChild(au);
        } else {
          meta.appendChild(el('small', '', 'لينك'));
          var a = el('a', 'oc-pv-song-link', 'افتح الأغنية');
          a.href = answers.song.url; a.target = '_blank'; a.rel = 'noopener';
          meta.appendChild(a);
          song.appendChild(meta);
        }
        card.appendChild(song);
      }

      if (answers.photos && answers.photos.length) {
        var grid = el('div', 'oc-pv-photos');
        answers.photos.forEach(function (u) {
          var im = document.createElement('img'); im.src = (u && u.url) || u; im.alt = '';
          grid.appendChild(im);
        });
        card.appendChild(grid);
      }

      card.appendChild(el('div', 'oc-pv-occ', answers.occasion));
      card.appendChild(el('div', 'oc-pv-foot', 'صفحة باسمك من ENG. MOHAREB'));
      pv.appendChild(card);
      document.body.appendChild(pv);

      function tick() {
        var c = counterParts(answers.startDate);
        num.textContent = c.days;
        live.textContent = 'و' + c.hours + ' ساعة و' + c.mins + ' دقيقة';
      }
      tick();
      previewTimer = setInterval(tick, 30000);

      back.addEventListener('click', function () {
        if (previewTimer) { clearInterval(previewTimer); previewTimer = null; }
        pv.parentNode && pv.parentNode.removeChild(pv);
        resolve();
      });
    });
  }

  async function submit() {
    if (!answers.code) answers.code = makeCode();
    if (!pkgOf(answers.package)) {
      await bot('لحظة، ناقص أعرف الباقة 👇');
      do {
        answers.package = await askChoice(pkgNames());
      } while (!pkgOf(answers.package));
    }
    showPayment();
    await askUpload();

    var fd = new URLSearchParams();
    fd.set('_subject', 'طلب جديد — ' + answers.design + ' — ' + answers.name);
    fd.set('كود الطلب: ', answers.code);
    fd.set('المبلغ: ', payAmount());
    fd.set('التصميم: ', answers.design);
    fd.set('اسمك: ', answers.from);
    fd.set('اسم صاحب الصفحة: ', answers.name);
    fd.set('الرسالة: ', answers.message);
    fd.set('المناسبة: ', answers.occasion);
    fd.set('تاريخ البداية: ', answers.startDate + ' (' + counterParts(answers.startDate).days + ' يوم)');
    fd.set('الأغنية: ', songLine());
    (answers.photos || []).forEach(function (u, i) { fd.set('صورة ' + (i + 1) + ': ', photoLine(u)); });
    if (answers.photos && answers.photos.length) fd.set('عدد الصور: ', String(answers.photos.length));
    if (anyTemporary()) fd.set('ملاحظة: ', 'في لينك مؤقت (٧٢ ساعة) — نزّله وارفعه على حسابك.');
    fd.set('الباقة: ', answers.package);
    if (answers.replyTo) fd.set('للرد: ', answers.replyTo);
    if (answers.receipt) fd.set('صورة التحويل: ', answers.receipt);
    fd.set('لينك الصفحة: ', pageLink());
    fd.set('صفحة الطلب: ', PAGE_URL);
    fd.set('الوقت: ', new Date().toLocaleString('ar-EG'));
    fd.set('_gotcha', '');

    var typing = el('div', 'oc-msg oc-bot oc-typing');
    typing.appendChild(el('i')); typing.appendChild(el('i')); typing.appendChild(el('i'));
    logBox.appendChild(typing); scrollDown();

    var ok = false;
    try {
      var res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: fd.toString(),
        redirect: 'manual'
      });
      ok = (res.type === 'opaqueredirect') || res.ok || (res.status >= 300 && res.status < 400);
    } catch (e) { ok = false; }

    typing.parentNode && typing.parentNode.removeChild(typing);
    finished = true;

    if (ok) {
      await bot('تم استلام طلبك ✓');
      await bot('دي صفحتك 👇 افتحها بعد ما نتأكد من التحويل.');
      showPageLink();
      await bot('لما نتأكد من التحويل وصلك إشعار إن صفحتك فتحت.');
      await bot('رقم طلبك: ' + answers.code + ' — احتفظ بيه.');
      var note = el('div', 'oc-note', 'شكراً لثقتك 💛');
      logBox.appendChild(note); scrollDown();
      field.value = ''; field.style.height = '';
      field.disabled = true; sendBtn.disabled = true; field.placeholder = 'تم إرسال طلبك';
      setStep(6);
    } else {
      await bot('معلش، مافيش اتصال بالنت دلوقتي. طلبك جاهز — ابعته بالإيميل من اللينك ده:');
      var p = el('div', 'oc-msg oc-bot');
      var a = el('a', 'oc-link', 'ابعت الطلب بالإيميل');
      a.href = 'mailto:' + MAILTO + '?subject=' + encodeURIComponent('طلب جديد — ' + answers.design + ' — ' + answers.name) + '&body=' + encodeURIComponent(orderText());
      p.appendChild(a);
      logBox.appendChild(p); scrollDown();
      var copy = el('button', 'oc-chip', 'انسخ الطلب');
      copy.type = 'button';
      copy.addEventListener('click', function () {
        var t = orderText();
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { copy.textContent = 'اتنسخ ✓'; });
        else { copy.textContent = 'مش متاح'; }
      });
      chipsBox.innerHTML = ''; chipsBox.appendChild(copy);
      field.value = ''; field.disabled = true; sendBtn.disabled = true;
    }
  }

  async function start() {
    if (busy) return;
    busy = true;
    try {
      await runFlow();
      if (!finished) await submit();
    } finally {
      busy = false;
    }
  }

  /* ---------- shell ---------- */
  function build(designName) {
    overlay = el('div', 'oc-overlay');
    overlay.hidden = true;

    sheet = el('div', 'oc-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'اطلب من هنا');

    var head = el('div', 'oc-head');
    head.appendChild(el('span', 'oc-avatar', 'M'));
    var who = el('div', 'oc-who');
    who.appendChild(el('b', '', 'ENG. MOHAREB'));
    who.appendChild(el('small', '', 'بيرد عليك في أقرب وقت'));
    head.appendChild(who);
    closeBtn = el('button', 'oc-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'إغلاق');
    head.appendChild(closeBtn);

    dots = el('div', 'oc-progress');
    for (var i = 0; i < 6; i++) dots.appendChild(el('i'));

    logBox = el('div', 'oc-log');
    logBox.setAttribute('role', 'log');
    logBox.setAttribute('aria-live', 'polite');

    chipsBox = el('div', 'oc-chips');

    form = el('form', 'oc-input');
    field = el('textarea', 'oc-field');
    field.rows = 1;
    field.setAttribute('autocomplete', 'off');
    field.setAttribute('enterkeyhint', 'send');
    sendBtn = el('button', 'oc-send', 'إرسال');
    sendBtn.type = 'submit';
    form.appendChild(field);
    form.appendChild(sendBtn);

    sheet.appendChild(head);
    sheet.appendChild(dots);
    sheet.appendChild(logBox);
    sheet.appendChild(chipsBox);
    sheet.appendChild(form);
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = field.value;
      if (!pending) return;
      if (pending.kind === 'choice') return;
      if (v.trim().length === 0) return;
      field.value = ''; field.style.height = '';
      answer(v.trim());
    });

    field.addEventListener('input', function () {
      field.style.height = 'auto';
      field.style.height = Math.min(field.scrollHeight, 120) + 'px';
    });

    field.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.shiftKey) return;
      if (pending && pending.kind === 'text' && pending.opts.multiline) return; // newline in the letter
      e.preventDefault();
      if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true }));
    });

    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !overlay.hidden) close();
    });

    built = true;
    return designName;
  }

  function close() {
    overlay.hidden = true;
    document.body.classList.remove('oc-locked');
  }

  function open(trigger) {
    var design = (trigger.getAttribute('data-design') || '').trim();
    if (!built) build(design);
    answers.design = design;
    overlay.hidden = false;
    document.body.classList.add('oc-locked');
    if (!logBox.childNodes.length || finished) {
      logBox.innerHTML = '';
      chipsBox.innerHTML = '';
      answers.from = answers.name = answers.message = answers.occasion = answers.package = answers.replyTo = answers.code = answers.receipt = answers.startDate = '';
      answers.song = null; answers.photos = [];
      finished = false;
      setStep(0);
      start();
    } else {
      setTimeout(function () { try { field.focus(); } catch (e) {} }, 80);
    }
  }

  function wire() {
    var triggers = document.querySelectorAll('[data-order-open]');
    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', function (e) {
        e.preventDefault();
        open(this);
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
