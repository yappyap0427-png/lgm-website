/* 名字拼字形：把一群名字排进一个形状里（LGM 字样、∞ 符号……）
   LGM.nameArt(box, {
     people: [{ name, short, term }],   // short = 字形里显示的名字；name = 滑过/搜寻用的完整名字
     shape: (W) => ({ H, paint(ctx), svg }),  // 在宽 W 的画布上画出形状（实心），svg = 外框线
     pct: 0–1,         // 只填到形状的多少（从下往上，按面积）；预设 1 = 填满
     mode: 'fly' | 'fall',  // 进场：名字从四面八方飞回来 / 从上面跌进去
     spot: true,       // 聚光灯扫过
   })
   回传 { draw, search(q) }。名字太多放不下时会自动缩小字或加宽版面，保证每个名字至少出现一次。 */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  LGM.nameArt = function (box, o) {
    const people = o.people;
    let lastW = 0, seen = false;

    async function draw(force) {
      const BW = box.clientWidth;
      if (!BW || (BW === lastW && !force) || !people.length) return;
      lastW = BW;
      try { await document.fonts.load('700 100px "Space Grotesk"'); } catch (e) { /* 后备字体 */ }
      let W = Math.max(BW, o.minW || 720), fs = W < 900 ? 11 : 13, out;
      for (let i = 0; i < 16; i++) {
        out = layout(W, fs);
        if (out.count >= people.length) break;
        if (fs > 7) fs -= 1; else W = Math.round(W * 1.2);
      }
      const scale = BW / W;
      box.style.height = Math.ceil(out.H * scale) + 'px';
      box.innerHTML = `<div class="na-inner" style="width:${W}px;height:${out.H}px;transform:scale(${scale})">
        ${out.svg}<div class="na-names">${out.html}</div>
        ${o.spot ? `<div class="na-names na-spot" aria-hidden="true">${out.html}</div>` : ''}</div>`;
      if (seen || reduce) box.classList.add('in', 'done');
    }

    function layout(W, fs) {
      const shape = o.shape(W);
      const H = shape.H;
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      c.canvas.width = W; c.canvas.height = H;
      shape.paint(c);
      const px = c.getImageData(0, 0, W, H).data;
      const inside = (x, y) => px[(Math.round(y) * W + Math.round(x)) * 4 + 3] > 110;
      const line = Math.round(fs * 1.4);

      // 1. 逐行找出形状里面的横向区段
      const rows = [];
      for (let y = 0; y + line <= H; y += line) {
        const ok = (x) => inside(x, y + line * 0.15) && inside(x, y + line * 0.5) && inside(x, y + line * 0.85);
        const runs = [];
        let x = 0;
        while (x < W) {
          while (x < W && !ok(x)) x++;
          const x0 = x;
          while (x < W && ok(x)) x++;
          if (x - x0 >= fs * 2.2) runs.push({ x0, w: x - x0 });
        }
        if (runs.length) rows.push({ y, runs, area: runs.reduce((a, r) => a + r.w, 0) });
      }
      // 2. 只填到 pct：从最下面一行往上算面积
      const pct = o.pct == null ? 1 : Math.max(0, Math.min(1, o.pct));
      const total = rows.reduce((a, r) => a + r.area, 0);
      let acc = 0;
      for (let i = rows.length - 1; i >= 0; i--) { rows[i].on = acc < total * pct - 1; if (rows[i].on) acc += rows[i].area; }

      // 3. 依序放名字；一段放不下下一个名字时，往后找几个短一点的先放
      const meas = document.createElement('canvas').getContext('2d');
      meas.font = `700 ${fs}px "Noto Sans SC", sans-serif`;
      const gap = fs * 0.75;
      const order = people.slice();
      const width = (p) => meas.measureText(p.short).width + gap;
      let k = 0, html = '';
      const onRows = rows.filter((r) => r.on);
      onRows.forEach((row, ri) => {
        const fromBottom = onRows.length - 1 - ri;
        row.runs.forEach((run) => {
          let used = 0, spans = '';
          for (;;) {
            let j = -1;
            for (let t = 0; t < Math.min(10, order.length); t++) {
              const idx = (k + t) % order.length;
              if (used + width(order[idx]) - gap <= run.w) { j = idx; break; }
            }
            if (j < 0) break;
            const cur = k % order.length;
            [order[cur], order[j]] = [order[j], order[cur]];
            const p = order[cur];
            k++;
            used += width(p);
            const delay = o.mode === 'fall'
              ? fromBottom * 70 + Math.random() * 500
              : Math.random() * 1400;
            const from = o.mode === 'fall'
              ? `--x:${(Math.random() - 0.5) * 60}px;--y:${-(row.y + 120 + Math.random() * 200)}px;--r:${(Math.random() - 0.5) * 50}deg`
              : `--x:${(Math.random() - 0.5) * W * 0.9}px;--y:${(Math.random() - 0.5) * H * 1.6}px;--r:${(Math.random() - 0.5) * 30}deg`;
            spans += `<span data-t="${LGM.esc(p.term)}" title="${LGM.esc(p.name + (p.term ? ' · ' + LGM.termName(p.term) : ''))}" style="--d:${Math.round(delay)}ms;${from}">${LGM.esc(p.short)}</span>`;
          }
          if (spans) html += `<div style="left:${run.x0}px;top:${row.y}px;height:${line}px;font-size:${fs}px;line-height:${line}px">${spans}</div>`;
        });
      });
      // 水位线（只填一部分时）
      const firstOn = onRows[0];
      const level = pct < 1 && firstOn ? `<div class="na-level" style="top:${firstOn.y}px"></div>` : '';
      return { H, html: html + level, count: k, svg: shape.svg || '' };
    }

    // 进场：滑到才播一次
    if (!reduce && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        seen = true; io.disconnect();
        box.classList.add('in');
        setTimeout(() => box.classList.add('done'), o.mode === 'fall' ? 4200 : 2600);
      }, { threshold: 0.3 });
      io.observe(box);
    } else { seen = true; }

    // 滑过一个名字：同一届的人一起亮
    box.addEventListener('mouseover', (e) => {
      const sp = e.target.closest('.na-names:not(.na-spot) span');
      box.querySelectorAll('span.lit').forEach((x) => x.classList.remove('lit'));
      box.classList.toggle('focus', !!sp && !!sp.dataset.t);
      if (sp && sp.dataset.t) box.querySelectorAll(`.na-names:not(.na-spot) span[data-t="${CSS.escape(sp.dataset.t)}"]`).forEach((x) => x.classList.add('lit'));
    });
    box.addEventListener('mouseleave', () => { box.classList.remove('focus'); box.querySelectorAll('span.lit').forEach((x) => x.classList.remove('lit')); });

    function search(q) {
      q = (q || '').trim().toLowerCase();
      box.classList.toggle('searching', !!q);
      box.querySelectorAll('.na-names:not(.na-spot) span').forEach((sp) => sp.classList.toggle('hit', !!q && sp.title.toLowerCase().includes(q)));
    }

    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => draw(), 200); });
    return { draw, search };
  };

  /* ---------- 形状 ---------- */
  const font = (px) => `700 ${px}px "Space Grotesk", Impact, sans-serif`;
  const LINE = 'rgba(244,236,220,.22)';

  // 文字（例：LGM）
  LGM.shapeText = (text) => (W) => {
    const c = document.createElement('canvas').getContext('2d');
    c.font = font(100);
    const m1 = c.measureText(text);
    const size = 100 * (W * 0.98) / (m1.actualBoundingBoxRight + m1.actualBoundingBoxLeft);
    c.font = font(size);
    const m = c.measureText(text);
    const H = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 6;
    const x = m.actualBoundingBoxLeft + (W - m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y = m.actualBoundingBoxAscent + 3;
    return {
      H,
      paint: (ctx) => { ctx.font = font(size); ctx.fillText(text, x, y); },
      svg: `<svg width="${W}" height="${H}" aria-hidden="true"><text x="${x}" y="${y}" font-family="Space Grotesk, Impact, sans-serif" font-weight="700" font-size="${size}" fill="none" stroke="${LINE}" stroke-width="1.2">${LGM.esc(text)}</text></svg>`
    };
  };

  // ∞（双纽线做成粗带子）
  LGM.shapeInfinity = (W) => {
    const T = W * 0.15, a = (W - T) / 2 * 0.985;
    const H = Math.ceil(a * 0.7072 + T + 8), cx = W / 2, cy = H / 2;
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const t = (i / 240) * Math.PI * 2, s = Math.sin(t), d = 1 + s * s;
      pts.push([cx + a * Math.cos(t) / d, cy + a * s * Math.cos(t) / d]);
    }
    const dpath = 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
    return {
      H,
      paint: (ctx) => { ctx.lineWidth = T; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(new Path2D(dpath)); },
      svg: `<svg width="${W}" height="${H}" aria-hidden="true">
        <path d="${dpath}" fill="none" stroke="${LINE}" stroke-width="${T + 2}" stroke-linejoin="round"/>
        <path d="${dpath}" fill="none" stroke="var(--stage)" stroke-width="${T - 1.5}" stroke-linejoin="round"/></svg>`
    };
  };
})();

