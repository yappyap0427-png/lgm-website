/* 小草颂 LGM — 互动层（两种主题共用，外观由 moyun.css / campus.css 决定）
   A 捲动出场：标题画线、卡片陆续出场、数字跳动
   B 可以玩：和弦（英）、盖印章（中）、撕票根、照片灯箱
   C 跟着滑鼠：卡片立体倾斜、首页视差、乐捐座位冒小草/音符
   D 细节：按钮回弹（CSS）、页尾大字可点
   每次 render() 之后由 v3.js 的 wire() 呼叫 LGM.fun(app, isMo)。 */
(function () {
  'use strict';
  const LGM = window.LGM = window.LGM || {};
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ZH = () => LGM.lang !== 'en'; // 文字跟语言走（外观跟主题走）
  const FINE = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
  let io = null, booted = false;

  /* ---------- 中文数字（跳动用） ---------- */
  const D = '零一二三四五六七八九';
  function zh(n) {
    n = Math.round(n);
    if (n < 10) return D[n];
    if (n < 20) return '十' + (n % 10 ? D[n % 10] : '');
    if (n < 100) return D[Math.floor(n / 10)] + '十' + (n % 10 ? D[n % 10] : '');
    if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return D[h] + '百' + (r ? (r < 10 ? '零' + D[r] : (r < 20 ? '一' + zh(r) : zh(r))) : ''); }
    if (n < 10000) { const k = Math.floor(n / 1000), r = n % 1000; return D[k] + '千' + (r ? (r < 100 ? '零' + zh(r) : zh(r)) : ''); }
    const w = Math.floor(n / 10000), r = n % 10000; return zh(w) + '万' + (r ? (r < 1000 ? '零' + zh(r) : zh(r)) : '');
  }

  /* ---------- A1 标题画线 + A2 卡片出场 ---------- */
  const HEADS_EN = '.sec-h h2, .cp-h h2, .head h1, .cp-join h2, .cp-gigs h2';
  const HEADS_MO = '.sec-h h2';
  let HEADS = HEADS_EN;
  const CARDS = '.stub, .pass, .tier, .cp-song, .cp-gig, .mile, .idea, .box, .frame, .mo-pic, .cp-tape, .cp-stats .wrap>div, .mo-stats>div, .mo-row, .cp-row, .cells, .cp-st-b, details.fq';
  const COUNT = '.cp-stats b, .mo-stats b, .cells b, .cp-st-b b';

  function reveal(app, mo) {
    HEADS = mo ? HEADS_MO : HEADS_EN;
    const nodes = [...app.querySelectorAll(HEADS + ',' + CARDS + ',' + COUNT)];
    if (!('IntersectionObserver' in window)) return;
    if (!io) io = new IntersectionObserver((ents) => ents.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; io.unobserve(el);
      el.classList.add('fx-in');
      if (el.matches(COUNT)) countUp(el);
    }), { rootMargin: '0px 0px 12% 0px', threshold: 0 });
    const seen = new Map();
    nodes.forEach((el) => {
      if (el.dataset.fx) return; el.dataset.fx = '1';
      if (el.matches(HEADS)) {
        el.classList.add('fx-head');
        if (mo && !el.querySelector('.fx-ul')) { const sp = document.createElement('span'); sp.className = 'fx-ul'; while (el.firstChild && !(el.firstChild.nodeType === 1 && el.firstChild.tagName === 'EM')) sp.appendChild(el.firstChild); el.insertBefore(sp, el.firstChild); }
      }
      else if (el.matches(CARDS)) {
        const p = el.parentElement, k = seen.get(p) || 0; seen.set(p, k + 1);
        el.style.setProperty('--fxd', Math.min(k, 5) * 45 + 'ms');
        el.classList.add('fx-card');
      }
      io.observe(el);
    });
  }

  /* ---------- A3 数字跳动 ---------- */
  function countUp(b) {
    if (b.dataset.counted || RM()) return; b.dataset.counted = '1';
    const isZh = /[一二三四五六七八九十百千万零]/.test(b.textContent);
    let target, suffix = '', fmt;
    if (isZh) {
      const raw = b.parentElement.querySelector('small');
      target = parseFloat(raw ? raw.textContent : ''); if (!isFinite(target)) return;
      const full = b.textContent, end = zh(target);
      suffix = full.startsWith(end) ? full.slice(end.length) : '';
      fmt = (v) => zh(v) + suffix;
    } else {
      const tn = [...b.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.nodeValue)); if (!tn) return;
      target = parseFloat(tn.nodeValue.replace(/[^\d.]/g, '')); if (!isFinite(target)) return;
      const dec = (tn.nodeValue.split('.')[1] || '').replace(/\D/g, '').length;
      fmt = (v) => v.toFixed(dec);
      b._tn = tn;
    }
    const final = isZh ? b.textContent : b._tn.nodeValue;
    const t0 = performance.now(), dur = 1100 + Math.min(target, 900);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = target * e;
      const txt = k < 1 ? fmt(isZh ? Math.floor(v) : v) : final;
      if (isZh) b.textContent = txt; else b._tn.nodeValue = txt;
      if (k < 1) requestAnimationFrame(step); else b.classList.add('fx-pop');
    };
    requestAnimationFrame(step);
  }

  /* ---------- 回馈：轻震动 + 小音效（只在使用者自己点的时候） ---------- */
  let ac = null;
  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* */ } };
  const actx = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } };
  function noise(a, dur, f0, f1, vol) {
    const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    n.buffer = b; const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(f0, a.currentTime); bp.frequency.exponentialRampToValueAtTime(f1, a.currentTime + dur);
    const g = a.createGain(); g.gain.value = vol; n.connect(bp); bp.connect(g); g.connect(a.destination); n.start();
  }
  function tone(a, f, t, dur, vol, type) {
    const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  const SFX = {
    stamp() { const a = actx(); if (!a) return; const o = tone(a, 150, a.currentTime, 0.18, 0.35); o.frequency.exponentialRampToValueAtTime(55, a.currentTime + 0.15); noise(a, 0.06, 1800, 600, 0.12); },
    tear() { const a = actx(); if (!a) return; noise(a, 0.32, 600, 4200, 0.22); },
    pluck() { const a = actx(); if (!a) return; tone(a, 880 + Math.random() * 300, a.currentTime, 0.25, 0.08, 'triangle'); },
    pop() { const a = actx(); if (!a) return; const t = a.currentTime; [523, 659, 784].forEach((f, i) => tone(a, f, t + i * 0.07, 0.2, 0.07, 'triangle')); },
    tap() { const a = actx(); if (!a) return; tone(a, 1400, a.currentTime, 0.05, 0.04); }
  };
  LGM.sfx = SFX; LGM.buzz = buzz;

  /* ---------- B1 和弦（英文版首页） ---------- */
  const NOTE = { C: [261.63, 329.63, 392.0, 523.25], G: [196.0, 246.94, 293.66, 392.0], Am: [220.0, 261.63, 329.63, 440.0], F: [174.61, 220.0, 261.63, 349.23] };
  function strum(ch) {
    try {
      if (!actx()) return;
      const now = ac.currentTime, out = ac.createGain(); out.gain.value = 0.18; out.connect(ac.destination);
      NOTE[ch].forEach((f, i) => {
        const t = now + i * 0.035, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.6, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
        const g2 = ac.createGain(); g2.gain.value = 0.15;
        o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
        o.start(t); o2.start(t); o.stop(t + 1.9); o2.stop(t + 1.9);
      });
    } catch (e) { /* 没有声音也不影响页面 */ }
  }
  function chords(app) {
    app.querySelectorAll('.fx-chord').forEach((b) => b.addEventListener('click', () => {
      strum(b.dataset.c); buzz(8); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
      const n = document.createElement('span'); n.className = 'fx-note'; n.textContent = ['♪', '♫', '♩', '♬'][Math.random() * 4 | 0];
      n.style.left = (b.offsetLeft + b.offsetWidth / 2) + 'px'; b.parentElement.appendChild(n); setTimeout(() => n.remove(), 1200);
    }));
  }

  /* 点下去那个位置的底色是深还是浅（印章要换颜色） */
  function isDarkAt(x, y) {
    let el = document.elementFromPoint(x, y);
    while (el && el !== document.documentElement) {
      const c = getComputedStyle(el).backgroundColor, m = c.match(/[\d.]+/g);
      if (m && (m.length < 4 || +m[3] > 0.5)) { const [r, g, b] = m.map(Number); return (0.299 * r + 0.587 * g + 0.114 * b) < 110; }
      el = el.parentElement;
    }
    return false;
  }

  /* ---------- B2 盖印章（中文版） ---------- */
  let stampMode = false;
  function stamps() {
    if (document.body.dataset.fxStamp) return; document.body.dataset.fxStamp = '1';
    const hint = document.createElement('div'); hint.className = 'fx-stamp-hint'; hint.textContent = ZH() ? '盖印模式：在页面任意处点一下盖章 · 再点印章或按 Esc 结束' : 'Stamp mode: tap anywhere to stamp · tap the seal or press Esc to stop';
    document.body.appendChild(hint);
    const set = (on) => { stampMode = on; document.body.classList.toggle('fx-stamping', on); };
    document.addEventListener('click', (e) => {
      if (!document.documentElement.dataset.theme || document.documentElement.dataset.theme !== 'moyun') return;
      const seal = e.target.closest('.mo-seal');
      if (seal) { e.preventDefault(); e.stopPropagation(); set(!stampMode); buzz(10); SFX.tap(); seal.classList.remove('fx-thump'); void seal.offsetWidth; seal.classList.add('fx-thump'); return; }
      if (!stampMode) return;
      if (e.target.closest('a,button,input,summary,.dv-seat')) return;
      e.preventDefault();
      const all = document.querySelectorAll('.fx-stamp'); if (all.length >= 40) all[0].remove();
      const s = document.createElement('span'); s.className = 'fx-stamp'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = ['小草<br>颂印', '小草<br>颂印', '原创', '好歌'][Math.random() * 4 | 0];
      if (isDarkAt(e.clientX, e.clientY)) s.classList.add('on-dark');
      SFX.stamp(); buzz(14);
      s.style.left = e.pageX + 'px'; s.style.top = e.pageY + 'px'; s.style.setProperty('--r', (Math.random() * 30 - 15).toFixed(1) + 'deg');
      document.body.appendChild(s);
    }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && stampMode) set(false); });
  }

  /* ---------- B3 撕票根 ---------- */
  function tear(app, mo) {
    const stub = app.querySelector(mo ? '.mo-gig-date' : '.gig-stub'); if (!stub || stub.dataset.tear) return;
    stub.dataset.tear = '1'; stub.classList.add('fx-tearable');
    const ticket = stub.closest(mo ? '.mo-gig' : '.gig');
    const ics = ticket && ticket.querySelector('a[download$=".ics"]');
    const tip = document.createElement('span'); tip.className = 'fx-tear-tip'; tip.textContent = ZH() ? '⇢ 拖动撕下' : 'drag to tear ⇢'; stub.appendChild(tip);
    const panel = document.createElement('div'); panel.className = 'fx-torn';
    panel.innerHTML = ZH() ? `<b>到时见！</b><span>票根已撕下，记得来。</span>${ics ? `<a class="btn sm" href="${ics.getAttribute('href')}" download="${ics.getAttribute('download')}">加入行事历</a>` : ''}<button type="button" class="fx-reattach">↺ 贴回去</button>`
      : `<b>See you there!</b><span>Stub torn — don't forget to come.</span>${ics ? `<a class="btn sm" href="${ics.getAttribute('href')}" download="${ics.getAttribute('download')}">Add to calendar</a>` : ''}<button type="button" class="fx-reattach">↺ stick it back</button>`;
    stub.parentElement.appendChild(panel);
    let st = null;
    const done = () => { panel.style.minHeight = stub.offsetHeight + 'px'; SFX.tear(); buzz([12, 30, 20]); stub.classList.add('fx-gone'); ticket.classList.add('fx-is-torn'); stub.style.translate = ''; stub.style.rotate = ''; };
    stub.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button')) return; st = { x: e.clientX, y: e.clientY }; stub.setPointerCapture(e.pointerId); stub.classList.add('fx-drag'); });
    stub.addEventListener('pointermove', (e) => { if (!st) return; const dx = Math.max(0, e.clientX - st.x), dy = e.clientY - st.y; stub.style.translate = `${dx}px ${dy * 0.4}px`; stub.style.rotate = `${Math.min(18, dx / 8)}deg`; });
    const up = (e) => { if (!st) return; const dx = e.clientX - st.x; st = null; stub.classList.remove('fx-drag'); if (dx > 90) done(); else { stub.style.translate = ''; stub.style.rotate = ''; } };
    stub.addEventListener('pointerup', up); stub.addEventListener('pointercancel', up);
    stub.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done(); } });
    stub.tabIndex = 0; stub.setAttribute('role', 'button'); stub.setAttribute('aria-label', ZH() ? '撕下票根' : 'Tear off the stub');
    panel.querySelector('.fx-reattach').addEventListener('click', () => { stub.classList.remove('fx-gone'); ticket.classList.remove('fx-is-torn'); });
  }

  /* ---------- B4 照片灯箱 ---------- */
  function lightbox(mo) {
    if (document.body.dataset.fxLb) return; document.body.dataset.fxLb = '1';
    const box = document.createElement('div'); box.className = 'fx-lb'; box.hidden = true;
    box.innerHTML = '<div class="fx-lb-card" role="dialog" aria-modal="true"><button type="button" class="fx-lb-x" aria-label="Close">×</button><img alt=""><div class="fx-lb-cap"></div><a class="btn sm fx-lb-go" target="_blank" rel="noopener"></a></div>';
    document.body.appendChild(box);
    const close = () => { box.classList.remove('open'); setTimeout(() => { box.hidden = true; }, 250); };
    box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.fx-lb-x')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      const a = e.target.closest('.frame, .mo-pic'); if (!a) return;
      const img = a.querySelector('img'); if (!img) return;
      e.preventDefault();
      const isMo = document.documentElement.dataset.theme === 'moyun';
      box.classList.toggle('mo', isMo);
      box.querySelector('img').src = img.src; box.querySelector('img').alt = img.alt;
      const cap = a.querySelector('.cap'), date = a.querySelector('small, .cap .d');
      box.querySelector('.fx-lb-cap').innerHTML = `<b></b><span></span>`;
      box.querySelector('.fx-lb-cap b').textContent = (cap ? cap.childNodes[0].textContent : img.alt).trim();
      box.querySelector('.fx-lb-cap span').textContent = date ? date.textContent : '';
      const go = box.querySelector('.fx-lb-go'), href = a.getAttribute('href');
      go.hidden = !href; if (href) { go.href = href; go.textContent = /^https?:/.test(href) ? (ZH() ? '看贴文 →' : 'View post →') : (ZH() ? '看活动 →' : 'See events →'); go.target = /^https?:/.test(href) ? '_blank' : ''; }
      box.hidden = false; buzz(6); requestAnimationFrame(() => box.classList.add('open'));
    });
  }

  /* ---------- C1 卡片立体倾斜 ---------- */
  function tilt(app) {
    if (!FINE() || RM()) return;
    app.querySelectorAll('a.stub, .cp-song, .mo-pic').forEach((c) => { // 只有能点的卡片会倾斜
      if (c.dataset.tilt) return; c.dataset.tilt = '1';
      c.addEventListener('pointermove', (e) => {
        if (c.classList.contains('is-playing') || e.pointerType !== 'mouse') { c.style.transform = ''; return; }
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(800px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateY(-4px)`;
        c.style.setProperty('--gx', (x + 0.5) * 100 + '%'); c.style.setProperty('--gy', (y + 0.5) * 100 + '%');
        c.classList.add('fx-tilt');
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; c.classList.remove('fx-tilt'); });
    });
  }

  /* ---------- C2 首页视差 ---------- */
  function parallax(app) {
    if (!FINE() || RM()) return;
    const hero = app.querySelector('.cp-hero, .mh'); if (!hero || hero.dataset.px) return; hero.dataset.px = '1';
    const layers = [...hero.querySelectorAll('.cp-photo, .nb-sticky, .mh-photo, .mh-cao, .mo-seal')];
    const depth = (el) => el.matches('.nb-sticky, .mo-seal') ? 22 : el.matches('.cp-photo, .mh-photo') ? -10 : el.matches('.mh-cao') ? 16 : -5;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach((l) => { const k = depth(l); l.style.translate = `${(x * k).toFixed(1)}px ${(y * k).toFixed(1)}px`; });
    });
    hero.addEventListener('pointerleave', () => layers.forEach((l) => { l.style.translate = ''; }));
  }

  /* ---------- C3 乐捐座位冒小草 / 音符 ---------- */
  function sprouts() {
    if (document.body.dataset.fxSeat) return; document.body.dataset.fxSeat = '1';
    document.addEventListener('click', (e) => {
      const seat = e.target.closest('.dv-seat.on'); if (!seat) return;
      const mo = document.documentElement.dataset.theme === 'moyun', r = seat.getBoundingClientRect();
      SFX.pluck(); buzz(8);
      for (let i = 0; i < 5; i++) {
        const p = document.createElement('span'); p.className = 'fx-spark' + (mo ? ' mo' : '');
        p.textContent = mo ? ['🌱', '🌿', '☘'][i % 3] : ['♪', '♫', '♩', '♬', '✎'][i];
        p.style.left = (r.left + r.width / 2 + scrollX) + 'px'; p.style.top = (r.top + scrollY) + 'px';
        p.style.setProperty('--dx', (Math.random() * 80 - 40).toFixed(0) + 'px'); p.style.setProperty('--dr', (Math.random() * 60 - 30).toFixed(0) + 'deg');
        p.style.animationDelay = i * 60 + 'ms';
        document.body.appendChild(p); setTimeout(() => p.remove(), 1600);
      }
    });
  }

  /* ---------- D2 页尾大字可点 ---------- */
  function bigWord() {
    const w = document.querySelector('.cp-big, .mo-ftr .cao'); if (!w || w.dataset.fx) return; w.dataset.fx = '1';
    w.innerHTML = [...w.textContent].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('');
    w.removeAttribute('aria-hidden'); w.setAttribute('role', 'button'); w.tabIndex = 0; w.setAttribute('aria-label', 'LGM');
    const go = () => { SFX.pop(); buzz(10); w.classList.remove('fx-jump'); void w.offsetWidth; w.classList.add('fx-jump'); };
    w.addEventListener('click', go); w.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }

  LGM.fun = function (app, mo) {
    try {
      document.documentElement.classList.toggle('fx-rm', RM());
      reveal(app, mo); chords(app); tear(app, mo); tilt(app); parallax(app);
      if (!booted) { booted = true; stamps(); lightbox(mo); sprouts(); }
      setTimeout(bigWord, 0);
    } catch (e) { console.warn('[LGM fun]', e); }
  };
})();
