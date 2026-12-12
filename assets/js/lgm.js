/* 小草颂 LGM 网站核心：读资料、双语、共用页首页尾。
   版面在 v3.js，互动在 fun.js。 */
(function () {
  const LGM = window.LGM = window.LGM || {};
  const CFG = window.LGM_CONFIG;

  /* ---------- 1. 读资料 ---------- */
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  // 栏位名去掉括号里的说明：「内容_zh（每项用 | 分隔）」→「内容_zh」
  const cleanKey = (k) => k.split(/[（(]/)[0].trim();
  function toObjects(rows) {
    if (!rows.length) return [];
    const keys = rows[0].map(cleanKey);
    return rows.slice(1)
      .filter((r) => r.some((v) => String(v).trim() !== ''))
      .map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
  }
  async function fromSheet() {
    const url = (tab) => `https://docs.google.com/spreadsheets/d/${CFG.sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;
    const texts = await Promise.all(CFG.tabs.map((t) => fetch(url(t)).then((r) => { if (!r.ok) throw new Error(t); return r.text(); })));
    const data = {};
    CFG.tabs.forEach((t, i) => { data[t] = toObjects(parseCSV(texts[i])); });
    return data;
  }
  async function fromBackup() {
    // HTML 里有 <link rel="preload"> 先开始下载这个档，这里会直接拿到
    const r = await fetch((window.LGM_BASE || '') + 'data/data.json');
    if (!r.ok) throw new Error('data.json ' + r.status);
    return r.json();
  }
  function shape(raw) {
    const settings = {};
    (raw.settings || []).forEach((r) => { if (r.key) settings[r.key] = r.value; });
    return { ...raw, settings };
  }
  /* 快取：上次读到的资料存在浏览器里（localStorage），下次打开（或换页）马上画出来，
     同时在背景重新读 Sheet；有变动就通知页面（LGM.onFresh）重画，并存起来给下一次用。
     第一次来的访客没有快取：不等 Sheet，data.json 备份（和 Sheet 同时开始读）先到就先用它画出来、接上互动，
     Sheet 到了再在背景更新。以前会等 Sheet 最多 3 秒，这段时间页面看得到却点不动。 */
  const STORE = 'lgm-data-v1';
  const readStore = () => { try { const x = JSON.parse(localStorage.getItem(STORE)); return x && x.raw ? x : null; } catch (e) { return null; } };
  const writeStore = (raw, source) => { try { localStorage.setItem(STORE, JSON.stringify({ t: Date.now(), source, raw })); } catch (e) {} };
  let cache = null, pending = null, shown = '';
  const freshFns = [];
  LGM.onFresh = (fn) => freshFns.push(fn);
  function use(raw, source) {
    cache = shape(raw); cache.source = source; shown = JSON.stringify(raw);
    document.documentElement.dataset.source = source;
    return cache;
  }
  function update(raw, source) {
    if (source === 'sheet') writeStore(raw, source);
    if (!cache || JSON.stringify(raw) === shown) return;
    const d = use(raw, source);
    freshFns.forEach((fn) => { try { fn(d); } catch (e) { console.error(e); } });
  }
  LGM.load = function () {
    if (pending) return pending;
    const sheet = fromSheet();
    const stored = readStore();
    if (stored) {
      // 背景：Sheet 读到了就更新；Sheet 读不到（例如被挡）就用 data.json 备份更新
      const latest = sheet.then((raw) => ['sheet', raw], () => fromBackup().then((raw) => ['backup', raw]));
      latest.then(([src, raw]) => { if (src === 'sheet' || stored.source !== 'sheet' || Date.now() - stored.t > 864e5) update(raw, src); }).catch(() => {});
      return (pending = Promise.resolve(use(stored.raw, 'cache')));
    }
    // 备份和 Sheet 谁先到就先用谁；Sheet 比较晚到的话，到了再更新
    pending = new Promise((resolve, reject) => {
      let first = true, fails = 0;
      const take = (src) => (raw) => {
        if (first) { first = false; if (src === 'sheet') writeStore(raw, src); resolve(use(raw, src)); }
        else if (src === 'sheet') update(raw, src);
      };
      const fail = (e) => { if (++fails === 2) reject(e); };
      fromBackup().then(take('backup'), fail);
      sheet.then(take('sheet'), fail);
    });
    return pending;
  };

  /* ---------- 2. 小工具 ---------- */
  LGM.on = (v) => String(v).trim().toUpperCase() === 'TRUE';
  LGM.live = (rows) => (rows || []).filter((r) => r['上架'] === undefined || LGM.on(r['上架']));
  LGM.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 取双语栏位：pick(row, '名称') → 英文模式且有填 名称_en 就用英文，否则中文
  LGM.pick = (row, base) => (LGM.lang === 'en' && row[base + '_en']) ? row[base + '_en'] : (row[base + '_zh'] ?? row[base] ?? '');
  LGM.setting = (d, base) => (LGM.lang === 'en' && d.settings[base + '_en']) ? d.settings[base + '_en'] : (d.settings[base + '_zh'] ?? d.settings[base] ?? '');
  // 图片：http 连结直接用（Drive 连结自动转换）；否则当成 assets/img/ 下的档名
  LGM.img = function (path) {
    if (!path) return '';
    // 支援 drive.google.com/file/d/ID、open?id=ID、uc?id=ID，以及表单上传的连结；=w1600 让大图自动缩小
    const m = path.match(/drive\.google\.com\/(?:file\/d\/|(?:open|uc|thumbnail)\?(?:[^#]*&)?id=)([\w-]{20,})/);
    if (m) return `https://lh3.googleusercontent.com/d/${m[1]}=w1600`;
    return /^https?:\/\//.test(path) ? path : (window.LGM_BASE || '') + 'assets/img/' + path.replace(/^\/+/, '');
  };
  LGM.imgTag = (path, alt, cls, eager) => path
    ? `<img class="${cls || ''}" src="${LGM.esc(LGM.img(path))}" alt="${LGM.esc(alt)}" loading="${eager ? 'eager' : 'lazy'}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph ${cls || ''}',textContent:'${LGM.esc(alt)}'}))">`
    : `<div class="ph ${cls || ''}">${LGM.esc(alt)}</div>`;

  /* ---------- 3. 双语 ---------- */
  LGM.lang = (() => { try { return localStorage.getItem('lgm-lang') || 'zh'; } catch (e) { return 'zh'; } })();
  LGM.t = (key) => (LGM.STR[LGM.lang] && LGM.STR[LGM.lang][key]) ?? (LGM.STR.zh[key] ?? key);
  // 带变数的文字：LGM.f('hero.promo.kicker', {n: 27})
  LGM.f = (key, vars) => LGM.t(key).replace(/\{(\w+)\}/g, (m, k) => LGM.esc((vars || {})[k] ?? ''));
  // "2027-05" → 2027 年 5 月 / May 2027
  LGM.month = function (ym) {
    const m = String(ym || '').match(/^(\d{4})-(\d{1,2})/); if (!m) return ym || '';
    if (LGM.lang === 'en') return new Date(+m[1], +m[2] - 1, 1).toLocaleString('en', { month: 'long', year: 'numeric' });
    return `${m[1]} 年 ${+m[2]} 月`;
  };
  LGM.applyStatic = function (root) {
    (root || document).querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = LGM.t(el.dataset.i18n); });
    document.documentElement.lang = LGM.lang === 'en' ? 'en' : 'zh-Hans';
  };
  const listeners = [];
  LGM.onLang = (fn) => listeners.push(fn);
  LGM.toggleLang = function () {
    LGM.lang = LGM.lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('lgm-lang', LGM.lang); } catch (e) {}
    if (LGM.onLangStop) LGM.onLangStop();
    LGM.applyStatic(); listeners.forEach((fn) => fn());
  };

  /* 跑马灯固定速度：内容越长跑越久，不会越多越快（px/s） */
  LGM.marquee = function (track, speed) {
    requestAnimationFrame(() => {
      const half = track.scrollWidth / 2;
      if (half) track.style.animationDuration = (half / (speed || 45)).toFixed(1) + 's';
    });
  };

  /* ---------- 6. 共用小元件 ---------- */
  // 档案、PDF 等：http 连结直接用，否则当作网站里的相对路径
  LGM.file = (p) => !p ? '' : /^https?:\/\//.test(p) ? p : (window.LGM_BASE || '') + p.replace(/^\/+/, '');
  LGM.split = (v) => String(v || '').split('|').map((x) => x.trim()).filter(Boolean);
  LGM.byOrder = (a, b) => (+a['顺序'] || 0) - (+b['顺序'] || 0);
  LGM.TYPES = {
    '年度音乐会': ['Annual Concert', 'var(--blue)'], '造势活动': ['Hype-up Event', 'var(--pink)'], '迎新夜': ['Welcome Night', 'var(--blue)'],
    'Bonding Day': ['Bonding Day', 'var(--ink)'], '座谈会': ['Talk', 'var(--blue)'], 'Symposium': ['Symposium', 'var(--blue)'],
    'Mini Concert': ['Mini Concert', 'var(--blue)'], '歌唱比赛': ['Singing Competition', 'var(--pink)'],
    'Christmas Party': ['Christmas Party', 'var(--pink)'], '外校演出': ['External Show', 'var(--ink)'], '校内演出': ['Campus Show', 'var(--blue)'], '招募': ['Recruitment', 'var(--pink)'], '音乐营': ['Music Camp', 'var(--blue)'], '其他': ['Other', 'var(--ink)']
  };
  LGM.typeLabel = (t) => (LGM.lang === 'en' && LGM.TYPES[t]) ? LGM.TYPES[t][0] : t;
  LGM.typeColor = (t) => (LGM.TYPES[t] || [0, 'var(--ink)'])[1];
  LGM.termName = (n, yr) => LGM.lang === 'en' ? `No.${n}${yr ? ` (${yr})` : ''}` : `第 ${n} 届${yr ? `（${yr}）` : ''}`;
  // 活动排序：届数新的在前；同一届有日期的照日期新到旧，没日期的照 Sheet 顺序
  LGM.sortEvents = (rows) => rows.map((r, i) => [r, i]).sort(([a, i], [b, j]) =>
    (+b['届数'] || 0) - (+a['届数'] || 0) || String(b['日期'] || '').localeCompare(String(a['日期'] || '')) || i - j).map(([r]) => r);

  // 倒数计时：回传 interval，换语言重画时先 clearInterval
  LGM.countdown = (box, when) => {
    const target = when ? new Date(String(when).replace(' ', 'T') + (String(when).length <= 10 ? 'T00:00' : '') + ':00+08:00') : null;
    if (!box) return null;
    if (!target || isNaN(target) || target < Date.now()) { box.remove(); return null; }
    const tick = () => {
      let ms = Math.max(0, target - Date.now());
      box.innerHTML = [['d', 864e5], ['h', 36e5], ['m', 6e4], ['s', 1e3]].map(([k, u]) => {
        const v = Math.floor(ms / u); ms -= v * u;
        return `<div><b>${String(v).padStart(2, '0')}</b>${LGM.t('cd.' + k)}</div>`;
      }).join('');
    };
    tick(); return setInterval(tick, 1000);
  };

  // 歌曲试听：有 YouTube 的歌按「试听」在封套里直接播一小段（Sheet：试听开始 = 从第几秒开始，试听秒数 = 播多久）
  LGM.ytId = (url) => (String(url || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1] || '';
  // 试听要连到 YouTube：手指 / 滑鼠一靠近「试听」就先建立连线，按下去会快很多
  let warmed = false;
  const warm = (e) => {
    if (warmed || !e.target.closest || !e.target.closest('.listen')) return; warmed = true;
    ['https://www.youtube-nocookie.com', 'https://www.youtube.com', 'https://i.ytimg.com', 'https://www.google.com', 'https://static.doubleclick.net']
      .forEach((h) => { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; l.crossOrigin = ''; document.head.appendChild(l); });
  };
  ['pointerover', 'touchstart', 'focusin'].forEach((ev) => document.addEventListener(ev, warm, { passive: true }));
  // 同一时间只播一首：按下另一首，前一首自动停
  let playing = null;
  function stopClip() {
    if (!playing) return;
    playing.cover.innerHTML = playing.html; playing.card.classList.remove('is-playing');
    clearInterval(playing.tick); playing.card.querySelector('.deck')?.remove(); playing = null;
  }
  document.addEventListener('click', (e) => {
    const stop = e.target.closest('.clip-stop');
    if (stop) { stopClip(); return; }
    const b = e.target.closest('.listen'); if (!b) return;
    stopClip();
    const card = b.closest('.sleeve'), cover = card.querySelector('.cover');
    const from = +b.dataset.from, to = from + (+b.dataset.len);
    playing = { card, cover, html: cover.innerHTML };
    card.classList.add('is-playing'); card.style.transform = '';
    cover.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.id}?start=${from}&end=${to}&autoplay=1&rel=0&modestbranding=1&playsinline=1"
        title="${LGM.esc(b.getAttribute('aria-label'))}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>
      <div class="clip-wait" style="background-image:url(https://i.ytimg.com/vi/${b.dataset.id}/hqdefault.jpg)"><span class="clip-spin" aria-hidden="true"></span><span>${LGM.lang === 'en' ? 'Loading…' : '载入中…'}</span></div>
      <div class="clip-bar" style="animation-duration:${to - from}s;animation-delay:1.5s"></div>
      <button type="button" class="clip-stop" aria-label="${LGM.t('mu.stop')}">■ ${LGM.t('mu.stop')}</button>`;
    // YouTube 播放器载入好之前，先显示歌曲封面 + 载入中（不再一片黑）
    const wait = cover.querySelector('.clip-wait');
    cover.querySelector('iframe').addEventListener('load', () => setTimeout(() => wait && wait.classList.add('done'), 400));
    // 卡带走带：两个转轮 + 计数器
    const len = to - from, mmss = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
    cover.insertAdjacentHTML('afterend', `<div class="deck mono" aria-hidden="true"><span class="reel spin"></span><span class="deck-t">00:00 / ${mmss(len)}</span><span class="reel spin"></span></div>`);
    let t = 0;
    const tEl = card.querySelector('.deck-t');
    playing.tick = setInterval(() => { t = Math.min(len, t + 1); tEl.textContent = `${mmss(t)} / ${mmss(len)}`; if (t >= len) clearInterval(playing && playing.tick); }, 1000);
  });
  LGM.onLangStop = stopClip;

})();