/* 乐捐 ∞ 区块：赞助页、届档案页共用
   LGM.donorBlock(el, d, { term, cta }) —— term 默认本届；本届用 settings 的 donation_progress 决定填多少，往届一律填满 */
(function () {
  const anon = (n) => !n || /^(匿名|anonymous)$/i.test(String(n).trim());
  LGM.donorBlock = function (el, d, opt) {
    const s = d.settings, cur = String(s.current_term || '');
    const term = String((opt && opt.term) || cur);
    const rows = LGM.live(d.donors).filter((r) => String(r['届数'] || '') === term && (r['名字'] || r['届数']));
    const isCur = term === cur;
    const raw = isCur ? String(s.donation_progress || '').replace('%', '').trim() : '';
    const pct = raw === '' ? 1 : Math.max(0, Math.min(100, parseFloat(raw) || 0)) / 100;
    const cta = opt && opt.cta;
    if (!rows.length && !cta) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const tRow = (d.terms || []).find((r) => String(r['届数']) === term) || {};
    const title = LGM.pick(tRow, '主题') || (isCur ? LGM.setting(d, 'concert_title') : '');
    const people = rows.map((r) => { const n = anon(r['名字']) ? LGM.t('ab.anon') : String(r['名字']).trim(); return { name: n, short: n, term: '' }; });
    const waNum = String(s.sponsor_whatsapp || '').replace(/\D/g, '');
    const waMsg = LGM.setting(d, 'donation_wa_message');
    const donation = LGM.setting(d, 'donation');
    el.innerHTML = `<div class="wrap">
      <div class="stage-kicker">${LGM.esc(LGM.f('ab.donorKicker', { n: term }) + (title ? ' · ' + title : ''))}</div>
      <h2 class="stage-title">${LGM.t(cta ? 'p.donate' : 'ab.donors')}</h2>
      <div class="donor-head">
        <p class="stage-sub">${LGM.esc(cta && donation ? donation : LGM.t(pct < 1 ? 'ab.donorsSubOpen' : 'ab.donorsSub'))}</p>
        ${raw !== '' ? `<div class="donor-pct"><b>${Math.round(pct * 100)}%</b><span>${LGM.t(pct < 1 ? 'ab.raised' : 'ab.raisedDone')}</span></div>` : ''}
      </div>
      ${cta ? `<div class="donor-cta">
        ${waNum ? `<a class="btn yellow" style="--r:-2deg" href="https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener">${LGM.t('p.donateBtn')}</a>` : ''}
        ${s.donation_qr ? `<div class="qr">${LGM.imgTag(s.donation_qr, 'QR', '')}</div>` : ''}</div>` : ''}
      ${people.length ? `<div class="na dv" role="group" aria-label="${LGM.esc(LGM.t('ab.donors'))}"></div>
        <details class="stage-list"><summary>${LGM.t('ab.allDonors')} (${people.length})</summary><p>${people.map((p) => LGM.esc(p.name)).join('、')}</p></details>` : ''}
    </div>`;
    if (people.length) LGM.donorViews(el.querySelector('.na'), people, pct);
  };

  /* 首页小横幅：筹款中才出现 */
  LGM.fundBar = function (el, d) {
    const s = d.settings;
    const raw = String(s.donation_progress || '').replace('%', '').trim();
    const pct = Math.max(0, Math.min(100, parseFloat(raw) || 0));
    if (raw === '' || pct >= 100) { el.innerHTML = ''; return; }
    const title = LGM.setting(d, 'concert_title');
    el.innerHTML = `<a class="fund-bar wrap" href="partners.html#donate">
      <span class="fb-inf" aria-hidden="true">∞</span>
      <span class="fb-text"><b>${LGM.esc(LGM.f('fund.title', { n: s.current_term || '' }) + (title ? '《' + title + '》' : ''))}</b>${LGM.esc(LGM.f('fund.body', { p: Math.round(pct) }))}</span>
      <span class="fb-meter" aria-hidden="true"><i style="width:${pct}%"></i></span>
      <span class="fb-go">${LGM.t('fund.go')}</span></a>`;
  };
})();

