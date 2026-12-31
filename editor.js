/* ENG. MOHAREB — the in-page editor. Opens over the gallery when a design is tapped. */
(function () {
  'use strict';
  if (window.MOHAREB_EDITOR) return;

  var ENDPOINT = 'https://flowform.to/' + ['abokamalmostafa','555','@gmail','.com'].join('');
  var PAY_NUMBER = '01159691190';
  var UPLOAD = {
    asset: [
      { endpoint:'https://catbox.moe/user/api.php', field:'fileToUpload', extra:{reqtype:'fileupload', userhash:''}, permanent:true },
      { endpoint:'https://litterbox.catbox.moe/resources/internals/api.php', field:'fileToUpload', extra:{reqtype:'fileupload', time:'72h'}, permanent:false }
    ],
    shot: [
      { endpoint:'https://litterbox.catbox.moe/resources/internals/api.php', field:'fileToUpload', extra:{reqtype:'fileupload', time:'24h'}, permanent:false }
    ],
    maxMB: 40
  };
  var PALETTE = {
    'مظروف':['#f6ead6','#a32a34',"'Amiri', Georgia, serif",false],
    'درج':['#2b1a12','#c9a227',"'Tajawal', 'Segoe UI', sans-serif",true],
    'كاسيت':['#1b1f24','#ff7a2f',"'Reem Kufi', sans-serif",true],
    'ستارة':['#5c0f1b','#e2b757',"'Amiri', Georgia, serif",true],
    'فانوس':['#06222b','#f2b544',"'Cairo', 'Segoe UI', sans-serif",true],
    'تذكرة':['#101a33','#c8402f',"'Tajawal', 'Segoe UI', sans-serif",true],
    'حكايتنا':['#0a0a0a','#ff5a76',"'Cairo', 'Segoe UI', sans-serif",true],
    'رسالة من القلب':['#fffcf9','#7a1c36',"'Amiri', Georgia, serif",false],
    'ظرف بريدي':['#f7eedb','#b03a38',"'Amiri', Georgia, serif",false]
  };
  var DESIGNS = Object.keys(PALETTE);
  var OCCASIONS = ['عيد ميلاد','ذكرى','عيد حب','خطوبة أو جواز','من غير مناسبة'];
  var PACKAGES = [
    { name:'بريميوم — ١٥٠ جنيه', short:'الباقة الكاملة ١٥٠', reply:true, styles:true }
  ];
  var OFFER = null;
  fetch('../offer.json', {cache:'no-store'}).then(function(r){ return r.json() }).then(function(o){
    var left = (o.total||0) - (o.used||0);
    if (!o.active || left <= 0) return;
    OFFER = o;
    paintOffer();
  }).catch(function(){});
  function paintOffer(){
    var el = document.getElementById('mhOffer');
    if (!el) return;
    if (!OFFER) { el.style.display='none'; return; }
    var left = (OFFER.total||0) - (OFFER.used||0);
    el.style.display='block';
    el.textContent = OFFER.label + ' · فاضل ' + String(left).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]}) + ' طلبات';
  }
  var st = { design:'', pkg:'', from:'', name:'', message:'', ask:'', occasion:'', start:'', song:null, photos:[], style:'a', receipt:'', code:'', replyTo:'', pageCode:'' };
  var root = null;

  var TEMPLATE = ''
  + '<div class="backbar"><button class="back" type="button" id="mhBack"><b>→</b> رجوع للتصميمات</button><span class="dname" id="mhDesign"></span></div>'
  + '<div class="designbar" id="mhDesigns"></div>'
  + '<div id="mhOffer" style="display:none;margin:8px 0 2px;padding:10px 14px;border-radius:14px;background:#fff2d8;border:1px solid rgba(196,102,44,.5);color:#a9531f;font-weight:700;font-size:.86rem;text-align:center"></div>'
  + '<div class="metastrip">'
  +   '<details class="more"><summary>بيانات الطلب (اسمك، والرد لو محتاج)</summary>'
  +     '<label class="fld">اسمك — بيتكتب في الطلب مش في الصفحة<input type="text" id="mhFrom" placeholder="محمد"></label>'
  +     '<label class="fld">كود الصفحة — ٤ أرقام، إنت اللي تحدده<input type="text" id="mhCode" inputmode="numeric" maxlength="4" placeholder="٤ أرقام"></label>'
  +   '<label class="fld" id="mhReplyWrap" style="display:none">عشان الرد يوصلك: رقمك أو إيميلك<input type="text" id="mhReplyTo" placeholder="01xxxxxxxxx أو name@example.com"></label>'
  +   '</details>'
  + '</div>'
  + '<main class="stage">'
  +   '<div class="mhpv" id="mhPv">'
  +     '<div class="seal">M</div>'
  +     '<div class="brand">ENG. MOHAREB</div>'
  +     '<h2>إلى <em class="ed" id="mhName" contenteditable="true" spellcheck="false" data-ph="اسمها"></em></h2>'
  +     '<p class="msg ed" id="mhMsg" contenteditable="true" spellcheck="false" data-ph="اضغط هنا واكتب رسالتك…"></p>'
  +     '<div class="ask" id="mhAskWrap">'
  +       '<div class="asklbl">سؤالك — والرد بيوصلك</div>'
  +       '<p class="askq ed" id="mhAsk" contenteditable="true" spellcheck="false" data-ph="اكتب سؤال تحب تسمع الرد عليه…"></p>'
  +       '<div class="askreply"><span id="mhAskTo">الرد بيتبعتلك</span><span class="askbtn">ابعت الرد</span></div>'
  +     '</div>'
  +     '<div id="mhCounter"></div>'
  +     '<div class="song" id="mhSong"></div>'
  +     '<div class="photos" id="mhPhotos"></div>'
  +     '<select class="occ" id="mhOcc"></select>'
  +     '<div class="foot">صفحة باسمك من ENG. MOHAREB</div>'
  +   '</div>'
  +   '<div class="hintline">كل حاجة بتتكتب هنا هي الصفحة نفسها — بتتغير وانت بتكتب</div>'
  + '</main>'
  + '<div class="stylerow" id="mhStylerow"><div class="lbl">شكل العداد</div>'
  +   '<div class="styles" id="mhStyles">'
  +     '<button class="stylebtn on" type="button" data-style="a">رقم كبير</button>'
  +     '<button class="stylebtn" type="button" data-style="b">شريط</button>'
  +     '<button class="stylebtn" type="button" data-style="c">تقويم</button>'
  +   '</div></div>'
  + '<div class="bar"><button class="btn" id="mhSend" type="button">إنشاء رابط</button></div>'
  + '<input type="date" id="mhDate" style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px">'
  + '<input type="file" id="mhSongPick" accept="audio/mpeg,audio/mp4,.mp3,.m4a,audio/*" style="display:none">'
  + '<input type="file" id="mhPhotoPick" accept="image/*" multiple style="display:none">'
  + '<div class="sheet" id="mhSheet"><div class="box">'
  +   '<div id="mhPayStep">'
  +     '<h3>الدفع — اتصالات كاش</h3>'
  +     '<div class="pay" id="mhPayBox"><div class="head"><b>الدفع — اتصالات كاش</b><span class="amt" id="mhAmt"></span></div>'
  +       '<div class="num"><span>01159691190</span><button class="copy" type="button" id="mhCopyNum">انسخ الرقم</button></div>'
  +       '<div class="num"><span id="mhPayCode"></span><button class="copy" type="button" id="mhCopyCode">انسخ الكود</button></div>'
  +       '<div class="imp">مهم: اكتب كود الطلب في خانة الملاحظات في التحويل</div></div>'
  +     '<p class="note" id="mhShotNote" style="margin:12px 0 8px">ارفع صورة التحويل (اختياري) — بتتشال لوحدها بعد ٢٤ ساعة.</p>'
  +     '<input type="file" class="file" id="mhShot" accept="image/*">'
  +     '<div style="margin-top:12px"><button class="btn" id="mhConfirm" type="button">أكدت التحويل — ابعت الطلب</button></div>'
  +     '<div class="note" id="mhStatus" style="margin-top:8px"></div>'
  +   '</div>'
  +   '<div class="done" id="mhDone">'
  +     '<h3>تم استلام طلبك ✓</h3>'
  +     '<p class="note">دي صفحتك — بتفتح بعد ما نتأكد من التحويل:</p>'
  +     '<a class="link" id="mhLink" href="#" target="_blank" rel="noopener"></a>'
  +     '<button class="copy" type="button" id="mhCopyLink">انسخ اللينك</button>'
  +     '<p class="note">رقم طلبك: <b id="mhDoneCode"></b> — احتفظ بيه.</p>'
  +     '<button class="btn ghost" type="button" id="mhClose">تمام</button>'
  +   '</div>'
  + '</div></div>';

  function $(id){ return root.querySelector('#' + id); }

  function sparkle(el){
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var r = el.getBoundingClientRect();
      for (var i = 0; i < 6; i++) {
        var s = document.createElement('span');
        s.className = 'mh-spark';
        s.textContent = '\u2726';
        s.style.left = (r.left + r.width / 2) + 'px';
        s.style.top = (r.top + r.height / 2) + 'px';
        var a = Math.random() * Math.PI * 2, d = 24 + Math.random() * 26;
        s.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
        s.style.setProperty('--dy', (Math.sin(a) * d - 10).toFixed(1) + 'px');
        document.body.appendChild(s);
        (function(node){ setTimeout(function(){ if (node.parentNode) node.parentNode.removeChild(node); }, 780); })(s);
      }
    } catch (e) {}
  }

  function build(){
    root = document.createElement('div');
    root.id = 'mh-editor';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'صمم صفحتك');
    root.innerHTML = TEMPLATE;
    document.body.appendChild(root);
    wire();
  }

  function wire(){
    var dBox = $('mhDesigns');
    DESIGNS.forEach(function(d){
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = d;
      b.onclick = function(e){ setDesign(d); sparkle(e.currentTarget); };
      dBox.appendChild(b);
    });

    OCCASIONS.forEach(function(o){ var op = document.createElement('option'); op.value = o; op.textContent = o; $('mhOcc').appendChild(op); });
    $('mhOcc').addEventListener('change', function(){ st.occasion = this.value; });

    $('mhName').addEventListener('input', function(){ st.name = this.textContent.trim(); });
    $('mhMsg').addEventListener('input', function(){ st.message = this.textContent.trim(); });
    $('mhAsk').addEventListener('input', function(){ st.ask = this.textContent.trim(); });
    $('mhName').addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); $('mhMsg').focus(); } });
    $('mhFrom').addEventListener('input', function(){ st.from = this.value.trim(); });
    $('mhCode').addEventListener('input', function(){ st.pageCode = this.value.replace(/\D/g,'').slice(0,4); this.value = st.pageCode; });
    $('mhReplyTo').addEventListener('input', function(){ st.replyTo = this.value.trim(); updateAskTo(); });

    $('mhCounter').addEventListener('click', openDate);
    $('mhDate').addEventListener('change', function(){ st.start = this.value || ''; renderCounter(); });

    $('mhStyles').addEventListener('click', function(e){
      var b = e.target.closest('.stylebtn'); if (!b) return;
      st.style = b.getAttribute('data-style');
      paintStyles(); renderCounter();
    });

    $('mhSong').addEventListener('click', songTap);
    $('mhSongPick').addEventListener('change', songPicked);
    $('mhPhotoPick').addEventListener('change', photosPicked);

    $('mhSend').addEventListener('click', openPayment);
    $('mhCopyNum').addEventListener('click', function(){ copy(PAY_NUMBER, this); });
    $('mhCopyCode').addEventListener('click', function(){ copy(st.code, this); });
    $('mhCopyLink').addEventListener('click', function(){ copy(pageLink(), this); });
    $('mhClose').addEventListener('click', function(){ $('mhSheet').classList.remove('on'); });
    $('mhConfirm').addEventListener('click', function(){
      sendOrder().catch(function(err){
        if (window.console) console.error('sendOrder', err);
        var el = $('mhStatus');
        if (el) el.textContent = 'حصلت مشكلة في الإرسال. طلبك محفوظ على الشاشة — ابعته على واتساب واكتب الكود ' + (st.code || '') + '.';
      });
    });
    $('mhBack').addEventListener('click', close);
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape' && root && root.classList.contains('on')) {
        if ($('mhSheet').classList.contains('on')) $('mhSheet').classList.remove('on');
        else close();
      }
    });
  }

  function setDesign(d){
    if (!PALETTE[d]) return;
    st.design = d;
    [].forEach.call($('mhDesigns').children, function(c){ c.className = 'chip' + (c.textContent === d ? ' on' : ''); });
    var p = PALETTE[d], pv = $('mhPv');
    pv.style.setProperty('--pv-bg', p[0]);
    pv.style.setProperty('--pv-accent', p[1]);
    pv.style.setProperty('--pv-font', p[2]);
    pv.style.setProperty('--pv-text', p[3] ? '#eef2ff' : '#1d2230');
    $('mhDesign').textContent = d;
    if (!st.occasion) setOccasion(OCCASIONS[1]);
    renderCounter();
  }

  function setPackage(name){
    st.pkg = name;
    var p = PACKAGES.filter(function(x){ return x.name === name; })[0] || {};
    $('mhReplyWrap').style.display = p.reply ? 'flex' : 'none';
    $('mhStylerow').className = 'stylerow' + (p.styles ? ' on' : '');
    $('mhAskWrap').style.display = p.reply ? 'block' : 'none';
    if (!p.reply) { st.ask = ''; $('mhAsk').textContent = ''; }
    updateAskTo();
    if (!p.styles) { st.style = 'a'; paintStyles(); renderCounter(); }
  }

  function updateAskTo(){
    var el = $('mhAskTo');
    if (!el) return;
    var v = (st.replyTo || '').trim();
    if (!v) { el.textContent = 'الرد بيوصلك — اكتب رقمك أو إيميلك في بيانات الطلب'; return; }
    el.textContent = (v.indexOf('@') >= 0 ? 'الرد بيوصلك على إيميلك ' + v : 'الرد بيوصلنا وإحنا نبعتهولك على واتساب.');
  }

  function setOccasion(o){ st.occasion = o; $('mhOcc').value = o; }
  function paintStyles(){
    [].forEach.call($('mhStyles').children, function(b){ b.className = 'stylebtn' + (b.getAttribute('data-style') === st.style ? ' on' : ''); });
  }

  function arDate(iso){
    if (!iso) return 'اختار التاريخ';
    try { return new Date(iso + 'T00:00:00').toLocaleDateString('ar-EG', { day:'numeric', month:'long', year:'numeric' }); } catch(e){ return iso; }
  }
  function parts(iso){
    if (!iso) return { days:0, hours:0, mins:0 };
    var ms = Date.now() - new Date(iso + 'T00:00:00').getTime();
    if (!(ms > 0)) ms = 0;
    return { days: Math.floor(ms/86400000), hours: Math.floor(ms%86400000/3600000), mins: Math.floor(ms%3600000/60000) };
  }
  function renderCounter(){
    var c = parts(st.start), from = arDate(st.start);
    var live = st.start ? ('و' + c.hours + ' ساعة و' + c.mins + ' دقيقة') : 'اضغط واختار تاريخ البداية';
    var box = $('mhCounter');
    if (st.style === 'b') {
      box.innerHTML = '<div class="count b"><div class="lead"><small>من ' + from + '</small><i>' + live + '</i></div><div class="big"><b>' + c.days + '</b><span>يوم</span></div></div>';
    } else if (st.style === 'c') {
      box.innerHTML = '<div class="count c"><div class="cal"><b>' + c.days + '</b><span>يوم</span></div><div class="calmeta"><small>بداية الحكاية</small><strong>' + from + '</strong><i>' + live + '</i></div></div>';
    } else {
      box.innerHTML = '<div class="count a"><b>' + c.days + '</b><span>يوم مع بعض</span><small>من ' + from + '</small><i>' + live + '</i></div>';
    }
  }
  function openDate(){
    var dp = $('mhDate');
    dp.value = st.start || '';
    if (dp.showPicker) { try { dp.showPicker(); return; } catch(e){} }
    dp.focus(); dp.click();
  }

  function postTo(t, file){
    var body = new FormData();
    Object.keys(t.extra || {}).forEach(function(k){ body.append(k, t.extra[k]); });
    body.append(t.field, file, file.name || 'file');
    return fetch(t.endpoint, { method:'POST', body: body })
      .then(function(r){ return r.ok ? r.text() : ''; })
      .then(function(txt){
        txt = (txt || '').trim();
        if (/^https?:\/\/\S+$/.test(txt)) return txt;
        try { var j = JSON.parse(txt); if (j && j.files && j.files[0] && j.files[0].url) return j.files[0].url; if (j && j.url) return j.url; } catch(e){}
        return '';
      })
      .catch(function(){ return ''; });
  }
  async function upload(file, kind){
    var list = UPLOAD[kind] || UPLOAD.asset;
    for (var i = 0; i < list.length; i++) {
      var url = await postTo(list[i], file);
      if (url) return { url: url, permanent: !!list[i].permanent };
    }
    return null;
  }

  function renderSong(){
    var box = $('mhSong');
    box.innerHTML = '';
    var ico = document.createElement('span'); ico.className = 'ico'; ico.textContent = '♪';
    box.appendChild(ico);
    var meta = document.createElement('div'); meta.className = 'meta';
    var b = document.createElement('b'); b.textContent = st.song ? 'أغنية الصفحة' : 'ضيف أغنية';
    meta.appendChild(b);
    var small = document.createElement('small');
    if (st.song) {
      small.textContent = st.song.kind === 'upload' ? (st.song.name || 'ملف مرفوع') : st.song.url;
      meta.appendChild(small);
      box.appendChild(meta);
      if (st.song.kind === 'upload') {
        var au = document.createElement('audio'); au.controls = true; au.preload = 'metadata'; au.src = st.song.url;
        au.addEventListener('click', function(e){ e.stopPropagation(); });
        box.appendChild(au);
      } else {
        var a = document.createElement('a'); a.href = st.song.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'افتح الأغنية';
        a.addEventListener('click', function(e){ e.stopPropagation(); });
        meta.appendChild(a);
      }
      var swap = document.createElement('span'); swap.className = 'swap'; swap.textContent = 'تغيير';
      box.appendChild(swap);
    } else {
      small.textContent = 'mp3 أو m4a، أو لينك يوتيوب/سبوتيفاي';
      meta.appendChild(small);
      box.appendChild(meta);
    }
  }
  function songTap(){
    if (st.song) {
      var change = confirm('تحب ترفع ملف؟ موافق = اختار ملف، إلغاء = تحط لينك.');
      if (change) { $('mhSongPick').click(); return; }
      var link = prompt('لينك الأغنية (يوتيوب أو سبوتيفاي) — سيبها فاضية وتشيلها:', st.song.kind === 'link' ? st.song.url : '');
      if (link === null) return;
      if (!link.trim()) { st.song = null; renderSong(); return; }
      st.song = { kind: 'link', url: link.trim() }; renderSong(); return;
    }
    var up = confirm('ارفع ملف من جهازك؟ موافق = رفع، إلغاء = لينك.');
    if (up) { $('mhSongPick').click(); return; }
    var l2 = prompt('لينك الأغنية (يوتيوب أو سبوتيفاي):', '');
    if (l2 && l2.trim()) { st.song = { kind: 'link', url: l2.trim() }; renderSong(); }
  }
  async function songPicked(){
    var f = this.files && this.files[0];
    if (!f) return;
    if (f.size > UPLOAD.maxMB * 1024 * 1024) { alert('الملف أكبر من ' + UPLOAD.maxMB + ' ميجا'); this.value = ''; return; }
    var meta = $('mhSong').querySelector('.meta small');
    if (meta) meta.textContent = 'بنرفع الأغنية…';
    var r = await upload(f, 'asset');
    this.value = '';
    if (r) st.song = { kind:'upload', url:r.url, name:f.name, permanent:r.permanent };
    else alert('الأغنية مش رضيت تترفع — جرّب لينك.');
    renderSong();
  }

  function renderPhotos(){
    var box = $('mhPhotos'); box.innerHTML = '';
    st.photos.forEach(function(p, i){
      var d = document.createElement('div'); d.className = 'slot';
      var im = document.createElement('img'); im.src = p.url; im.alt = ''; d.appendChild(im);
      var x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×';
      x.onclick = function(e){ e.stopPropagation(); st.photos.splice(i,1); renderPhotos(); };
      d.appendChild(x);
      box.appendChild(d);
    });
    if (st.photos.length < 6) {
      var add = document.createElement('div'); add.className = 'slot'; add.textContent = '+';
      add.onclick = function(){ $('mhPhotoPick').click(); };
      box.appendChild(add);
    }
  }
  async function photosPicked(){
    var files = this.files ? [].slice.call(this.files) : [];
    this.value = '';
    files = files.slice(0, 6 - st.photos.length);
    for (var i = 0; i < files.length; i++) {
      var r = await upload(files[i], 'asset');
      if (r) { st.photos.push({ url: r.url, permanent: r.permanent }); renderPhotos(); }
    }
  }

  /* what the customer pays, per design (the gallery shows the same numbers) */
  var PRICE = { 'حكايتنا':150, 'رسالة من القلب':150 };
  function arNum(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d] }); }
  function amount(){ return arNum(PRICE[st.design] || 100) + ' جنيه'; }
  function makeCode(){
    var abc = 'abcdefghjkmnpqrstuvwxyz23456789', buf = new Uint8Array(6);
    try { (window.crypto || window.msCrypto).getRandomValues(buf); } catch(e){ for (var k=0;k<6;k++) buf[k] = Math.floor(Math.random()*256); }
    var out = ''; for (var i=0;i<6;i++) out += abc[buf[i] % abc.length]; return out;
  }
  function pageLink(){ return 'https://eng0cr7.github.io/sturdy/p/' + (st.code || ''); }
  function copy(txt, btn){
    function done(){ btn.textContent = 'اتنسخ ✓'; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, done);
    else { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try{ document.execCommand('copy'); }catch(e){} document.body.removeChild(t); done(); }
  }
  function validate(){
    var errs = [];
    if (!st.design) errs.push('اختار التصميم');
    if (st.name.length < 2) errs.push('اكتب اسم صاحب الصفحة جوه الصفحة');
    if (st.message.length < 10) errs.push('اكتب الرسالة (١٠ حروف على الأقل)');
    if (!st.start) errs.push('اضغط على العداد واختار تاريخ البداية');
    if (st.from.length < 2) errs.push('اكتب اسمك في «بيانات الطلب»');
    if ((st.pageCode || '').length !== 4) errs.push('حدد كود الصفحة — ٤ أرقام');
    var p = PACKAGES.filter(function(x){ return x.name === st.pkg; })[0] || {};
    if (p.reply) {
      var r = (st.replyTo || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r) && r.replace(/\D/g,'').length < 10) errs.push('اكتب رقمك أو إيميلك عشان الرد');
      if ((st.ask || '').trim().length < 5) errs.push('اكتب سؤالك — ده اللي اللي بيستلم الصفحة هيرد عليه');
    }
    return errs;
  }
  function openPayment(){
    paintOffer();
    var errs = validate();
    if (errs.length) { alert(errs.join('\n')); return; }
    sparkle(this);
    if (!st.code) st.code = makeCode();
    var free = !!OFFER;
    $('mhAmt').textContent = 'المبلغ: ' + (free ? 'مجاني — العرض ساري' : amount());
    $('mhPayCode').textContent = st.code;
    var box = $('mhPayBox'), note = $('mhShotNote'), shot = $('mhShot'), head = box && box.querySelector('.head b');
    if (box) box.style.display = free ? 'none' : '';
    if (note) note.style.display = free ? 'none' : '';
    if (shot) shot.style.display = free ? 'none' : '';
    if (head) head.textContent = free ? 'العرض — أول ٣ طلبات مجاني' : 'الدفع — اتصالات كاش';
    var h3 = $('mhPayStep') && $('mhPayStep').querySelector('h3');
    if (h3) h3.textContent = free ? 'العرض — أول ٣ طلبات مجاني' : 'الدفع — اتصالات كاش';
    var ol = $('mhOffer');
    if (ol) {
      if (free) { ol.style.display='block'; ol.textContent = OFFER.label + ' · فاضل ' + String((OFFER.total||0)-(OFFER.used||0)).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]}) + ' طلبات'; }
      else { ol.style.display='none'; }
    }
    $('mhConfirm').textContent = free ? 'ابعت الطلب — مجاني' : 'أكدت التحويل — ابعت الطلب';
    $('mhSheet').classList.add('on');
    $('mhPayStep').style.display = 'block';
    $('mhDone').classList.remove('on');
  }
  async function sendOrder(){
    var btn = $('mhConfirm'); btn.disabled = true;
    var status = $('mhStatus');
    var f = $('mhShot').files && $('mhShot').files[0];
    if (f) {
      status.textContent = 'بنرفع صورة التحويل…';
      var r = await upload(f, 'shot');
      if (r) { st.receipt = r.url; status.textContent = 'وصلت صورة التحويل ✓'; }
      else status.textContent = 'صورة التحويل مش اترفعت — اكتب كود الطلب في الملاحظات.';
    }
    status.textContent += ' بنبعت الطلب…';
    var fd = new URLSearchParams();
    fd.set('_subject', 'طلب جديد — ' + st.design + ' — ' + st.name);
    fd.set('كود الطلب: ', st.code);
    fd.set('المبلغ: ', OFFER ? 'مجاني — ٠ جنيه' : amount());
    if (OFFER) fd.set('العرض: ', OFFER.label + ' (' + ((OFFER.used||0)+1) + ' من ' + OFFER.total + ')');
    fd.set('التصميم: ', st.design);
    fd.set('اسمك: ', st.from);
    fd.set('اسم صاحب الصفحة: ', st.name);
    fd.set('الرسالة: ', st.message);
    fd.set('المناسبة: ', st.occasion);
    var pk = PACKAGES.filter(function(x){ return x.name === st.pkg; })[0] || {};
    if (pk.styles) fd.set('السؤال: ', st.ask || '');
    fd.set('كود الصفحة: ', st.pageCode || '');
    fd.set('تاريخ البداية: ', st.start + ' (' + parts(st.start).days + ' يوم)');
    if (pk.styles) fd.set('شكل العداد: ', st.style);
    fd.set('الأغنية: ', st.song ? (st.song.kind === 'upload' ? (st.song.name + ' — ' + st.song.url + (st.song.permanent ? '' : ' (لينك مؤقت ٧٢ ساعة)')) : st.song.url) : 'من غير أغنية');
    st.photos.forEach(function(p, i){ fd.set('صورة ' + (i+1) + ': ', p.url + (p.permanent === false ? ' (مؤقت ٧٢ ساعة)' : '')); });
    if (st.photos.length) fd.set('عدد الصور: ', String(st.photos.length));
    if (st.photos.some(function(p){ return p.permanent === false; }) || (st.song && st.song.kind === 'upload' && !st.song.permanent)) fd.set('ملاحظة: ', 'في لينك مؤقت (٧٢ ساعة) — نزّله وارفعه على حسابك.');
    if (st.replyTo) fd.set('للرد: ', st.replyTo);
    if (st.receipt) fd.set('صورة التحويل: ', st.receipt);
    fd.set('لينك الصفحة: ', pageLink());
    fd.set('صفحة الطلب: ', location.href);
    fd.set('الوقت: ', new Date().toLocaleString('ar-EG'));
    fd.set('_gotcha', '');
    var ok = false;
    try {
      var res = await fetch(ENDPOINT, { method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body: fd.toString(), redirect:'manual' });
      ok = (res.type === 'opaqueredirect') || res.ok || (res.status >= 300 && res.status < 400);
    } catch(e) { ok = false; }
    btn.disabled = false;
    if (ok) {
      $('mhPayStep').style.display = 'none';
      var dn = $('mhDone') && $('mhDone').querySelector('p.note');
      if (dn) dn.textContent = OFFER ? 'دي صفحتك — هتفتح على طول، العرض مجاني:' : 'دي صفحتك — بتفتح بعد ما نتأكد من التحويل:';
      $('mhDone').classList.add('on');
      $('mhLink').textContent = pageLink();
      $('mhLink').href = pageLink();
      $('mhDoneCode').textContent = st.code;
    } else {
      status.textContent = 'مافيش اتصال. طلبك جاهز — ابعته على واتساب واكتب الكود ' + st.code + '.';
    }
  }

  function open(design){
    if (!root) build();
    root.classList.add('on');
    document.documentElement.style.overflow = 'hidden';
    root.scrollTop = 0;
    setDesign(design && PALETTE[design] ? design : DESIGNS[0]);
    setPackage(PACKAGES[0].name);
    if (!st.occasion) setOccasion(OCCASIONS[1]);
    $('mhAskWrap').style.display = (PACKAGES.filter(function(x){ return x.name === st.pkg; })[0] || {}).reply ? 'block' : 'none';
    updateAskTo();
    paintStyles(); renderCounter(); renderSong(); renderPhotos();
    $('mhDate').max = new Date().toISOString().slice(0,10);
    if (history.replaceState) history.replaceState(null, '', location.pathname + '?d=' + encodeURIComponent(st.design));
    setTimeout(function(){ try { $('mhName').focus(); } catch(e){} }, 120);
  }
  function close(){
    if (!root) return;
    root.classList.remove('on');
    document.documentElement.style.overflow = '';
    if (history.replaceState) history.replaceState(null, '', location.pathname);
  }

  window.MOHAREB_EDITOR = { open: open, close: close };

  /* tap a design card -> editor with that design; «شوف التصميم» still opens the demo */
  document.addEventListener('click', function(e){
    var demo = e.target.closest && e.target.closest('.demo-link');
    if (demo) return;
    var card = e.target.closest && e.target.closest('a.card');
    if (card) {
      var nm = card.querySelector('.name');
      if (nm) { e.preventDefault(); open(nm.textContent.trim()); return; }
    }
    var cta = e.target.closest && e.target.closest('[data-edit-open]');
    if (cta) { e.preventDefault(); open(cta.getAttribute('data-design') || ''); }
  }, true);

  /* give every card a way through to its demo page */
  function demos(){
    [].forEach.call(document.querySelectorAll('a.card'), function(card){
      var go = card.querySelector('.go');
      if (!go || go.querySelector('a')) return;
      var a = document.createElement('a');
      a.className = 'demo-link';
      a.href = card.getAttribute('href');
      a.textContent = 'شوف التصميم';
      go.textContent = '';
      go.appendChild(a);
    });
    var q = new URLSearchParams(location.search).get('d');
    if (q && PALETTE[q]) setTimeout(function(){ open(q); }, 60);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demos);
  else demos();
})();