/* 历届小草：每个名字是一株草，按届数从左（最早）长到右（最新），会随风摇、滑鼠经过会被「吹开」
   LGM.grassField(box, people, { onFocus(term, count) }) → { draw, search } */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);

  LGM.grassField = function (box, people, opt) {
    opt = opt || {};
    let blades = [], lastW = 0;
    const scroller = box.parentElement;
    const list = people.slice().sort((a, b) => (+a.term || 0) - (+b.term || 0));

    function draw(force) {
      const BW = scroller.clientWidth;
      if (!BW || (BW === lastW && !force)) return;
      lastW = BW;
      const n = list.length, mobile = BW < 640;
      const H = mobile ? 300 : 380;
      const step = mobile ? 9 : 8;                         // 每株草平均占的宽度
      const W = Math.max(BW, n * step + 80);
      const span = Math.min(W - 80, Math.max(n * 46, 0));  // 人少时集中在中间，不要散得太开
      const left = (W - span) / 2;
      const fs = mobile ? [9, 11, 13] : [10, 12, 15];
      let html = '', axis = '', lastTerm = null;
      blades = [];
      list.forEach((p, i) => {
        const x = left + (n === 1 ? span / 2 : (i / (n - 1 || 1)) * span) + rnd(-3, 3);
        const L = Math.random() < 0.3 ? 0 : Math.random() < 0.55 ? 1 : 2;   // 0 = 远、1 = 中、2 = 近
        const bottom = [70, 40, 10][L] + rnd(0, 18);
        const stem = rnd(H * 0.08, H * (L === 2 ? 0.5 : L === 1 ? 0.38 : 0.28));
        blades.push(x);
        html += `<span class="blade l${L}" data-t="${LGM.esc(p.term)}" title="${LGM.esc(p.name + (p.term ? ' · ' + LGM.termName(p.term) : ''))}"
          style="left:${x.toFixed(0)}px;bottom:${bottom.toFixed(0)}px;--g:${(rnd(0, 1600) + i * 0.4).toFixed(0)}ms">
          <span class="sway" style="--sw:${rnd(3.2, 6.5).toFixed(2)}s;--sd:-${rnd(0, 6).toFixed(2)}s;--amp:${rnd(2, L === 2 ? 6 : 4).toFixed(1)}deg">
            <em style="font-size:${fs[L]}px">${LGM.esc(p.short)}</em><i style="height:${stem.toFixed(0)}px"></i></span></span>`;
        if (p.term && p.term !== lastTerm) { axis += `<span class="gf-tick" style="left:${x.toFixed(0)}px">${LGM.esc(p.term)}</span>`; lastTerm = p.term; }
      });
      let flies = '';
      for (let i = 0; i < (mobile ? 10 : 18); i++) flies += `<b class="fly" style="left:${rnd(0, W).toFixed(0)}px;bottom:${rnd(40, H - 40).toFixed(0)}px;--fd:${rnd(5, 11).toFixed(1)}s;--fx:${rnd(-60, 60).toFixed(0)}px;--fy:${rnd(-50, 30).toFixed(0)}px;animation-delay:-${rnd(0, 10).toFixed(1)}s"></b>`;
      box.style.width = W + 'px';
      box.style.height = H + 'px';
      box.innerHTML = flies + html + `<div class="gf-axis">${axis}</div>`;
      if (reduce || seen) box.classList.add('in', 'done');
      // 人多到要横向滑：先滑到最右边（最新一届）
      if (W > BW) scroller.scrollLeft = W;
    }

    let seen = false;
    if (!reduce && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        seen = true; io.disconnect();
        box.classList.add('in');
        setTimeout(() => box.classList.add('done'), 2600);
      }, { threshold: 0.25 });
      io.observe(box);
    } else seen = true;

    // 滑鼠像风：附近的草往反方向倒
    let raf = 0, mx = null;
    box.addEventListener('pointermove', (e) => {
      const r = box.getBoundingClientRect();
      mx = e.clientX - r.left;
      if (!raf) raf = requestAnimationFrame(wind);
    });
    box.addEventListener('pointerleave', () => { mx = null; if (!raf) raf = requestAnimationFrame(wind); });
    function wind() {
      raf = 0;
      box.querySelectorAll('.blade').forEach((el, i) => {
        const dx = mx == null ? 999 : blades[i] - mx;
        const push = Math.abs(dx) < 110 ? Math.sign(dx) * (1 - Math.abs(dx) / 110) * 16 : 0;
        el.style.setProperty('--push', push.toFixed(1) + 'deg');
      });
    }

    // 滑过一株草：同一届一起亮
    box.addEventListener('mouseover', (e) => {
      const b = e.target.closest('.blade');
      box.querySelectorAll('.blade.lit').forEach((x) => x.classList.remove('lit'));
      box.classList.toggle('focus', !!(b && b.dataset.t));
      if (b && b.dataset.t) {
        const same = box.querySelectorAll(`.blade[data-t="${CSS.escape(b.dataset.t)}"]`);
        same.forEach((x) => x.classList.add('lit'));
        opt.onFocus && opt.onFocus(b.dataset.t, same.length, b.title.split(' · ')[0]);
      }
    });
    box.addEventListener('mouseleave', () => { box.classList.remove('focus'); box.querySelectorAll('.blade.lit').forEach((x) => x.classList.remove('lit')); opt.onFocus && opt.onFocus(null); });

    function search(q) {
      q = (q || '').trim().toLowerCase();
      box.classList.toggle('searching', !!q);
      let first = null;
      box.querySelectorAll('.blade').forEach((b) => {
        const hit = !!q && b.title.toLowerCase().includes(q);
        b.classList.toggle('hit', hit);
        if (hit && !first) first = b;
      });
      if (first) scroller.scrollTo({ left: first.offsetLeft - scroller.clientWidth / 2, behavior: 'smooth' });
      return box.querySelectorAll('.blade.hit').length;
    }

    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => draw(), 200); });
    return { draw, search };
  };
})();

/* 乐捐「存钱罐」：名字一个一个从上面掉进 ∞ 里，不规则地堆起来，堆到筹款的百分比
   LGM.piggy(box, people, pct)  —— people: [{name}]，pct: 0~1
   电脑：横的 ∞；手机：竖的 ∞（上下两个圈，先装满下面的圈） */
(function () {
  const FONT = (f) => `700 ${f}px 'Noto Serif SC','Noto Sans SC',sans-serif`;
  LGM.piggy = function (box, people, pct) {
    let lastW = 0;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function geo(W) {
      const pad = 6;
      if (W >= 900) { // 横 ∞：(x²+y²)² = a²(x²−y²)
        const a = W * 0.49, H = Math.ceil(a * 0.7072) + pad * 2;
        const ym = (x) => { const u = (-(2 * x * x + a * a) + Math.sqrt(a ** 4 + 8 * a * a * x * x)) / 2; return u > 0 ? Math.sqrt(u) : 0; };
        const pt = (t) => { const s = Math.sin(t), d = 1 + s * s; return [a * Math.cos(t) / d, a * s * Math.cos(t) / d]; };
        return { H, area: a * a, pt, bins: [{ bot: ym, topB: (x) => -ym(x) }] };
      }
      // 竖 ∞：(x²+y²)² = a²(y²−x²)，横向拉宽 sx 倍
      const a = Math.min(300, Math.max(220, W * 0.72)), sx = (W - 10) / (0.7072 * a), H = Math.ceil(2 * a) + pad * 2;
      const vv = (x) => { const xs = x / sx, dsc = a ** 4 - 8 * a * a * xs * xs; if (dsc < 0) return null; const q = Math.sqrt(dsc); return [Math.max(0, (a * a - 2 * xs * xs - q) / 2), (a * a - 2 * xs * xs + q) / 2]; };
      const pt = (t) => { const s = Math.sin(t), d = 1 + s * s; return [sx * a * s * Math.cos(t) / d, a * Math.cos(t) / d]; };
      return { H, area: a * a * sx, pt, bins: [
        { bot: (x) => { const v = vv(x); return v ? Math.sqrt(v[1]) : -Infinity; }, topB: (x) => { const v = vv(x); return v ? Math.sqrt(v[0]) : Infinity; } },
        { bot: (x) => { const v = vv(x); return v ? -Math.sqrt(v[0]) : -Infinity; }, topB: (x) => { const v = vv(x); return v ? -Math.sqrt(v[1]) : Infinity; } }] };
    }
    function build(animate) {
      const W = Math.max(300, Math.round(box.clientWidth));
      if (W === lastW && !animate) return; lastW = W;
      const g = geo(W), cx = W / 2, cy = g.H / 2;
      const pts = []; for (let i = 0; i <= 280; i++) pts.push(g.pt((i / 280) * Math.PI * 2));
      const dpath = 'M' + pts.map((p) => (cx + p[0]).toFixed(1) + ' ' + (cy + p[1]).toFixed(1)).join('L') + 'Z';
      const c = document.createElement('canvas').getContext('2d');
      c.font = FONT(100); const k = people.map((p) => c.measureText(p.name).width / 100 + 0.7);
      const target = Math.max(0.08, pct) * g.area * 0.62;
      // 预先算好每一列的上下界
      const B = g.bins.map((b) => { const bot = new Float32Array(W + 1), tb = new Float32Array(W + 1); for (let x = 0; x <= W; x++) { bot[x] = b.bot(x - cx); tb[x] = b.topB(x - cx); } return { bot, tb }; });
      let f = Math.max(W < 900 ? 9 : 7, Math.min(22, Math.sqrt(target / (1.25 * k.reduce((x, y) => x + y, 0)))));
      let lh, placed, seed;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let round = 0; round < 9; round++) {
        lh = f * 1.25; seed = 7; placed = [];
        const tops = B.map((b) => Float32Array.from(b.bot, (v) => v - 1));
        people.forEach((p, i) => {
          const w = Math.ceil(k[i] * f);
          for (let bi = 0; bi < B.length; bi++) {
            const { bot, tb } = B[bi], top = tops[bi];
            let best = null;
            for (let tries = 0, ok = 0; tries < 70 && ok < 5; tries++) {
              const x0 = Math.floor(rnd() * (W - w - 4)) + 2;
              let land = Infinity; for (let x = x0; x <= x0 + w; x++) land = Math.min(land, top[x]);
              const yTop = land - lh;
              let inside = isFinite(land);
              for (let x = x0; inside && x <= x0 + w; x += 2) inside = bot[x] > tb[x] && yTop > tb[x] + 1 && land <= bot[x] + 0.5;
              if (inside) { ok++; if (!best || yTop > best.y) best = { x: x0, y: yTop, w }; }
            }
            if (best) { for (let x = best.x; x <= best.x + best.w; x++) top[x] = best.y; placed.push({ ...best, name: p.name, r: (rnd() - 0.5) * 8, hue: rnd() }); return; }
          }
        });
        if (placed.length >= people.length || f <= 6) break;
        f *= 0.9;
      }
      box.style.height = g.H + 'px';
      box.innerHTML = `<svg class="pg-line" width="${W}" height="${g.H}" aria-hidden="true"><path d="${dpath}"/></svg>
        <div class="pg-names" style="font:${FONT(f.toFixed(1))}">${placed.map((q, j) => `<span class="${q.hue < 0.18 ? 'h1' : q.hue < 0.34 ? 'h2' : ''}" style="left:${q.x}px;top:${(q.y + cy).toFixed(1)}px;--r:${q.r.toFixed(1)}deg;--d:${animate && !reduce ? (j * 70) : 0}ms;--fall:${-(q.y + cy + lh * 2).toFixed(0)}px">${LGM.esc(q.name)}</span>`).join('')}</div>`;
      if (!animate || reduce) box.classList.add('in');
    }
    const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    build(true); box.classList.remove('in');
    ready.then(() => { if (box.classList.contains('in')) return; lastW = 0; build(true); box.classList.remove('in'); });
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); requestAnimationFrame(() => box.classList.add('in')); } }, { threshold: 0.2 });
    io.observe(box);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(box.clientWidth - lastW) > 30) { build(false); box.classList.add('in'); } }, 250); });
  };
})();

/* 乐捐的四种看法 + 原本的 ∞：座位 · 乐谱 · 小草 · 印章 · 存钱罐
   LGM.donorViews(box, people, pct) —— 上面一排切换钮，记住访客上次选的 */
(function () {
  const esc = (x) => LGM.esc(x);
  const zh = () => LGM.lang !== 'en';
  const KEY = 'lgm-donor-view';
  const hash = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

  // 1 座位图：舞台在上，一排一排弧形座位；坐满几成＝筹到几成
  function seats(stage, people, total) {
    const W = Math.max(300, stage.clientWidth), mobile = W < 640;
    const rows = []; let left = total, n = mobile ? 8 : 14;
    while (left > 0) { const k = Math.min(left, n); rows.push(k); left -= k; n += mobile ? 2 : 3; }
    const sz = mobile ? 15 : 18, gap = mobile ? 4 : 6, rowH = sz + (mobile ? 9 : 12);
    const maxRow = Math.max(...rows), H = 70 + rows.length * rowH + 10;
    let i = 0, html = '';
    rows.forEach((k, r) => {
      const rowW = k * (sz + gap), x0 = (W - rowW) / 2, curve = mobile ? 10 : 18;
      for (let c = 0; c < k; c++) {
        const t = k > 1 ? c / (k - 1) * 2 - 1 : 0, x = x0 + c * (sz + gap), y = 64 + r * rowH - (1 - t * t) * curve * (r / rows.length) + curve * 0;
        const p = people[i];
        html += `<button type="button" class="dv-seat${p ? ' on' : ''}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${sz}px;height:${sz}px;--d:${p ? i * 28 : 0}ms" ${p ? `data-n="${esc(p.name)}" aria-label="${esc(p.name)}"` : 'tabindex="-1" aria-hidden="true"'}></button>`;
        i++;
      }
    });
    stage.style.height = H + 'px';
    stage.innerHTML = `<div class="dv-stage">${zh() ? '舞 台' : 'STAGE'}</div>${html}`;
    void maxRow;
  }

  // 2 乐谱（简谱）：每个名字一颗音符，空的是休止符 0；可以按播放
  function score(stage, people, total) {
    const notes = [];
    for (let i = 0; i < total; i++) { const p = people[i]; notes.push(p ? { n: (hash(p.name) % 7) + 1, oct: hash(p.name + 'o') % 5 === 0 ? 1 : 0, name: p.name } : null); }
    const filled = notes.filter(Boolean), bars = [];
    for (let i = 0; i < filled.length; i += 4) bars.push(filled.slice(i, i + 4).concat(Array(Math.max(0, 4 - filled.slice(i, i + 4).length)).fill(null)));
    const restBars = Math.max(0, Math.ceil((total - people.length) / 4) - (bars.length && bars[bars.length - 1].includes(null) ? 1 : 0));
    stage.style.height = '';
    stage.innerHTML = `<div class="dv-score-head"><button type="button" class="dv-play">▶ ${zh() ? '弹出这首乐捐曲' : 'Play the donors’ tune'}</button><span>1=C 4/4 · ♩=132</span></div>
      <div class="dv-score">${bars.map((b) => `<div class="dv-bar">${b.map((x, j) => x ? `<span class="dv-note on" data-n="${esc(x.name)}" data-p="${x.n + x.oct * 7}" style="--d:${0}ms"><b>${x.n}${x.oct ? '<i>·</i>' : ''}</b><small>${esc(x.name)}</small></span>` : `<span class="dv-note"><b>0</b><small>&nbsp;</small></span>`).join('')}</div>`).join('')}${restBars ? `<div class="dv-bar dv-rest"><span class="dv-note"><b>${'0 '.repeat(4).trim()}</b><small>${zh() ? `还差 ${restBars} 小节` : `${restBars} bars to go`}</small></span></div>` : ''}<span class="dv-end">‖</span></div>`;
    const btn = stage.querySelector('.dv-play');
    let playing = null;
    btn.addEventListener('click', () => {
      if (playing) { playing.stop(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ac = new AC(), els = [...stage.querySelectorAll('.dv-note.on')];
      const scale = [0, 2, 4, 5, 7, 9, 11]; const freq = (p) => 261.63 * Math.pow(2, (scale[(p - 1) % 7] + 12 * Math.floor((p - 1) / 7)) / 12);
      const beat = 60 / 132; let t0 = ac.currentTime + 0.1, timers = [];
      els.forEach((el, k) => {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = freq(+el.dataset.p);
        const t = t0 + k * beat; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + beat * 0.95);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + beat);
        timers.push(setTimeout(() => { stage.querySelectorAll('.dv-note.now').forEach((x) => x.classList.remove('now')); el.classList.add('now'); }, (t - ac.currentTime) * 1000));
      });
      const stop = () => { timers.forEach(clearTimeout); ac.close(); stage.querySelectorAll('.dv-note.now').forEach((x) => x.classList.remove('now')); btn.textContent = `▶ ${zh() ? '弹出这首乐捐曲' : 'Play the donors’ tune'}`; playing = null; };
      timers.push(setTimeout(stop, els.length * beat * 1000 + 600));
      playing = { stop }; btn.textContent = `■ ${zh() ? '停止' : 'Stop'}`;
    });
  }

  // 3 一人一株草：草越密筹得越多，会随风摇
  function grass(stage, people, total) {
    const W = Math.max(300, stage.clientWidth), H = W < 640 ? 200 : 240;
    let html = '';
    // 乐捐者平均撒在整片草地上（固定的乱序，每次都一样）
    const slot = Array.from({ length: total }, (_, i) => i); let sd = 12345;
    for (let i = total - 1; i > 0; i--) { sd = (sd * 16807) % 2147483647; const j = sd % (i + 1); [slot[i], slot[j]] = [slot[j], slot[i]]; }
    const who = new Array(total).fill(null); people.forEach((p, k) => { who[slot[k]] = { p, k }; });
    for (let i = 0; i < total; i++) {
      const p = who[i] && who[i].p, h0 = hash((p ? p.name : 'x') + i);
      const x = ((i + 0.5) / total) * (W - 20) + 10 + ((h0 % 7) - 3), h = p ? 70 + (h0 % 110) * (H - 90) / 110 : 14 + (h0 % 10);
      const bend = ((h0 >> 3) % 14) - 7;
      html += `<span class="dv-blade${p ? ' on' : ''}" style="left:${x.toFixed(1)}px;height:${h.toFixed(0)}px;--b:${bend}deg;--sw:${(2.4 + (h0 % 20) / 10).toFixed(1)}s;--d:${p ? who[i].k * 30 : 0}ms" ${p ? `data-n="${esc(p.name)}" tabindex="0" aria-label="${esc(p.name)}"` : 'aria-hidden="true"'}></span>`;
    }
    stage.style.height = H + 'px';
    stage.innerHTML = `<div class="dv-ground"></div>${html}`;
  }

  // 4 印章册：每个名字是一枚朱红印章，一枚一枚盖上去
  function seals(stage, people, total) {
    stage.style.height = '';
    const W = Math.max(300, stage.clientWidth), per = Math.max(3, Math.floor((W + 12) / ((W < 640 ? 64 : 78) + 12)));
    const rem = total - people.length, showEmpty = Math.min(rem, (per - (people.length % per)) % per + per);
    stage.innerHTML = `<div class="dv-seals">${Array.from({ length: people.length + showEmpty }, (_, i) => { const p = people[i]; const r = (hash((p ? p.name : '') + i) % 12) - 6;
      return p ? `<span class="dv-seal on" style="--r:${r}deg;--d:${i * 45}ms" title="${esc(p.name)}"><b style="font-size:${p.name.length > 14 ? 10 : p.name.length > 8 ? 12 : p.name.length > 4 ? 14 : 17}px">${esc(p.name)}</b></span>` : `<span class="dv-seal" style="--r:${r}deg" aria-hidden="true"></span>`; }).join('')}</div>${rem > showEmpty ? `<div class="dv-more">${zh() ? `还有 ${rem} 个空位，等你来盖章` : `${rem} more spaces waiting for your stamp`}</div>` : ''}`;
  }

  LGM.donorViews = function (box, people, pct) {
    const total = pct >= 1 ? people.length : Math.max(people.length, Math.round(people.length / Math.max(pct, 0.05)));
    const views = [['seats', '座位', 'Seats'], ['score', '乐谱', 'Score'], ['grass', '小草', 'Grass'], ['seals', '印章', 'Seals'], ['piggy', '∞', '∞']];
    let cur; try { cur = localStorage.getItem(KEY); } catch (e) { /* */ }
    if (!views.some((v) => v[0] === cur)) cur = 'seats';
    box.innerHTML = `<div class="dv-tabs" role="tablist">${views.map(([k, z, e]) => `<button type="button" role="tab" data-v="${k}" aria-selected="${k === cur}">${zh() ? z : e}</button>`).join('')}</div>
      <div class="dv-legend"><span><i class="on"></i>${zh() ? `已认捐 ${people.length}` : `${people.length} donors`}</span><span><i></i>${zh() ? `还空着 ${total - people.length}` : `${total - people.length} to go`}</span></div>
      <div class="dv-view"></div><div class="dv-tip" aria-live="polite">${zh() ? '滑过或轻触，看是谁' : 'Hover or tap to see who'}</div>`;
    const view = box.querySelector('.dv-view'), tip = box.querySelector('.dv-tip');
    function show(k) {
      cur = k; try { localStorage.setItem(KEY, k); } catch (e) { /* */ }
      box.querySelectorAll('.dv-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === k)));
      box.querySelector('.dv-legend').style.display = k === 'piggy' ? 'none' : '';
      view.className = 'dv-view dvv-' + k; view.classList.remove('in');
      if (k === 'piggy') { view.innerHTML = '<div class="na pg"></div>'; LGM.piggy(view.firstChild, people, pct); tip.style.visibility = 'hidden'; return; }
      tip.style.visibility = '';
      ({ seats, score, grass, seals })[k](view, people, total);
      requestAnimationFrame(() => requestAnimationFrame(() => view.classList.add('in')));
    }
    box.querySelector('.dv-tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (b && b.dataset.v !== cur) show(b.dataset.v); });
    const hint = (e) => { const t = e.target.closest('[data-n]'); if (t) tip.textContent = t.dataset.n; };
    view.addEventListener('mouseover', hint); view.addEventListener('focusin', hint); view.addEventListener('click', hint);
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); show(cur); } }, { threshold: 0.15 });
    io.observe(box);
    let rt, lw = box.clientWidth; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(box.clientWidth - lw) > 40 && cur !== 'piggy' && cur !== 'score' && cur !== 'seals') { lw = box.clientWidth; show(cur); } }, 250); });
  };
})();
