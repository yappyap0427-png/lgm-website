/* 小草颂 LGM — v3 预览（照 Google Stitch 的设计）
   资料一样来自 Google Sheet（LGM.load），版面在这里。每一页用 <body data-page="..."> 决定画什么。 */
(async function () {
  let d = await LGM.load();
  let s = d.settings;
  const page = document.body.dataset.page;
  const L = (zh, en) => (LGM.lang === 'en' && en ? en : zh);
  const E = LGM.esc;
  const app = document.getElementById('app');
  let cur = String(s.current_term || '');
  const num = (v) => parseFloat(String(v).replace(/[^\d.]/g, '')) || 0;
  let waNum = String(s.sponsor_whatsapp || '').replace(/\D/g, '');
  const wa = (msg) => (waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}` : (s.sponsor_email ? `mailto:${s.sponsor_email}` : '#'));
  const pad = (x) => String(x).padStart(2, '0');
  let timers = [];
  // 名字「黄慧慈 Wong Hui Chi」→ 中文版中文大英文小；英文版反过来
  const nm = (full) => { const f = String(full || '').trim(); const en = (f.match(/[A-Za-z][A-Za-z.'\s-]+$/) || [''])[0].trim(); const zh = f.replace(en, '').trim() || f; return LGM.lang === 'en' && en ? { main: en, sub: zh === en ? '' : zh } : { main: zh, sub: en }; };
  // 统一版（preview/）：中英文都用墨韵，只换文字；正式版：中文 = 墨韵，英文 = Campus
  const UNI = !!window.LGM_UNIFIED;
  const MO = () => UNI || LGM.lang !== 'en';
  const EN = () => LGM.lang === 'en';
  const MONTH = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const ord = (n) => { n = +n; const v = n % 100; return n + (['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th'); };
  const cnum = (n) => (EN() ? pad(n) : zhNum(n)); // 序号：中文「其一」，英文「01」
  const qi = (n) => (EN() ? 'No. ' + pad(n) : '其' + zhNum(n));
  // 筹委分部门：Sheet committee 的「部门」栏（管理层 / 乐手组）；没填 = 一组
  const DEPT_EN = { '管理层': 'Management', '乐手组': 'Musicians' };
  const deptOf = (r) => { const k = Object.keys(r).find((x) => x.startsWith('部门')); return k ? String(r[k] || '').trim() : ''; };
  const crewGroups = (rows) => { const g = []; rows.forEach((r) => { const k = deptOf(r); let x = g.find((y) => y.k === k); if (!x) g.push(x = { k, rows: [] }); x.rows.push(r); }); return g; };
  const deptLabel = (k, n) => k ? `<div class="label ${k === '乐手组' ? 'c' : 'y'} dept-label" style="margin-top:22px">${E(L(k, DEPT_EN[k] || k))} · ${n}</div>` : '';
  const CJK = /[\u4e00-\u9fff]/;
  const zhInt = (n) => {
    n = Math.round(+n); if (!n) return '零';
    const c = '零一二三四五六七八九', u = ['', '十', '百', '千'];
    const sec = (x) => { let o = '', z = false; for (let i = 3; i >= 0; i--) { const g = Math.floor(x / 10 ** i) % 10; if (g) { if (z && o) o += '零'; o += c[g] + u[i]; z = false; } else if (o) z = true; } return o; };
    const w = Math.floor(n / 1e4), r = n % 1e4;
    return ((w ? sec(w) + '万' + (r && r < 1000 ? '零' : '') : '') + (r ? sec(r) : '')).replace(/^一十/, '十');
  };
  const zhNum = (n) => (+n > 0 && +n < 1e8 ? zhInt(n) : String(n));
  const zhDig = (x) => String(x).replace(/\d/g, (k) => '〇一二三四五六七八九'[k]);
  const zhBig = (v, suf) => {
    let n = parseFloat(String(v).replace(/[^\d.]/g, '')); if (isNaN(n)) return E(v);
    suf = String(suf || ''); if (/k/i.test(suf)) n *= 1e3; if (/万/.test(suf)) n *= 1e4; else if (/m/i.test(suf)) n *= 1e6;
    return zhInt(n) + (/\+/.test(suf) ? '余' : '');
  };

  /* ---------- 小工具 ---------- */
  // 条码：用编号算出固定的粗细
  const barcode = (serial, cls) => {
    let h = 7, bars = '', x = 0;
    for (let i = 0; i < 38; i++) {
      h = (h * 31 + String(serial).charCodeAt(i % String(serial).length) + i) % 997;
      const w = 1 + (h % 3), gap = 1 + ((h >> 2) % 2);
      bars += `<rect x="${x}" y="0" width="${w}" height="60"/>`; x += w + gap;
    }
    return `<svg class="bar ${cls || ''}" viewBox="0 0 ${x} 60" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>`;
  };
  const parseDT = (v) => { let x = String(v || '').trim().replace(' ', 'T'); if (/^\d{4}-\d{2}-\d{2}$/.test(x)) x += 'T00:00'; const t = new Date(x); return isNaN(t) ? null : t; };
  const ymd = (t) => t ? `${t.getFullYear()}.${pad(t.getMonth() + 1)}.${pad(t.getDate())}` : '';
  const wk = (t) => t ? L('（' + '日一二三四五六'[t.getDay()] + '）', ' ' + ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][t.getDay()]) : '';
  const hm = (t) => t && (t.getHours() || t.getMinutes()) ? `${pad(t.getHours())}:${pad(t.getMinutes())}` : '';
  const ticker = (items, cls, sep = '★') => {
    const one = items.map((x) => `<span>${E(x)}</span>`).join(`<span>${sep}</span>`) + `<span>${sep}</span>`;
    return `<div class="ticker ${cls}" aria-hidden="true"><div class="run">${one}${one}${one}${one}</div></div>`;
  };
  const stat = (key) => LGM.live(d.stats).filter((r) => r['数字'] !== '' && String(r['显示在']).includes(key)).sort(LGM.byOrder);
  const statCells = (rows, ar) => MO() ? (ar
    ? `<div class="mo-stats ar">${rows.slice(0, 4).map((r) => `<div><b>${E(r['数字'])}${E(r['后缀'] || '')}</b><span>${E(LGM.pick(r, '名称'))}</span>${EN() ? '' : `<small>${zhBig(r['数字'], r['后缀'])}</small>`}</div>`).join('')}</div>`
    : EN() ? `<div class="mo-stats ar">${rows.slice(0, 4).map((r) => `<div><b>${E(r['数字'])}${E(r['后缀'] || '')}</b><span>${E(LGM.pick(r, '名称'))}</span></div>`).join('')}</div>`
    : `<div class="mo-stats">${rows.slice(0, 4).map((r) => `<div><b>${zhBig(r['数字'], r['后缀'])}</b><span>${E(LGM.pick(r, '名称'))}</span><small>${E(r['数字'])}${E(r['后缀'] || '')}</small></div>`).join('')}</div>`) : `<div class="cells">${rows.slice(0, 4).map((r, i) => `<div>
      <div class="k">${['TRACK RECORD', 'REACH', 'AUDIENCE', 'SIGNAL'][i]} // ${pad(i + 1)}</div>
      <b>${E(r['数字'])}<sup>${E(r['后缀'] || '')}</sup></b><span>${E(LGM.pick(r, '名称'))}</span></div>`).join('')}</div>`;
  const head = ({ issue, tag, title, zh, intro, side, mo }) => MO() && mo ? `
    <div class="mo-head"><div class="mo-head-t"><div class="mo-kick">${E(L(mo.k, mo.ke))}</div><h1>${E(L(mo.t, mo.te))}</h1>${intro ? `<p>${intro}</p>` : ''}${side || ''}</div>
      <div class="mo-head-v" aria-hidden="true"><span class="v">${E(mo.v)}</span><span class="mo-seal">小草<br>颂印</span></div></div>` : `
    <div class="issue"><span>${E(issue)}</span><span>${E(L('马来西亚理科大学工程分院 · 槟城', 'USM ENGINEERING CAMPUS · PENANG'))}</span></div>
    <div class="head">
      <div>${tag ? `<span class="tag y">${E(tag)}</span>` : ''}<h1>${title}${zh ? `<span class="zh">${E(zh)}</span>` : ''}</h1></div>
      <div class="head-side">${intro ? `<p>${intro}</p>` : ''}${side || ''}</div>
    </div>`;

  /* ---------- 共用：跑马灯、顶栏、页尾、手机导览 ---------- */
  const NAV = [
    ['about', 'about.html', '关于我们', 'ABOUT'],
    ['events', 'events.html', '年度活动', 'EVENTS'],
    ['music', 'music.html', '音乐作品', 'MUSIC'],
    ['history', 'history.html', '历届筹委', 'HISTORY'],
    ['partners', 'partners.html', '赞助支持', 'SUPPORT']
  ];
  const TAB_ZH = { events: '活动', history: '历届' }; // 手机底部导览列的短名
  const ICON = {
    about: '<path d="M12 21V9M12 9c-3-4-7-3-8-1 3 0 6 1 8 1zM12 13c3-4 7-3 8-1-3 0-6 1-8 1z"/>',
    events: '<path d="M4 6h16v14H4zM4 10h16M9 3v5M15 3v5"/>',
    music: '<rect x="3" y="6" width="18" height="12" rx="1"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/>',
    history: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    partners: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>'
  };
  function chrome() {
    const mo = MO();
    const yr = new Date().getFullYear() + 1;
    const joinU = s.join_form_url || s.instagram;
    const navTxt = (zh, en) => (EN() ? en[0] + en.slice(1).toLowerCase() : zh);
    document.getElementById('top').innerHTML = `<header class="hdr"><div class="wrap">
          <a class="brand" href="index.html"><img src="${(window.LGM_BASE || '')}assets/img/logo.png" alt="小草颂 LGM logo">
            <span>${mo ? `<b>小草颂</b><small>LitleGras Music Club · ${L('理大工程系分院', 'USM Engineering Campus')}</small>` : '<b>LitleGras Music Club</b><small>小草颂 · USM Engineering Campus</small>'}</span></a>
          <nav class="nav" aria-label="${E(L('主选单', 'Main menu'))}">${NAV.map(([k, h, zh, en]) => `<a href="${h}" class="${page === k ? 'on' : ''}" ${page === k ? 'aria-current="page"' : ''}>${navTxt(zh, en)}</a>`).join('')}</nav>
          <button class="lang" type="button" aria-label="切换语言 / Switch language">${EN() ? '中文' : 'EN'}</button>
          <a class="join" href="${E(joinU || 'about.html')}" ${joinU ? 'target="_blank" rel="noopener"' : ''}>${mo ? L('加入我们', 'Join us') : 'JOIN US ✺'}</a>
        </div></header>`
;
    document.querySelector('.lang').addEventListener('click', () => LGM.toggleLang());
    const soc = [['Instagram', s.instagram], ['Facebook', s.facebook], ['YouTube', s.youtube], [L('小红书', 'Xiaohongshu'), s.xiaohongshu]].filter(([, u]) => u).map(([n, u]) => `<a href="${E(u)}" target="_blank" rel="noopener">${n}</a>`).join('');
    const mail = s.email ? `<p class="mono" style="font-size:12px">✉ <a href="mailto:${E(s.email)}">${E(s.email)}</a></p>` : '';
    document.getElementById('foot').innerHTML = mo ? `<footer class="ftr mo-ftr"><div class="wrap">
        <div class="mo-ftr-top"><span class="cao" aria-hidden="true">小草颂</span><p class="q">${L('力量虽小，<br>也朝音乐梦生长。', 'Small as grass,<br>still growing toward the music.')}</p><span class="mo-seal" aria-hidden="true">小草<br>颂印</span></div>
        <div class="ftr-main">
          <div><p>${E(LGM.setting(d, 'about') || '').slice(0, 160)}…</p>${mail}</div>
          <div><h4>${L('栏目', 'Explore')}</h4><nav>${NAV.map(([, h, zh, en]) => `<a href="${h}">${navTxt(zh, en)}</a>`).join('')}</nav></div>
          <div><h4>${L('关注我们', 'Follow us')}</h4><p>${L('演出、招新和新歌，都会第一时间在这里公布。', 'Gigs, recruitment and new songs are announced here first.')}</p><div class="soc">${soc}</div></div>
        </div>
        <div class="ftr-bot"><span>${EN() ? `© 2000–${yr}` : `© 二〇〇〇—${zhDig(yr)}`} 小草颂 LitleGras Music Club</span><span>${L('理大工程系分院 · 槟城', 'USM Engineering Campus · Penang')}</span></div>
      </div></footer>` : `<footer class="ftr cp-ftr"><div class="wrap">
        <div class="cp-big" aria-hidden="true">LGM</div>
        <div class="ftr-main">
          <div><p>${E(LGM.setting(d, 'about') || '').slice(0, 180)}…</p>${mail}</div>
          <div><h4>EXPLORE</h4><nav>${NAV.map(([, h, , en]) => `<a href="${h}">${en[0] + en.slice(1).toLowerCase()}</a>`).join('')}</nav></div>
          <div><h4>FOLLOW THE NOISE</h4><p>Gigs, recruitment and new songs drop here first.</p><div class="soc">${soc}</div></div>
        </div>
        <div class="ftr-bot"><span>© 2000–${yr} LitleGras Music Club · USM Engineering Campus</span><span>made loud by students ♥</span></div>
      </div></footer>`;
    let tb = document.getElementById('tabbar');
    if (!tb) { tb = document.createElement('nav'); tb.id = 'tabbar'; tb.className = 'tabbar'; tb.setAttribute('aria-label', 'Tab'); document.body.appendChild(tb); }
    tb.innerHTML = NAV.map(([k, h, zh, en]) => `<a href="${h}" class="${page === k ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${L(TAB_ZH[k] || zh.slice(0, 2), en[0] + en.slice(1).toLowerCase())}</a>`).join('');
    document.querySelectorAll('.ticker .run').forEach((r) => LGM.marquee(r, 45));
  }
  const runAllies = () => app.querySelectorAll('.ally-run').forEach((r) => LGM.marquee(r, 38));

  /* ---------- 大门票：本届音乐会 ---------- */
  function gigTicket() {
    if (MO()) return moGig();
    const title = LGM.setting(d, 'concert_title');
    const en = s.concert_title_en || '';
    const t = parseDT(s.concert_datetime);
    const venue = LGM.setting(d, 'venue');
    const phase = s.phase || '招商期';
    const serial = `#${cur}-${t ? t.getFullYear() : 'TBA'}`;
    const status = phase === '宣传期' ? L('售票中', 'ON SALE') : phase === '回顾期' ? L('已落幕', 'WRAPPED') : L('招商中', 'SPONSORS WANTED');
    const rows = [['DATE // 日期', t ? ymd(t) + wk(t) : LGM.month(s.concert_month)], ['DOORS // 时间', hm(t)], ['VENUE // 地点', venue], ['CAPACITY // 席次', s.audience_target ? s.audience_target + ' LIVE' : ''], ['PRICE // 票价', s.ticket_price]].filter(([, v]) => v);
    return `<div class="label">UPCOMING FLAGSHIP SHOWCASE // ${E(L('主秀预约票根', 'MAIN SHOW PASS'))}</div>
      <div class="gig">
        <div class="gig-side" aria-hidden="true"><div class="gs-run">${[0, 1].map(() => `<span>LITLEGRAS ${E(cur)}TH ✎ ${E(LGM.setting(d, 'concert_title') || 'ANNUAL CONCERT')} ✎ EST. 2000 ✎ USM ENGINEERING ✎ 100% ORIGINAL ✎ </span>`).join('')}</div></div>
        <div class="gig-body">
          <div class="tags"><span class="tag r">● ${E(status)}</span><span class="tag c">PASS: ALL ACCESS</span><span class="tag">${E(L('理大工程系分院', 'USM ENGINEERING'))}</span></div>
          <div class="gig-k">★ ${E(cur)}TH ANNUAL ORIGINAL MUSIC SHOWCASE</div>
          <div class="gig-t">${E(LGM.f('hero.promo.kicker', { n: cur }).split('·')[0].trim())}</div>
          ${title ? `<div class="gig-theme">《${E(title)}》${en ? `<small>${E(en)}</small>` : ''}</div>` : `<div class="gig-theme">${E(L('主题即将公布', 'THEME COMING SOON'))}</div>`}
          <dl class="gig-rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${E(v)}</dd></div>`).join('')}</dl>
          <div class="cd" id="cd"></div>
          <div class="btns">
            ${s.ticket_url && phase === '宣传期' ? `<a class="btn y" href="${E(s.ticket_url)}" target="_blank" rel="noopener">▣ ${E(L('立即索取票根', 'GET YOUR PASS'))}</a>` : `<a class="btn y" href="partners.html">▣ ${E(L('成为赞助伙伴', 'BECOME A PATRON'))}</a>`}
            ${t ? `<a class="btn sm" href="${icsHref(t, title, venue)}" download="LGM-${E(cur)}.ics">🗓 ${E(L('加入行事历', 'ADD TO CAL'))}</a>` : ''}
          </div>
        </div>
        <div class="gig-stub">
          <div class="mono" style="display:flex;justify-content:space-between"><span>TEAR-OFF STUB</span><span>SERIAL: ${E(serial)}</span></div>
          <div class="ttl">${title ? '《' + E(title) + '》' : 'LGM ' + E(cur)}<div class="mono" style="color:var(--coral);margin-top:4px">${t ? ymd(t) : ''}</div></div>
          ${barcode('LGM-USM-' + cur)}
          <div class="mono" style="text-align:center">*LGM-USM-TICKET-${E(cur)}*</div>
          <div class="foot mono">PUNCH REQUIRED AT MAIN ENTRY</div>
        </div>
      </div>`;
  }
  function moGig() {
    const title = LGM.setting(d, 'concert_title');
    const t = parseDT(s.concert_datetime);
    const venue = LGM.setting(d, 'venue');
    const phase = s.phase || '招商期';
    const status = phase === '宣传期' ? L('售票中', 'Tickets on sale') : phase === '回顾期' ? L('已落幕', 'Wrapped') : L('招商进行中', 'Seeking sponsors');
    const rows = [[L('日期', 'Date'), t ? '' : LGM.month(s.concert_month)], [L('时间', 'Time'), t ? (EN() ? `${hm(t)}　${wk(t).trim()}` : `${hm(t)}　${wk(t).replace(/[（）()]/g, '').replace(/^/, '星期')}`) : ''], [L('地点', 'Venue'), venue], [L('席次', 'Seats'), s.audience_target ? s.audience_target + L(' 席', ' seats') : ''], [L('票价', 'Ticket'), s.ticket_price]].filter(([, v]) => v);
    return `<div class="mo-gig">
        <div class="mo-gig-v"><span class="a">${L(`第${zhNum(cur)}届音乐创作演绎会`, `The ${ord(cur)} LGM Concert`)}</span>${title ? `<span class="b">${EN() ? E(title) : `《${E(title)}》`}</span>` : ''}</div>
        <div class="mo-gig-body"><span class="tag r">● ${status}</span>
          <dl class="mo-rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${E(v)}</dd></div>`).join('')}</dl>
          <div class="cd" id="cd"></div>
          <div class="btns">${s.ticket_url && phase === '宣传期' ? `<a class="btn y" href="${E(s.ticket_url)}" target="_blank" rel="noopener">${L('索取门票', 'Get tickets')} →</a>` : `<a class="btn y" href="partners.html">${L('成为赞助伙伴', 'Become a sponsor')} →</a>`}
            ${t ? `<a class="btn sm" href="${icsHref(t, title, venue)}" download="LGM-${E(cur)}.ics">${L('加入行事历', 'Add to calendar')}</a>` : ''}</div></div>
        ${t ? `<div class="mo-gig-date" aria-hidden="true"><span class="m">${EN() ? MONTH[t.getMonth()] : zhNum(t.getMonth() + 1) + '月'}</span><b>${EN() ? t.getDate() : zhNum(t.getDate())}</b><span class="y">${EN() ? t.getFullYear() : zhDig(t.getFullYear())}</span><span class="mo-seal">演出<br>之日</span></div>` : ''}
      </div>`;
  }
  function icsHref(t, title, venue) {
    const z = (x) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const end = new Date(t.getTime() + 3.5 * 3600e3);
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LGM//v3//EN', 'BEGIN:VEVENT', `UID:lgm-${cur}@lgm`, `DTSTART:${z(t)}`, `DTEND:${z(end)}`,
      `SUMMARY:小草颂第${cur}届音乐创作演绎会${title ? '《' + title + '》' : ''}`, `LOCATION:${venue || ''}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
  }
  function startCountdown() {
    const box = document.getElementById('cd');
    if (box) timers.push(LGM.countdown(box, s.concert_datetime));
    const cc = document.getElementById('cp-cd'); const t = parseDT(s.concert_datetime);
    if (cc && t) { const n = Math.ceil((t - new Date()) / 864e5); cc.textContent = n > 0 ? `in ${n} days` : 'happening now'; }
  }

  /* ---------- 季程：常年活动 ---------- */
  function season() {
    const acts = LGM.split(LGM.setting(d, 'annual_activities'));
    const tagOf = (x) => /音乐会|Concert/i.test(x) ? [L('主秀', 'FLAGSHIP'), 'r'] : /金锋|Golden/i.test(x) ? [L('全国', 'NATIONAL'), 'y'] : /比赛|Competition/i.test(x) ? [L('比赛', 'CONTEST'), 'c'] : /迎新|Welcom/i.test(x) ? [L('迎新', 'ICE-BREAK'), 'm'] : /课|class/i.test(x) ? [L('常规', 'ROUTINE'), ''] : [L('演出', 'LIVE GIG'), ''];
    return `<div class="sec"><div class="label y">${E(L('常年活动', 'FULL YEAR PROGRAMME'))}</div>
      <div class="sec-h"><h2>SEASON TIMELINE <em>// ${E(L('一年做的事', 'WHAT WE DO'))}</em></h2><span class="tag">${E(L(`${acts.length} 项 · 全年都在玩音乐`, `${acts.length} CYCLES · 365 DAYS ACTIVE`))}</span></div>
      <div class="grid">${acts.map((a, i) => { const [tg, c] = tagOf(a); return `<div class="stub">
        <div class="stub-top"><span class="tag y">${pad(i + 1)}</span><span class="tag ${c}">${tg}</span></div>
        <h3>${E(a)}</h3><div class="stub-foot"><span>${MO() ? qi(i + 1) : 'LGM // ' + pad(i + 1)}</span><span>${E(L('常年', 'ANNUAL'))}</span></div></div>`; }).join('')}</div></div>`;
  }

  /* ---------- 底片：活动照片 ---------- */
  function film(rows, title) {
    const ev = rows.filter((r) => r['封面']).slice(0, 10);
    if (!ev.length) return '';
    if (MO()) return `<div class="sec"><div class="sec-h"><h2>${L('现场留影<em>STAGE MOMENTS</em>', 'Stage moments<em>现场留影</em>')}</h2><span class="mo-note">${L('按两边卷轴，或直接拖动 ⇆', 'Use the arrows, or drag ⇆')}</span></div>
      <div class="mo-scroll"><button type="button" class="mo-nav prev" aria-label="${L('上一张', 'Previous')}">‹</button><button type="button" class="mo-nav next" aria-label="${L('下一张', 'Next')}">›</button><div class="mo-scroll-in">${ev.map((r) => `<a class="mo-pic" href="${r['连结'] ? E(r['连结']) : 'events.html'}" ${r['连结'] ? 'target="_blank" rel="noopener"' : ''}>${LGM.imgTag(r['封面'], LGM.pick(r, '名称'), '')}<span class="cap">${E(LGM.pick(r, '名称'))}</span><small>${E(String(r['日期'] || '').slice(0, 7).replace('-', '.'))}</small></a>`).join('')}</div></div></div>`;
    return `<div class="sec film"><div class="label">35MM ANALOG ARCHIVE // ${E(L('现场底片', 'STAGE MOMENTS'))}</div>
      <div class="sec-h"><h2>${title || 'LIVEHOUSE MEMORIES & STAGE MOMENTS'}</h2><span class="mono" style="font-size:11px;color:var(--yellow)">KODAK 400 · ISO PRINT NOISE</span></div>
      <div class="nb-film"><button type="button" class="mo-nav prev" aria-label="Previous">‹</button><button type="button" class="mo-nav next" aria-label="Next">›</button><div class="frames">${ev.map((r, i) => `<a class="frame" href="${r['连结'] ? E(r['连结']) : 'events.html'}" ${r['连结'] ? 'target="_blank" rel="noopener"' : ''} style="text-decoration:none;color:#fff">
        <span class="fno">FRAME #${pad(i + 1)}</span>${LGM.imgTag(r['封面'], LGM.pick(r, '名称'), '')}
        <div class="cap"><span>${E(LGM.pick(r, '名称'))}</span><span class="d">${E(String(r['日期'] || '').slice(0, 7))}</span></div></a>`).join('')}</div></div>
      <div class="film-foot"><span>ARCHIVED UNDER: LGM-PHOTO-ROLL</span><span>"${E(L('力量虽小，也朝音乐梦生长。', 'Small but growing towards the dream.'))}"</span></div></div>`;
  }

  /* ---------- 活动票根卡 ---------- */
  const evCard = (r) => {
    const tg = LGM.typeLabel(r['类型']);
    const href = r['连结'], tag = href ? 'a' : 'div'; // 有贴文连结：整张票根都能点
    return `<${tag} class="stub" data-type="${E(r['类型'])}"${href ? ` href="${E(href)}" target="_blank" rel="noopener"` : ''}>
      ${r['封面'] ? LGM.imgTag(r['封面'], LGM.pick(r, '名称'), 'cover') : ''}
      <div class="stub-top"><span class="tag y">${E(String(r['日期'] || 'TBA').replace(/-/g, '.'))}</span><span class="tag" style="background:${LGM.typeColor(r['类型'])};color:#fff;border-color:var(--ink)">${E(tg)}</span></div>
      <h3>${E(LGM.pick(r, '名称'))}</h3>
      ${LGM.lang === 'zh' && r['名称_en'] && r['名称_en'] !== r['名称_zh'] ? `<div class="en">${E(r['名称_en'])}</div>` : '<div class="en"></div>'}
      ${LGM.pick(r, '简介') ? `<p>${E(LGM.pick(r, '简介'))}</p>` : ''}
      <div class="stub-foot"><span>${E(L('地点：', '@ '))}${E(r['地点'] || 'TBA')}</span>${href ? `<span class="more-link">${E(L('贴文 →', 'POST →'))}</span>` : `<span>${E(LGM.termName(r['届数']))}</span>`}</div>
    </${tag}>`;
  };

  /* ---------- 歌曲 ---------- */
  let songs = LGM.live(d.songs).filter((r) => r['歌名']);
  const songStub = (r, i) => {
    const id = LGM.ytId(r['youtube']);
    const from = Math.max(0, parseInt(r['试听开始'], 10) || 60), len = Math.min(90, parseInt(r['试听秒数'], 10) || 30);
    const award = LGM.pick(r, '获奖');
    const credits = [['作词', 'LYRICS'], ['作曲', 'MELODY'], ['编曲', 'ARR.']].filter(([k]) => r[k]).map(([k, en]) => `<div><dt>${L(k, en)}</dt><dd>${E(r[k])}</dd></div>`).join('');
    return `<div class="stub trk sleeve" data-term="${E(r['届数'])}" data-award="${award ? 1 : 0}">
      <div class="cover"></div>
      <div class="stub-top"><span class="tag ${award ? 'r' : 'k'}">${award ? E(L('金锋奖', 'AWARD')) : E(r['年份'] || 'LGM')}</span><span class="mono" style="font-size:11px;font-weight:700">${MO() ? qi(i + 1) : 'TRACK ' + pad(i + 1)}</span></div>
      <h3>《${E(r['歌名'])}》</h3>
      <div class="en">${E([r['拼音'] || r['英文名'], r['年份'], r['届数'] ? LGM.termName(r['届数']) : ''].filter(Boolean).join(' · '))}</div>
      ${award ? `<p><b>${E(L('荣誉', 'HONOUR'))}:</b> ${E(award)}</p>` : ''}
      ${credits ? `<dl class="credits" style="margin-bottom:10px">${credits}</dl>` : ''}
      <div class="stub-foot"><span>${MO() ? E(r['作曲'] ? L('曲 · ', 'Music · ') + r['作曲'] : L('小草颂原创', 'LGM original')) : 'SERIAL: LGM-' + E(r['年份'] || '0000') + '-' + pad(i + 1)}</span>
        <span class="acts">${id ? `<button type="button" class="btn y sm listen" data-id="${id}" data-from="${from}" data-len="${len}" aria-label="${E(L('试听', 'Play'))}：${E(r['歌名'])}">▶ ${E(L('试听', 'PLAY'))}</button><a class="btn sm" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${E(L('完整', 'FULL'))}</a>` : ''}</span></div>
    </div>`;
  };
  function featured(r) {
    if (!r) return '';
    if (MO()) return moFeatured(r);
    const id = LGM.ytId(r['youtube']);
    const from = Math.max(0, parseInt(r['试听开始'], 10) || 60), len = Math.min(90, parseInt(r['试听秒数'], 10) || 30);
    const award = LGM.pick(r, '获奖');
    const credits = [['作词', 'LYRICS'], ['作曲', 'MELODY'], ['编曲', 'ARRANGEMENT']].filter(([k]) => r[k]).map(([k, en]) => `<div><dt>${k} ${en}:</dt><dd>${E(r[k])}</dd></div>`).join('');
    const eq = Array.from({ length: 14 }, (_, i) => `<i style="--h:${20 + ((i * 37) % 80)}%"></i>`).join('');
    return `<div class="feat">
      <div class="feat-top"><span><span class="tag y">CURRENT FEATURED A-SIDE</span> ${E(r['年份'] || '')} ${E(L('精选作品', 'FEATURED TRACK'))}</span><span>TYPE IV METAL TAPE · STAMP: USMKK-${E(r['年份'] || '')}-A01</span></div>
      <div class="deckbox sleeve"><div class="cover">
        <div class="side"><b>SIDE A · 45 RPM</b><span>LGM-REEL-${E(r['届数'] || '')}</span></div>
        <div class="deck-label"><span class="reel"></span><div class="t">${E(r['歌名'])}<small>${E(r['拼音'] || r['英文名'] || '')}</small></div><span class="reel"></span></div>
        <div><div class="eq">${eq}</div><div class="eq-t"><span>00:00 / ${pad(Math.floor(len / 60))}:${pad(len % 60)}</span><span style="color:var(--coral)">● ${id ? 'READY' : 'NO TAPE'}</span></div></div>
        ${id ? `<button type="button" class="hidden listen" data-id="${id}" data-from="${from}" data-len="${len}" id="feat-play" aria-label="${E(r['歌名'])}"></button>` : ''}
      </div></div>
      <div class="feat-info">
        <div class="tags">${award ? `<span class="tag r">${E(award)}</span>` : ''}<span class="tag">${E(LGM.termName(r['届数'] || ''))}</span></div>
        <h2>《${E(r['歌名'])}》</h2>
        <div class="en">${E([r['拼音'], r['英文名']].filter(Boolean).join(' · '))}</div>
        ${credits ? `<dl class="credits">${credits}</dl>` : ''}
        <div class="btns">${id ? `<button type="button" class="btn y" onclick="document.getElementById('feat-play').click()">▶ ${E(L('立即试听', 'PLAY MASTER'))} (${len}s)</button>
          <a class="btn" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${E(L('完整版 YouTube', 'FULL ON YOUTUBE'))} ↗</a>` : ''}</div>
      </div></div>`;
  }

  function moFeatured(r) {
    const id = LGM.ytId(r['youtube']);
    const from = Math.max(0, parseInt(r['试听开始'], 10) || 60), len = Math.min(90, parseInt(r['试听秒数'], 10) || 30);
    const award = LGM.pick(r, '获奖');
    const credits = [['作词', 'Lyrics'], ['作曲', 'Music'], ['编曲', 'Arr.']].filter(([k]) => r[k]).map(([k, en]) => `<div><dt>${L(k, en)}</dt><dd>${E(r[k])}</dd></div>`).join('');
    return `<div class="mo-score sleeve">
      <div class="cover"><div class="mo-score-paper" aria-hidden="true"><span class="jp">1=C 4/4　　5 5 6 1 | 7 6 5 — | 3 5 6 5 | 3 2 1 — |</span><span class="t">${E(r['歌名'])}</span><span class="jp">2 3 5 6 | 1 — 7 6 | 5 3 2 3 | 1 — — 0 ‖</span><span class="mo-seal">原创</span></div></div>
      <div class="mo-score-info"><div class="tags">${award ? `<span class="tag r">${E(award)}</span>` : ''}${r['届数'] ? `<span class="tag">${E(LGM.termName(r['届数']))}</span>` : ''}</div>
        <h2>《${E(r['歌名'])}》</h2><div class="en">${E([r['拼音'], r['英文名']].filter(Boolean).join(' · '))}</div>
        ${credits ? `<dl class="credits">${credits}</dl>` : ''}
        <div class="btns">${id ? `<button type="button" class="btn y listen" data-id="${id}" data-from="${from}" data-len="${len}">▶ ${L(`试听 ${len} 秒`, `Play ${len}s`)}</button><a class="btn" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${L('完整版', 'Full song')} ↗</a>` : ''}</div></div>
    </div>`;
  }

  /* ---------- 赞助商 logo 墙 ---------- */
  // 两排反方向滚动；滑鼠移上去会停
  const TIER_EN = { '白金': 'Platinum', '金级': 'Gold', '银级': 'Silver', '铜级': 'Bronze', '媒体伙伴': 'Media partner', '电台伙伴': 'Radio partner', '实物赞助': 'In-kind sponsor', '化妆赞助': 'Makeup sponsor', '发型赞助': 'Hair sponsor', '妆发伙伴': 'Hair & makeup partner', '彩印伙伴': 'Printing partner' };
  const tierName = (x) => E(L(x || '', TIER_EN[x] || x || ''));
  function allies() {
    const seen = new Set();
    const rows = LGM.live(d.sponsors).filter((r) => r['商家名'] && !seen.has(r['商家名']) && seen.add(r['商家名']));
    const card = (r) => {
      const tag = r['网址'] ? 'a' : 'div';
      return `<${tag} class="ally" ${r['网址'] ? `href="${E(r['网址'])}" target="_blank" rel="noopener"` : ''}>${r['logo'] ? LGM.imgTag(r['logo'], r['商家名'], '', true) : ''}<b>${E(r['商家名'])}</b><small>${tierName(r['等级'])}${r['届数'] ? ' · ' + E(LGM.termName(r['届数'])) : ''}</small></${tag}>`;
    };
    const you = `<a class="ally you" href="partners.html#tiers"><span>+</span>${E(L('虚位以待', 'YOUR BRAND HERE'))}<small>SEASON ${E(cur)}</small></a>`;
    const half = Math.ceil(rows.length / 2);
    const lane = (list, rev) => {
      let one = list.map(card).join('') + you;
      for (let k = list.length + 1; k < 8 && list.length; k += list.length + 1) one += list.map(card).join('') + you;
      return `<div class="ally-lane"><div class="ally-run${rev ? ' rev' : ''}">${one}${one}</div></div>`;
    };
    return rows.length < 6 ? lane(rows) : lane(rows.slice(0, half)) + lane(rows.slice(half), true);
  }

  /* ---------- 招新黄块 ---------- */
  const recruit = () => `<div class="sec recruit">
      <span class="tag k">${E(L('招新进行中', 'RECRUITMENT ONGOING'))}</span>
      <h2>${E(L('接棒小草火种！', 'JOIN THE CREW!'))}<br>${E(L('不会乐器也能加入。', 'No instrument needed.'))}</h2>
      <p>${E(L('创作、表演、宣传、设计、舞台——总有一个位置是你的。', 'Songwriting, performing, publicity, design, stage — there is a place for you.'))}</p>
      <div class="btns">${s.join_form_url ? `<a class="btn k" href="${E(s.join_form_url)}" target="_blank" rel="noopener">${E(L('填写招新表', 'RECRUIT FORM'))} →</a>` : ''}
        ${s.instagram ? `<a class="btn" href="${E(s.instagram)}" target="_blank" rel="noopener">${E(L('私讯 IG', 'DM ON IG'))} →</a>` : ''}</div></div>`;

  /* ---------- 墨韵首页大幅 + 曲目单 ---------- */
  function moHero(feat) {
    const title = LGM.setting(d, 'concert_title');
    const en = s.concert_title_en || '';
    const t = parseDT(s.concert_datetime);
    const venue = LGM.setting(d, 'venue');
    const list = [...feat, ...songs.filter((r) => !feat.includes(r))].slice(0, 3);
    const jU = s.join_form_url || s.instagram;
    return `<section class="mh">
        <div class="mh-l">
          <span class="mh-motto" aria-hidden="true">力量虽小 · 也朝音乐梦生长</span>
          <div class="mo-kick">${E(L('二〇〇〇 · 理大工程系分院', 'SINCE 2000 · USM ENGINEERING CAMPUS'))}</div>
          <h1 class="mh-h">${L('一群工程系学生，<br>写<em>自己的歌</em>。', 'Engineering students,<br>writing <em>our own songs</em>.')}</h1>
          <div class="btns"><a class="btn k" href="${E(jU || 'about.html')}" ${jU ? 'target="_blank" rel="noopener"' : ''}>${E(L('加入我们', 'JOIN US'))} →</a><a class="btn" href="music.html">${E(L('听我们的歌', 'HEAR OUR MUSIC'))}</a></div>
          ${list.length ? `<div class="setlist"><div class="k">SET LIST · ${E(L('曲目单', 'ORIGINALS'))}</div><ol>${list.map((r, i) => `<li><b>${pad(i + 1)}</b><a href="music.html">${E(r['歌名'])}</a></li>`).join('')}</ol><div class="sig">— ${E(L('小草颂原创', 'all written by LGM'))}</div></div>` : ''}
        </div>
        <div class="mh-r">
          <figure class="mo-photo mh-photo"><span class="tape"></span><span class="tape b"></span>${LGM.imgTag(s.hero_photo || 'photos/hero-group.jpg', L('小草颂团照', 'LGM group photo'), '', true)}<figcaption>${E(L(`第 ${cur} 届 · 小草们`, `LGM · the ${cur}th crew`))}</figcaption></figure>
          <div class="mh-cao" aria-label="小草颂"><span class="cao">小草颂</span><span class="mo-seal" aria-hidden="true">小草<br>颂印</span></div>
        </div>
      </section>
      <section class="mh-show">
        <div class="label">${E(L('本届演出', 'THIS YEAR'))}</div>
        ${moGig()}
      </section>`;
  }

  function campusHero() {
    const jU = s.join_form_url || s.instagram;
    const t = parseDT(s.concert_datetime);
    const when = t ? t.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + t.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '') : '';
    const title = LGM.setting(d, 'concert_title');
    return `<section class="cp-hero"><div class="cp-in">
        <div class="cp-txt"><p class="nb-chords">${['C', 'G', 'Am', 'F'].map((c) => `<button type="button" class="fx-chord" data-c="${c}" aria-label="Play ${c} chord">${c}</button>`).join('')}<span class="fx-chord-tip">← tap a chord</span></p>
          <h1>we write <mark>our own songs</mark></h1>
          <p class="cp-hand">…in practice rooms, between labs and lectures — then we sing them on stage. LitleGras Music Club, USM Engineering Campus, since 2000.</p>
          <div class="btns"><a class="btn y" href="music.html">Read the songbook →</a><a class="btn ghost" href="${E(jU || 'about.html')}" ${jU ? 'target="_blank" rel="noopener"' : ''}>Come write with us</a></div></div>
        <div class="nb-ph"><figure class="cp-photo"><span class="tape"></span>${LGM.imgTag(s.hero_photo || 'photos/hero-group.jpg', 'LGM crew', '', true)}<figcaption>the ${E(cur)}th crew ♥</figcaption></figure>
          ${title ? `<a class="nb-sticky" href="events.html"><span>next gig ✎</span><b>${E(title)}</b><span>${E(when)}${when ? '<br>' : ''}${E(String(LGM.setting(d, 'venue') || '').split(',')[0])}</span></a>` : ''}</div>
      </div></section>`;
  }

  /* ================= 英文版（Campus）专用 ================= */
  const thumb = (id) => id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '';
  const songMeta = (r) => {
    const id = LGM.ytId(r['youtube']);
    return { id, from: Math.max(0, parseInt(r['试听开始'], 10) || 60), len: Math.min(90, parseInt(r['试听秒数'], 10) || 30), award: LGM.pick(r, '获奖'), sub: [r['英文名'], r['拼音']].filter((x) => x && x.trim().toLowerCase() !== String(r['歌名']).trim().toLowerCase())[0] || '' };
  };
  const playBtn = (m, title, cls = 'btn y sm') => m.id ? `<button type="button" class="${cls} listen" data-id="${m.id}" data-from="${m.from}" data-len="${m.len}" aria-label="Play ${E(title)}"><span aria-hidden="true">▶</span><span class="lbl">Play</span></button>` : '';
  const cpH = (kicker, title, note) => `<div class="cp-h"><span class="cp-kick">${E(kicker)}</span><h2>${title}</h2>${note ? `<p class="cp-note">${E(note)}</p>` : ''}</div>`;

  function cpSongCard(r, i) {
    const m = songMeta(r);
    return `<article class="cp-song sleeve c${i % 3}">
      <div class="cover">${m.id ? `<img src="${thumb(m.id)}" alt="" loading="lazy">` : `<div class="cp-noimg">♪</div>`}</div>
      <div class="cp-song-b"><span class="cp-trk">TRACK ${pad(i + 1)} · ORIGINAL${r['年份'] ? ' · ' + E(r['年份']) : ''}</span>
        <h3 lang="zh">${E(r['歌名'])}</h3>${m.sub ? `<div class="cp-sub">${E(m.sub)}</div>` : ''}
        ${m.award ? `<div class="cp-award">🏆 ${E(m.award)}</div>` : ''}
        <div class="cp-acts">${playBtn(m, r['歌名'], 'cp-play')}${m.id ? `<a href="https://www.youtube.com/watch?v=${m.id}" target="_blank" rel="noopener">Full song ↗</a>` : ''}</div></div>
    </article>`;
  }

  function cpIndex() {
    const feat = songs.filter((r) => LGM.on(r['精选']));
    const pick3 = [...feat, ...songs.filter((r) => !feat.includes(r) && LGM.pick(r, '获奖') && r['youtube'])].slice(0, 3);
    const t = parseDT(s.concert_datetime);
    const title = LGM.setting(d, 'concert_title');
    const recent = LGM.sortEvents(LGM.live(d.events)).filter((r) => r['日期'] && r['类型'] !== '年度音乐会').slice(0, 3);
    const mon = (x) => ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][x.getMonth()];
    const raw = String(s.donation_progress || '').replace('%', '').trim();
    const jU = s.join_form_url || s.instagram;
    const st = stat('首页').slice(0, 4);
    const gigRow = (dd, mm, h, sub, btn, cls) => `<div class="cp-gig ${cls || ''}"><div class="cp-date"><b>${dd}</b><span>${mm}</span></div><div class="cp-gig-t"><h3>${h}</h3><p>${sub}</p></div>${btn}</div>`;
    return `${campusHero()}
      ${ticker(['ORIGINAL MUSIC', 'CAMPUS BAND CLUB', `${cur} CONCERTS & COUNTING`, 'JOIN THE JAM', 'SINCE 2000'], 'lime', '✺')}
      <div class="wrap">
      <section class="cp-sec">
        <div class="cp-h row"><div><span class="cp-kick">100% written by members</span><h2>OUR<br>ORIGINALS</h2></div><p class="cp-scrawl">written in the practice room,<br>not in a studio ✎</p></div>
        <div class="cp-songs">${pick3.map(cpSongCard).join('')}</div>
        <p class="cp-more"><a class="btn" href="music.html">All ${songs.length} songs →</a></p>
      </section>
      </div>
      ${st.length ? `<section class="cp-stats"><div class="wrap">${st.map((r) => `<div><b>${E(r['数字'])}<sup>${E(r['后缀'] || '')}</sup></b><span>${E(LGM.pick(r, '名称'))}</span></div>`).join('')}</div></section>` : ''}
      <div class="wrap">
      <section class="cp-sec cp-join">
        <div class="cp-join-t"><h2>PLAY.<br>WRITE.<br>PERFORM.</h2>
          <p class="cp-scrawl blue">no instrument? no problem ✌</p>
          <ol>
            <li><span>01</span>Write & arrange songs with your friends</li>
            <li><span>02</span>Get on stage at the ${E(cur)}th annual concert</li>
            <li><span>03</span>Not a musician? Publicity, design & stage crew need you too</li>
          </ol>
          ${jU ? `<a class="btn c" href="${E(jU)}" target="_blank" rel="noopener">${s.join_form_url ? 'Sign up to join' : 'DM us on Instagram'} →</a>` : ''}</div>
        <div class="cp-join-p"><figure class="p1">${LGM.imgTag('photos/26-bonding-2.jpg', 'Club bonding day', '')}</figure><figure class="p2">${LGM.imgTag('photos/26-musicians.jpg', 'Our musicians', '')}</figure><span class="cp-scrawl orange">the fam ♥</span></div>
      </section>
      </div>
      <section class="cp-gigs"><div class="wrap">
        <h2>GIGS</h2>
        <div class="cp-gig-list">
          ${t ? gigRow(pad(t.getDate()), mon(t) + ' ' + t.getFullYear(), `${E(cur)}th Annual Concert${s.concert_title_en || title ? ` — ${E(s.concert_title_en || title)}` : ''}`, `${E(LGM.setting(d, 'venue') || '')}${hm(t) ? ' · ' + hm(t) : ''} · <b id="cp-cd"></b>`, `<a class="btn y" href="partners.html">Sponsor this show →</a>`, 'next') : ''}
          ${recent.map((r) => { const x = parseDT(r['日期']); return gigRow(x ? pad(x.getDate()) : '—', x ? mon(x) + ' ' + x.getFullYear() : '', E(LGM.pick(r, '名称')), E(r['地点'] || LGM.pick(r, '简介') || ''), r['连结'] ? `<a class="btn sm" href="${E(r['连结'])}" target="_blank" rel="noopener">Recap ↗</a>` : `<span class="cp-past">past</span>`); }).join('')}
        </div>
        <p class="cp-more"><a class="btn" href="events.html">All events →</a></p>
        ${raw !== '' && num(raw) < 100 ? `<a class="cp-fund" href="partners.html#donate"><span>Help fund the ${E(cur)}th concert</span><i><b style="width:${num(raw)}%"></b></i><span>${Math.round(num(raw))}% raised →</span></a>` : ''}
      </div></section>
      <div class="wrap">
      <section class="cp-sec"><div class="cp-h"><span class="cp-kick">thank you for backing student music</span><h2>OUR PATRONS</h2></div>${allies()}
        <p class="cp-more"><a class="btn r" href="partners.html">Become a patron →</a></p></section>
      </div>`;
  }

  function cpMusic() {
    const feat = songs.find((r) => LGM.on(r['精选'])) || songs[0];
    const years = [...new Set(songs.map((r) => r['年份']).filter(Boolean))].sort((a, b) => b - a);
    const awards = songs.filter((r) => LGM.pick(r, '获奖')).length;
    const terms = (d.terms || []).filter((t) => t['播放清单']);
    const fm = feat ? songMeta(feat) : null;
    const row = (r, i) => { const m = songMeta(r); return `<div class="cp-row trk sleeve${i >= 10 ? ' extra hidden' : ''}" data-year="${E(r['年份'] || '')}" data-award="${m.award ? 1 : 0}">
        <span class="n">${pad(i + 1)}</span>${m.id ? playBtn(m, r['歌名'], 'cp-play sm') : '<span class="cp-play sm off">♪</span>'}
        <div class="t"><b lang="zh">${E(r['歌名'])}</b>${m.sub ? `<small>${E(m.sub)}</small>` : ''}</div>
        <span class="y">${E(r['年份'] || '')}</span>
        <span class="a">${m.award ? `<em>${E(m.award)}</em>` : ''}</span>
        ${m.id ? `<a class="yt" href="https://www.youtube.com/watch?v=${m.id}" target="_blank" rel="noopener" aria-label="YouTube">↗</a>` : '<span></span>'}
        <div class="cover"></div></div>`; };
    return `<section class="cp-band pink"><div class="wrap cp-band-in">
        <div><span class="cp-pill">THE LGM SONGBOOK</span><h1>OUR<br>SONGS.</h1><p>Written, arranged and performed by engineering students — every single one an original, since 2000.</p></div>
        <div class="cp-band-st"><span class="cp-st-b lime"><b>${songs.length}</b>originals</span><span class="cp-st-b white"><b>${awards}</b>award-winning</span><span class="cp-st-b orange"><b>${years.length}</b>years on record</span></div>
      </div></section>
      <div class="wrap">
      ${feat ? `<section class="cp-sec"><div class="cp-feat sleeve">
          <div class="cover">${fm.id ? `<img src="${thumb(fm.id)}" alt="">` : ''}</div>
          <div class="cp-feat-b"><span class="cp-kick">Featured track</span><h2 lang="zh">《${E(feat['歌名'])}》</h2>${fm.sub ? `<div class="cp-sub">${E(fm.sub)}</div>` : ''}
            ${fm.award ? `<div class="cp-award">🏆 ${E(fm.award)}</div>` : ''}
            <dl class="cp-cred">${[['Lyrics', '作词'], ['Music', '作曲'], ['Arrangement', '编曲']].filter(([, k]) => feat[k]).map(([en, k]) => `<div><dt>${en}</dt><dd>${E(feat[k])}</dd></div>`).join('')}</dl>
            <div class="cp-acts">${playBtn(fm, feat['歌名'], 'cp-play')}${fm.id ? `<a href="https://www.youtube.com/watch?v=${fm.id}" target="_blank" rel="noopener">Full song on YouTube ↗</a>` : ''}</div></div>
        </div></section>` : ''}
      <section class="cp-sec">
        <div class="cp-tools"><input class="input" id="song-q" type="search" placeholder="Search a title, lyricist or composer…" aria-label="Search songs">
          <div class="filters" role="group"><button type="button" aria-pressed="true" data-y="">All (${songs.length})</button><button type="button" aria-pressed="false" data-y="award">🏆 Awards</button>${years.slice(0, 8).map((y) => `<button type="button" aria-pressed="false" data-y="${E(y)}">${E(y)}</button>`).join('')}</div></div>
        <div class="cp-list" id="tracks"><div class="cp-list-h"><span>#</span><span></span><span>Title</span><span>Year</span><span>Honours</span><span></span></div>${songs.map(row).join('')}</div>
        ${songs.length > 10 ? `<div class="more"><button type="button" class="btn y" id="more-t" data-n="${songs.length}" aria-expanded="false">Show all ${songs.length} songs ↓</button></div>` : ''}
      </section>
      ${terms.length ? `<section class="cp-sec">${cpH('full concerts, start to finish', 'LIVE RECORDINGS')}
        <div class="cp-tapes">${terms.map((t, k) => `<a class="cp-tape c${k % 3}" href="${E(t['播放清单'])}" target="_blank" rel="noopener"><span>No.${E(t['届数'])} · ${E(t['学年'] || '')}</span><b lang="zh">《${E(LGM.pick(t, '主题'))}》</b><i>▶ Playlist</i></a>`).join('')}</div></section>` : ''}
      ${s.youtube ? `<a class="cp-cta" href="${E(s.youtube)}" target="_blank" rel="noopener"><span>Hear every LGM original on YouTube</span><b>Subscribe ↗</b></a>` : ''}
      </div>`;
  }

  /* ================= 各页 ================= */
  const P = {};

  P.index = () => {
    if (!MO()) return cpIndex();
    const ev = LGM.sortEvents(LGM.live(d.events)).reverse();
    const feat = songs.filter((r) => LGM.on(r['精选']));
    const raw = String(s.donation_progress || '').replace('%', '').trim();
    return `<div class="wrap">
      ${MO() ? moHero(feat) : campusHero()}
      ${MO() ? '' : gigTicket()}
      ${raw !== '' && num(raw) < 100 ? `<div class="sec"><a class="slip" href="partners.html#donate" style="display:block;text-decoration:none">
        <div class="slip-top"><span>${E(L('乐捐进度', 'DONATION DISPATCH // FUNDRAISING'))}</span><span>${E(L('进行中', 'STATUS: OPEN'))}</span></div>
        <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:14px 18px"><span style="font-size:42px;line-height:1">∞</span>
          <div style="flex:1 1 280px"><b>${E(L(`第 ${cur} 届乐捐已筹 ${Math.round(num(raw))}%`, `${cur}th concert donations: ${Math.round(num(raw))}%`))}</b><div style="border:2px solid var(--ink);height:14px;margin-top:8px;background:#fff"><div style="height:100%;width:${num(raw)}%;background:var(--yellow);border-right:2px solid var(--ink)"></div></div></div>
          <span class="btn sm y">${E(L('一起填满 ∞', 'HELP FILL ∞'))} →</span></div></a></div>` : ''}
      <div class="sec"><div class="label">CLUB TELEMETRY // ${E(L('社团关键数据', 'KEY NUMBERS'))}</div>${statCells(stat('首页'))}</div>
      ${film(ev)}
      ${feat.length ? `<div class="sec"><div class="sec-h"><h2>A-SIDE <em>// ${E(L('自创精选', 'ORIGINALS'))}</em></h2><a class="btn sm" href="music.html">${E(L('全部作品', 'ALL TRACKS'))} →</a></div>${featured(feat[0])}
        ${feat.length > 1 ? `<div class="grid" style="margin-top:20px">${feat.slice(1, 4).map(songStub).join('')}</div>` : ''}</div>` : ''}
      <div class="sec"><div class="sec-h"><h2>PATRONS & BRAND ALLIES <em>// ${E(L('历届支持伙伴', 'PAST PARTNERS'))}</em></h2></div>${allies()}</div>
      ${recruit()}
    </div>`;
  };

  P.events = () => {
    const ev = LGM.sortEvents(LGM.live(d.events)).reverse();
    const types = [...new Set(ev.map((r) => r['类型']).filter(Boolean))];
    const terms = [...new Set(ev.map((r) => String(r['届数'])))].sort((a, b) => b - a);
    return `<div class="wrap">
      ${head({ issue: `ISSUE #${cur} · USM GIG PASS ALL ACCESS // 365 DAYS OF LIVE NOISE`, tag: L('年度指标活动总览 · TOUR CALENDAR', 'TOUR CALENDAR'),
        mo: { k: '一年四季 · 每一场都是现场', ke: 'All year round · every show is live', t: '年度活动', te: 'Events', v: '一场接一场 · 唱下去' }, title: 'GIG SCHEDULE <span class="hl">& EVENTS.</span>', intro: E(L('四季轮转，每一场 Live 都是理大工程岛屿上的燃点。珍藏每一张现场票根，感受青年创作者的原创跃动。', 'Every gig is a spark on campus. Keep every stub.')) })}
      ${gigTicket()}
      ${season()}
      ${film(ev)}
      <div class="sec"><div class="label">GIG STUB ARCHIVE // ${E(L('所有活动', 'ALL EVENTS'))}</div>
        <div class="filters" role="group"><span class="mono">FILTER:</span><button type="button" aria-pressed="true" data-f="">${E(L('全部', 'ALL'))} (${ev.length})</button>${types.map((t) => `<button type="button" aria-pressed="false" data-f="${E(t)}">${E(LGM.typeLabel(t))}</button>`).join('')}</div>
        ${terms.map((t) => `<div class="term-block" data-term="${E(t)}"><div class="term-h"><b>${E(LGM.termName(t))}</b><a href="term.html?t=${encodeURIComponent(t)}">${E(L('这一届的档案', 'ARCHIVE'))} →</a></div>
          <div class="grid">${ev.filter((r) => String(r['届数']) === t).map(evCard).join('')}</div></div>`).join('')}</div>
      ${s.venue_zh ? `<div class="sec"><div class="label">VENUE NAVIGATION // ${E(L('场地导航', 'HOW TO GET THERE'))}</div>
        <div class="box" style="padding:8px"><iframe title="map" style="width:100%;height:300px;border:0" loading="lazy" src="https://maps.google.com/maps?q=${encodeURIComponent('Dewan Utama, USM Engineering Campus, Nibong Tebal')}&output=embed"></iframe>
        <div class="mono" style="font-size:11px;font-weight:700;padding:8px 4px 2px">📍 ${E(LGM.setting(d, 'venue'))} · USM ENGINEERING CAMPUS, NIBONG TEBAL</div></div></div>` : ''}
    </div>`;
  };

  P.music = () => {
    if (!MO()) return cpMusic();
    const feat = songs.filter((r) => LGM.on(r['精选']));
    const years = [...new Set(songs.map((r) => r['年份']).filter(Boolean))].sort((a, b) => b - a);
    const terms = (d.terms || []).filter((t) => t['播放清单']);
    return `<div class="wrap">
      ${head({ issue: `ISSUE #${cur} · USM 机电原创典藏 // TAPE & VINYL VAULT`, tag: `${songs.length}+ ${L('原创作品', 'ORIGINAL TRACKS')}`,
        mo: { k: `${songs.length} 首原创 · 二〇〇〇至今`, ke: `${songs.length} originals · since 2000`, t: '音乐作品', te: 'Music', v: '自己写的歌 · 自己唱' }, title: 'MUSIC <span class="hl">ARCHIVE.</span>', intro: E(L('二十余年，数百首工科原创。收录历届原创作品、年度演出现场与金锋奖得奖作品。', 'Two decades of originals written by engineering students.')),
        side: `<div class="mono" style="border:2px solid var(--ink);padding:6px 10px;font-size:11px;font-weight:700">${E(L('收录', 'TAPE REEL COUNTER'))} <span style="color:var(--coral)">${pad(songs.length)}:${pad(years.length)}</span> · ● REC READY</div>` })}
      ${featured(feat[0] || songs[0])}
      <div class="sec">
        <input class="input" id="song-q" type="search" placeholder="${E(L('搜寻歌名 / 作词 / 作曲…', 'Search title / lyricist / composer…'))}" aria-label="${E(L('搜寻歌曲', 'Search songs'))}" style="margin-bottom:10px;width:100%">
        <div class="filters" role="group"><span class="mono">FILTER DISCOGRAPHY:</span>
          <button type="button" aria-pressed="true" data-y="">${E(L('全部作品', 'ALL'))} (${songs.length})</button>
          <button type="button" aria-pressed="false" data-y="award">${E(L('金锋奖得奖', 'AWARDS'))}</button>
          ${years.slice(0, 8).map((y) => `<button type="button" aria-pressed="false" data-y="${E(y)}">${E(y)}</button>`).join('')}</div>
        <div class="grid" id="tracks">${songs.map((r, i) => songStub(r, i).replace('class="stub trk sleeve"', `class="stub trk sleeve${i >= 24 ? ' extra hidden' : ''}" data-year="${E(r['年份'] || '')}"`)).join('')}</div>
        ${songs.length > 24 ? `<div class="more"><button type="button" class="btn y" id="more">${E(L(`显示全部 ${songs.length} 首`, `Show all ${songs.length}`))} ↓</button></div>` : ''}
      </div>
      ${terms.length ? `<div class="sec"><div class="sec-h"><h2>LIVE TAPES <em>// ${E(L('历届演出现场', 'CONCERT PLAYLISTS'))}</em></h2></div>
        <div class="grid">${terms.map((t) => `<a class="stub" href="${E(t['播放清单'])}" target="_blank" rel="noopener" style="text-decoration:none">
          <div class="stub-top"><span class="tag k">${E(LGM.termName(t['届数']))}</span><span class="tag c">${E(L('播放清单', 'PLAYLIST'))}</span></div>
          <h3>《${E(LGM.pick(t, '主题'))}》</h3><div class="en">${E(t['学年'] || '')} ${E(L('现场录音', 'LIVE RECORDINGS'))}</div>
          <div class="stub-foot"><span>YOUTUBE</span><span>${E(L('播放', 'PLAY'))} ↗</span></div></a>`).join('')}</div></div>` : ''}
      ${s.youtube ? `<div class="sec slip"><div class="slip-top"><span>${E(L('在线收听', 'AVAILABLE EVERYWHERE'))}</span><span>${E(L('随时听', 'STREAMING'))}</span></div>
        <div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;align-items:center;padding:16px 18px"><b style="font-size:20px">${E(L('在 YouTube 听小草颂全部原创作品', 'Hear every LGM original on YouTube'))}</b>
        <a class="btn r" href="${E(s.youtube)}" target="_blank" rel="noopener">▶ YOUTUBE</a></div></div>` : ''}
    </div>`;
  };

  P.history = () => {
    const t = (d.terms || []).find((r) => String(r['届数']) === cur) || {};
    const crew = (d.committee || []).filter((r) => String(r['届数']) === cur && r['成员']).sort(LGM.byOrder);
    const roles = (d.committee || []).filter((r) => String(r['届数']) === cur).sort(LGM.byOrder);
    const people = LGM.live(d.members).filter((r) => String(r['名字'] || '').trim());
    const termsAll = [...new Set(people.map((p) => String(p['届数'])))].sort((a, b) => b - a);
    // 大事记：年份 → 音乐会 + 得奖
    const yearOf = (x) => (String(x['日期']).match(/^\d{4}/) || [])[0] || (x['学年'] && /\/(\d{2})/.test(x['学年']) ? '20' + x['学年'].split('/')[1].slice(0, 2) : '');
    const rows = {};
    const row = (y) => (rows[y] = rows[y] || []);
    (d.terms || []).forEach((x) => { const y = yearOf(x); if (x['主题_zh'] && y && +y <= new Date().getFullYear()) row(y).push(`<a class="it" href="term.html?t=${encodeURIComponent(x['届数'])}">${x['海报'] ? LGM.imgTag(x['海报'], '', '') : ''}<span><span class="mono" style="font-size:11px;font-weight:700">${E(LGM.termName(x['届数']))}</span><br><b>《${E(LGM.pick(x, '主题'))}》</b></span><span class="tag y">${E(L('音乐会', 'CONCERT'))}</span></a>`); });
    songs.filter((r) => r['获奖_zh'] && r['年份']).forEach((r) => row(r['年份']).push(`<div class="it"><b>《${E(r['歌名'])}》</b><span>${E(LGM.pick(r, '获奖'))}</span><span class="tag r">${E(L('获奖', 'AWARD'))}</span></div>`));
    LGM.live(d.awards_other).filter((r) => r['年份']).forEach((r) => row(r['年份']).push(`<div class="it"><span>${E(LGM.pick(r, '内容'))}</span><span class="tag c">${E(L('里程碑', 'MILESTONE'))}</span></div>`));
    return `<div class="wrap">
      ${head({ issue: `ISSUE #${cur} · ARCHIVE VAULT // COMMITTEE POSTER`, tag: L('历届筹委与草印编年史', 'COMMITTEE & CHRONICLE'),
        mo: { k: '一届接一届', ke: 'Generation after generation', t: '历届筹委', te: 'History & crew', v: '每一个名字 · 都是一片叶子' }, title: 'HISTORY <span class="hl">& CREW.</span>', zh: L('历届筹委与草印编年史', ''), intro: E(L('二十多年来，一届接一届的小草把原创音乐唱下去。每一个名字，都是这棵草的一片叶子。', 'Generation after generation keeping original music alive.')),
        side: `<div class="cells" style="grid-template-columns:1fr 1fr;width:100%"><div><div class="k">${E(L('传承届数', 'GENERATIONS'))}</div><b>${E(cur)}</b></div><div><div class="k">${E(L('收录名字', 'NAMES ARCHIVED'))}</div><b>${people.length}</b></div></div>` })}
      ${t['团照'] || crew.length ? `<div class="sec"><div class="label">${E(L(`第 ${cur} 届执委会`, `${cur}TH COMMITTEE`))} // ${E(t['学年'] || '')} CREW PASSES</div>
        <div class="crew-top">${t['团照'] ? `<div class="crew-photo">${LGM.imgTag(t['团照'], 'Committee', '')}<span class="cap">${E(t['学年'] || '')} LITTLEGRAS COMMITTEE</span></div>` : '<div></div>'}
          <div class="crew-note"><span class="tag y" style="align-self:flex-start">${E(L('本届使命', 'CURRENT ASSIGNMENT'))}</span>
            <blockquote>${L('「', '“')}${E(LGM.setting(d, 'concert_title') ? L(`以《${LGM.setting(d, 'concert_title')}》之名，延续二十七年草根之火。`, `Carrying the flame as ${LGM.setting(d, 'concert_title')}.`) : L('力量虽小，也朝音乐梦生长。', 'Small but growing.'))}${L('」', '”')}</blockquote>
            <dl><div><span>${E(L('部门', 'CREW DIVISIONS'))}</span><span>${E(crewGroups(crew).some((g) => g.k) ? crewGroups(crew).map((g) => L(g.k, DEPT_EN[g.k] || g.k) + ' ' + g.rows.length).join(' · ') : roles.length)}</span></div><div><span>${E(L('演出地点', 'TOURING TARGET'))}</span><span>${E(LGM.setting(d, 'venue') || '')}</span></div><div><span>${E(L('演出日期', 'SHOW DATE'))}</span><span>${E(ymd(parseDT(s.concert_datetime)))}</span></div></dl></div></div>
        ${crewGroups(crew).map((g) => `${deptLabel(g.k, g.rows.length)}<div class="grid" style="margin-top:${g.k ? 10 : 20}px">${g.rows.map((r) => { const i = crew.indexOf(r); return `<div class="pass"><span class="no">${pad(i + 1)}</span>
          <span class="tag ${i === 0 ? 'r' : 'y'}">${E(LGM.pick(r, '职位'))}</span><h3>${E(nm(r['成员']).main)}</h3>${nm(r['成员']).sub ? `<div class="en">${E(nm(r['成员']).sub)}</div>` : ''}${barcode('PASS-' + cur + '-' + i)}
          <div class="foot"><span>PASS ID: LGM-${E(cur)}-${pad(i + 1)}</span><span>${E(g.k ? L(g.k, DEPT_EN[g.k] || g.k).toUpperCase() : 'ALL ACCESS')}</span></div></div>`; }).join('')}</div>`).join('')}
        ${roles.length > crew.length ? `<div class="label y" style="margin-top:26px">${E(L('部门分配', 'DIVISION DISPATCH'))}</div>
          <div class="grid">${roles.map((r, i) => `<div class="stub"><div class="stub-top"><span class="tag ${['y', 'c', 'm', 'r'][i % 4]}">${E(L('部门 ' + zhNum(i + 1), 'DEPT-' + pad(i + 1)))}</span><span class="mono" style="font-size:11px">${E(r['成员'] ? L('已就位', 'STATUS: ASSIGNED') : L('招募中', 'STATUS: RECRUITING'))}</span></div>
            <h3>${E(LGM.pick(r, '职位'))}</h3><div class="en">${E(r['职位_en'] || '')}</div><div class="stub-foot"><span>${E(r['成员'] || L('招募中', 'OPEN'))}</span><span>#${pad(i + 1)}</span></div></div>`).join('')}</div>` : ''}
      </div>` : ''}
      <div class="sec"><div class="label">CHRONICLE // ${E(L('大事记与里程碑', 'MILESTONES'))}</div>
        <div class="sec-h"><h2>${E(L('小草颂大事记', 'LGM TIMELINE'))} <em>// SINCE 2000</em></h2></div>
        <div class="miles" id="miles">${Object.keys(rows).sort((a, b) => b - a).map((y, yi) => `<div class="mile${yi >= 6 ? ' old hidden' : ''}"><div class="yr">${y}<small>${E(L(rows[y].length + ' 件事', rows[y].length + ' ENTRIES'))}</small></div><div class="items">${rows[y].join('')}</div></div>`).join('')}
          <div class="mile${Object.keys(rows).length >= 6 ? ' old hidden' : ''}"><div class="yr">2000<small>${E(L('创立', 'GENESIS'))}</small></div><div class="items"><div class="it"><b>${E(L('小草颂在理大工程系分院成立', 'LGM founded at USM Engineering Campus'))}</b><span class="tag k">${E(L('成立', 'FOUNDED'))}</span></div></div></div></div></div>
          ${Object.keys(rows).length > 6 ? `<div class="more"><button type="button" class="btn" id="miles-more" data-n="${Object.keys(rows).length - 6 + 1}">${E(L(`展开更早的 ${Object.keys(rows).length - 6 + 1} 个年份 ▾`, `Show ${Object.keys(rows).length - 6 + 1} earlier years ▾`))}</button></div>` : ''}
      ${people.length ? `<div class="sec"><div class="label">HALL OF NAMES // ${E(L('历届名册检索库', 'MEMBER ROSTER'))}</div>
        <div class="roster-tools"><input class="input" id="q" type="search" placeholder="${E(L('搜寻名字…', 'Search a name…'))}" aria-label="${E(L('搜寻名字', 'Search a name'))}">
          <div class="filters" role="group" style="margin:0"><button type="button" aria-pressed="true" data-t="">${E(L('全部', 'ALL'))}</button>${termsAll.map((x) => `<button type="button" aria-pressed="false" data-t="${E(x)}">${E(x)}</button>`).join('')}</div></div>
        <div class="roster-wrap${people.length > 10 ? ' clamp' : ''}"><table class="roster"><thead><tr><th>${E(L('届数', 'GEN'))}</th><th>${E(L('名字', 'NAME'))}</th><th>ID</th></tr></thead>
          <tbody id="roster">${people.sort((a, b) => (+b['届数'] || 0) - (+a['届数'] || 0)).map((p, i) => `<tr data-t="${E(p['届数'])}"><td class="n">#${E(p['届数'])}</td><td>${E(p['名字'])}</td><td class="mono" style="font-size:11px">LGM-${E(p['届数'])}-${pad(i + 1)}</td></tr>`).join('')}</tbody></table></div>
        ${people.length > 10 ? `<div class="more"><button type="button" class="btn sm" id="roster-more">${E(L(`展开全部 ${people.length} 个名字 ▾`, `Show all ${people.length} names ▾`))}</button></div>` : ''}
        <div class="roster-foot"><span id="roster-n">${E(L(people.length + ' 个名字', people.length + ' RECORDS'))}</span><span>${E(L('小草颂名册', 'ARCHIVE AUTHORIZATION · LGM'))}</span></div></div>` : ''}
      ${recruit()}
    </div>`;
  };

  P.partners = () => {
    const packs = LGM.live(d.packages).sort(LGM.byOrder);
    const ben = (d.package_benefits || []).slice().sort(LGM.byOrder);
    const ads = (d.ads || []).filter((r) => num(r['价格'])).sort(LGM.byOrder);
    const other = (d.other_packages || []).slice().sort(LGM.byOrder);
    const ask = (x) => LGM.setting(d, 'wa_message') + (x ? ` (${x})` : '');
    const main = stat('赞助主');
    const tc = (d.terms_conditions || []).slice().sort(LGM.byOrder);
    return `<div class="wrap">
      ${head({ issue: `ISSUE #${cur} · SPONSORSHIP DISPATCH & INDIE PATRONAGE`, tag: L('赞助征集中 · CALL FOR PATRONS', 'CALL FOR PATRONS'),
        mo: { k: `第${zhNum(cur)}届 · 招商进行中`, ke: `${ord(cur)} concert · now seeking sponsors`, t: '成为赞助伙伴', te: 'Become a sponsor', v: '与小草一起 · 把原创带上舞台' }, title: 'BECOME A <span class="hl">PATRON.</span>', zh: L('成为小草音乐赞助伙伴', ''),
        intro: E(L(`小草颂自 2000 年创立，第 ${cur} 届音乐会正在寻找愿意一起把原创音乐带上舞台的伙伴。`, `Since 2000. Our ${cur}th concert is looking for partners.`)),
        side: `<div class="btns"><a class="btn y" href="${E(wa(ask()))}" target="_blank" rel="noopener">✎ ${E(L('立即洽谈赞助', 'PLEDGE NOW'))}</a>${s.sponsor_pdf_url ? `<a class="btn" href="${E(LGM.file(s.sponsor_pdf_url))}" target="_blank" rel="noopener">${E(L('下载计划书', 'PROPOSAL PDF'))}</a>` : ''}</div>` })}
      ${statCells(main, true)}
      ${ads.length || other.length ? `<div class="sec"><div class="label">BUDGET PASSES // ${E(L('预算有限也能支持', 'SMALLER BUDGETS'))}</div>
        <div class="tiers">${ads.length ? `<div><table class="adtab"><thead><tr><th>${E(L('节目册广告', 'BOOKLET AD'))}</th><th>${E(L('规格', 'SIZE'))}</th><th>RM</th></tr></thead><tbody>
          ${ads.map((r) => `<tr class="${LGM.on(r['推荐']) ? 'rec' : ''}"><td>${E(LGM.pick(r, '颜色'))}</td><td>${E(LGM.pick(r, '规格'))}${LGM.on(r['推荐']) ? ' <span class="tag r">' + E(L('推荐', 'REC')) + '</span>' : ''}</td><td>${E(r['价格'])}</td></tr>`).join('')}</tbody></table></div>` : ''}
          <div class="grid" style="grid-template-columns:1fr 1fr">${other.map((r) => `<div class="stub"><div class="stub-top"><span class="tag c">${E(LGM.pick(r, '组别'))}</span><span class="mono" style="font-size:11px">${E(L('实物赞助', 'IN-KIND'))}</span></div>
            <h3>${E(LGM.pick(r, '名称'))}</h3><div class="en">${E(LGM.pick(r, '条件'))}</div><ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.7">${LGM.split(LGM.pick(r, '权益')).map((x) => `<li>${E(x)}</li>`).join('')}</ul></div>`).join('')}</div></div></div>` : ''}
      <div class="sec" id="tiers"><div class="label">TIERED PASS CATALOG // ${E(L('赞助配套', 'PACKAGES'))}</div>
        <div class="sec-h"><h2>${E(L('选一个适合你的配套', 'PICK YOUR PACKAGE'))}</h2><span class="tag">${E(L('点票根洽谈', 'TAP A STUB TO ENQUIRE'))}</span></div>
        <div class="tiers">${packs.map((p, i) => {
          const rec = LGM.on(p['推荐']), tier = LGM.pick(p, '等级');
          const list = ben.filter((b) => String(b[p.code] || '').trim()).map((b) => { const v = String(b[p.code]).trim(); return `<li>${v === '✔' || LGM.on(v) ? '' : `<b>${E(v)}</b> `}${E(LGM.pick(b, '权益'))}</li>`; });
          return `<div class="tier ${rec ? 'rec' : ''} ${i === 0 ? 'dark' : ''}"><div class="tier-b">
            <div class="top"><span class="tag ${rec ? 'r' : 'y'}">${rec ? E(L('推荐', 'RECOMMENDED')) : E(L('配套', 'TIER'))} ${MO() ? cnum(i + 1) : pad(i + 1)}</span><span>STUB TYPE: ${E(String(p.code || '').toUpperCase())}</span></div>
            <h3>${E(tier)} ${E(L('赞助', 'Partner'))}</h3>
            <ul>${LGM.split(LGM.pick(p, '亮点')).map((x) => `<li><b>${E(x)}</b></li>`).join('')}</ul>
            ${list.length ? `<details class="fq" style="margin:10px 0 0;color:var(--ink)"><summary>${E(L(`全部 ${list.length} 项权益`, `All ${list.length} benefits`))}</summary><div><ul style="border:0;padding-left:18px">${list.join('')}</ul></div></details>` : ''}</div>
            <div class="tier-s"><span class="mono">STUB SERIAL</span><span class="mono">#${E(String(p.code || '').toUpperCase())}-${E(cur)}</span><span class="price">${E(p['价格'])}</span>${barcode('TIER-' + p.code)}
              <a class="btn ${rec ? 'r' : 'y'}" href="${E(wa(ask(tier + ' ' + p['价格'])))}" target="_blank" rel="noopener">${E(L('洽谈这个配套', 'ENQUIRE'))}</a></div></div>`; }).join('')}</div>
        ${ben.length && packs.length > 1 ? `<details class="compare"><summary>${E(L('⇄ 对比全部配套', '⇄ Compare all packages'))}</summary>
          <div class="cmp-wrap"><table class="cmp"><thead><tr><th>${E(L('权益', 'Benefit'))}</th>${packs.map((p) => `<th class="${LGM.on(p['推荐']) ? 'rec' : ''}">${E(LGM.pick(p, '等级'))}<small>${E(p['价格'])}</small></th>`).join('')}</tr></thead>
          <tbody>${ben.map((b) => `<tr><td>${E(LGM.pick(b, '权益'))}</td>${packs.map((p) => { const v = String(b[p.code] || '').trim(); return `<td class="${LGM.on(p['推荐']) ? 'rec' : ''}">${!v ? '<span class="no">—</span>' : v === '✔' || LGM.on(v) ? '<span class="yes">✔</span>' : `<b>${E(v)}</b>`}</td>`; }).join('')}</tr>`).join('')}</tbody>
          <tfoot><tr><td></td>${packs.map((p) => `<td><a class="btn sm ${LGM.on(p['推荐']) ? 'r' : ''}" href="${E(wa(ask(LGM.pick(p, '等级') + ' ' + p['价格'])))}" target="_blank" rel="noopener">${E(L('洽谈', 'Enquire'))}</a></td>`).join('')}</tr></tfoot></table></div></details>` : ''}
      </div>
      <div class="sec"><div class="label">HALL OF MERIT // ${E(L('历届支持伙伴', 'PAST PATRONS'))}</div><div class="sec-h"><h2>${E(L('谢谢一路相挺的你们', 'PATRONS & BRAND ALLIES'))}</h2></div>${allies()}</div>
      </div>
      <div class="stage-band hidden" id="donate"></div>
      <div class="wrap">
      <div class="sec slip"><div class="slip-top"><span>${E(L('赞助联络单', 'DISPATCH TRANSMISSION DOCK // PATRONAGE SLIP'))}</span><span>${E(L('随时联络', 'STATUS: ACTIVE'))}</span></div>
        <div class="slip-body"><div><span class="tag y">${E(L(`第 ${cur} 届赞助`, `FORM SERIAL #LGM-SPON-${cur}`))}</span>
          <h2>${E(L('联络赞助组', 'PLEDGE YOUR PATRONAGE'))}</h2><p>${E(L('WhatsApp 我们，告诉我们你的品牌和想要的配套，赞助组 24 小时内回复。', 'WhatsApp us with your brand and the package you like; we reply within 24 hours.'))}</p>
          <div class="btns" style="margin-top:14px"><a class="btn r" href="${E(wa(ask()))}" target="_blank" rel="noopener">▶ ${E(L('WhatsApp 赞助组', 'WHATSAPP US'))}</a></div>
          <div class="note">${E(L('确认后请准备：高清 logo（PNG / AI）、品牌简介、想宣传的资讯或影片。', 'After confirming: hi-res logo, brand intro and any promo material.'))}</div></div>
          <dl>${[[L('联络人', 'CONTACT'), LGM.setting(d, 'sponsor_contact_name')], ['WHATSAPP', waNum ? '+' + waNum : ''], ['EMAIL', s.sponsor_email || s.email], [L('音乐会', 'CONCERT'), LGM.setting(d, 'concert_title') ? `《${LGM.setting(d, 'concert_title')}》` : ''], [L('日期', 'DATE'), ymd(parseDT(s.concert_datetime))], [L('地点', 'VENUE'), LGM.setting(d, 'venue')]]
            .filter(([, v]) => v).map(([k, v]) => `<div><dt>${E(k)}</dt><dd>${E(v)}</dd></div>`).join('')}</dl></div></div>
      ${tc.length ? `<div class="sec"><div class="label">FINE PRINT // ${E(L('条款与细则', 'TERMS'))}</div>${tc.map((r) => `<details class="fq"><summary>${E(LGM.pick(r, '标题'))}</summary><div>${E(LGM.pick(r, '内容'))}</div></details>`).join('')}</div>` : ''}
    </div>`;
  };

  P.about = () => {
    const t = (d.terms || []).find((r) => String(r['届数']) === cur) || {};
    const crew = (d.committee || []).filter((r) => String(r['届数']) === cur && r['成员'] && !/组/.test(r['职位_zh'] || '') && deptOf(r) !== '乐手组').sort(LGM.byOrder);
    const origin = LGM.setting(d, 'origin');
    return `<div class="wrap">
      <div class="issue"><span>DISPATCH #LGM-USM-${E(cur)} // ABOUT</span><span>SERIAL: ${E(cur)}-ABOUT</span></div>
      <div class="head"><div><span class="tag y">EST. 2000 · USM ENGINEERING CAMPUS</span>
        <h1 style="font-size:clamp(34px,5.2vw,62px)">${E(L('力量虽小，', 'SMALL BUT'))}<br><span class="hl">${E(L('也朝音乐梦生长。', 'GROWING.'))}</span></h1>
        <p style="margin-top:14px">${E(LGM.setting(d, 'about') || '')}</p></div>
        <div class="about-logo"><img src="${(window.LGM_BASE || '')}assets/img/logo.png" alt="小草颂 LGM logo"><span class="mo-seal" aria-hidden="true">小草<br>颂印</span><span class="about-est">EST. 2000</span></div></div>
      <div class="sec"><div class="label">${E(L('核心理念', 'CORE IDEAS'))}</div>
        <div class="tiers">
          <div class="idea"><div class="idea-top"><span class="tag r">${E(L('其一', 'STUB #01'))}</span><span class="mono" style="font-size:11px;font-weight:700">MISSION</span></div><h3>${E(L('使命', 'Mission'))}</h3><p>${E(LGM.setting(d, 'mission') || '')}</p><div class="idea-foot"><span>AUTH: LGM-${E(cur)}</span><span>ORIGINAL MUSIC FIRST</span></div></div>
          <div class="idea"><div class="idea-top"><span class="tag c">${E(L('其二', 'STUB #02'))}</span><span class="mono" style="font-size:11px;font-weight:700">VISION</span></div><h3>${E(L('愿景', 'Vision'))}</h3><ul>${LGM.split(LGM.setting(d, 'vision')).map((x) => `<li>${E(x)}</li>`).join('')}</ul><div class="idea-foot"><span>1-ON-1 GUILD</span><span>MENTOR SYSTEM</span></div></div>
        </div></div>
      ${origin ? `<div class="sec"><div class="label">LINER NOTES // ${E(L('梦开始的地方', 'WHERE IT BEGAN'))}</div>
        <div class="slip"><div class="slip-top"><span>FIELD NOTE NO. 2000-GENESIS</span><span>ISSUE #${E(cur)}</span></div>
          <div style="display:grid;grid-template-columns:auto 1fr;gap:24px;padding:20px;align-items:start"><div style="font-size:clamp(56px,8vw,104px);font-weight:700;letter-spacing:-.05em;line-height:.9;background:var(--yellow);border:var(--line) solid var(--ink);padding:6px 12px">2000</div>
          <div>${LGM.split(origin).map((x) => `<p style="font-size:16.5px;line-height:1.9;margin:0 0 10px">${E(x)}</p>`).join('')}<a class="btn sm" href="history.html">${E(L('看历届的故事', 'SEE OUR HISTORY'))} →</a></div></div></div></div>` : ''}
      <div class="sec"><div class="label">CLUB TELEMETRY // ${E(L('社团关键数据', 'KEY NUMBERS'))}</div>${statCells(stat('首页'))}</div>
      ${season()}
      ${crew.length ? `<div class="sec"><div class="label">${E(L(`第 ${cur} 届核心干部`, `${cur}TH EXEC BOARD`))} // EXEC BOARD</div>
        <div class="grid">${crew.map((r, i) => `<div class="pass"><span class="no">${pad(i + 1)}</span><span class="tag ${i === 0 ? 'r' : 'y'}">${E(LGM.pick(r, '职位'))}</span>
          <h3>${E(nm(r['成员']).main)}</h3><div class="en">${E(nm(r['成员']).sub)}</div>${barcode('EXEC-' + cur + '-' + i)}
          <div class="foot"><span>LGM-EXEC-${E(cur)}-${pad(i + 1)}</span><span>${E(t['学年'] || '')}</span></div></div>`).join('')}</div>
        <p style="margin-top:12px"><a class="btn sm" href="history.html">${E(L('全部筹委与历届名册', 'FULL CREW & ROSTER'))} →</a></p></div>` : ''}
      ${recruit()}
    </div>`;
  };

  P.term = () => {
    const terms = (d.terms || []).filter((x) => x['届数']).sort((a, b) => (+b['届数']) - (+a['届数']));
    const want = new URLSearchParams(location.search).get('t') || cur;
    const t = terms.find((x) => String(x['届数']) === String(want)) || terms[0];
    if (!t) return '<div class="wrap sec">—</div>';
    const n = String(t['届数']), i = terms.indexOf(t), newer = terms[i - 1], older = terms[i + 1];
    const isCur = n === cur;
    const dt = parseDT(isCur && s.concert_datetime ? s.concert_datetime : t['日期']);
    const venue = isCur ? (LGM.setting(d, 'venue') || t['地点']) : t['地点'];
    const poster = t['海报'] || (isCur ? s.poster : '');
    const ev = LGM.sortEvents(LGM.live(d.events).filter((r) => String(r['届数']) === n && r['类型'] !== '年度音乐会'));
    const sg = songs.filter((r) => String(r['届数']) === n);
    const crew = (d.committee || []).filter((r) => String(r['届数']) === n && r['成员']).sort(LGM.byOrder);
    const seen = new Set();
    const spons = LGM.live(d.sponsors).filter((r) => String(r['届数']) === n && r['商家名'] && !seen.has(r['商家名']) && seen.add(r['商家名']));
    const vid = LGM.ytId(t['影片_youtube']);
    const merch = LGM.split(t['周边图']);
    document.title = `${LGM.termName(n)}${t['主题_zh'] ? ` 《${t['主题_zh']}》` : ''} · 小草颂 LGM`;
    return `<div class="wrap">
      <div class="issue"><span>ARCHIVE VAULT // GENERATION #${E(n)}</span><span>${E(t['学年'] || '')}</span></div>
      <div class="filters" role="navigation" aria-label="${E(L('届数', 'Generation'))}"><span class="mono">GEN:</span>${terms.map((x) => `<a href="term.html?t=${encodeURIComponent(x['届数'])}" style="border:1.5px solid var(--ink);padding:4px 10px;font-weight:700;font-size:12.5px;text-decoration:none;${x === t ? 'background:var(--yellow)' : 'background:#fff'}" ${x === t ? 'aria-current="page"' : ''}>${E(x['届数'])}</a>`).join('')}</div>
      <div class="gig ${poster ? 'has-poster' : ''}">
        <div class="gig-side"><span class="v">${MO() ? L('第' + zhNum(n) + '届', 'LGM · ' + ord(n)) : 'LITTLEGRAS ' + E(n) + 'TH'}</span><span class="n">${E(n)}<br>GEN</span><span class="mono" style="font-size:11px;writing-mode:vertical-rl;transform:rotate(180deg)">${E(t['学年'] || '')}</span></div>
        <div class="gig-body">
          <div class="tags"><span class="tag k">${E(LGM.termName(n))}</span>${isCur ? `<span class="tag r">● ${E(L('本届', 'CURRENT'))}</span>` : `<span class="tag y">ARCHIVED</span>`}</div>
          <div class="gig-k">★ ${E(n)}TH ANNUAL ORIGINAL MUSIC SHOWCASE</div>
          <h1 class="gig-t" style="margin:4px 0 10px">${E(LGM.termName(n))} ${E(L('音乐创作演绎会', 'Annual Concert'))}</h1>
          ${t['主题_zh'] ? `<div class="gig-theme">《${E(LGM.pick(t, '主题'))}》${LGM.lang === 'zh' && t['主题_en'] ? `<small>${E(t['主题_en'])}</small>` : ''}</div>` : ''}
          <dl class="gig-rows">${[[UNI ? L('日期', 'DATE') : 'DATE // 日期', dt ? ymd(dt) + wk(dt) : t['日期']], [UNI ? L('时间', 'TIME') : 'TIME // 时间', hm(dt)], [UNI ? L('地点', 'VENUE') : 'VENUE // 地点', venue]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${E(v)}</dd></div>`).join('')}</dl>
          ${LGM.split(LGM.pick(t, '简介')).map((x) => `<p style="margin:0 0 10px;line-height:1.75">${E(x)}</p>`).join('')}
          <div class="btns">${t['官方贴文'] ? `<a class="btn y" href="${E(t['官方贴文'])}" target="_blank" rel="noopener">${E(L('官方贴文', 'OFFICIAL POST'))} ↗</a>` : ''}
            ${t['播放清单'] ? `<a class="btn" href="${E(t['播放清单'])}" target="_blank" rel="noopener">▶ ${E(L('演出播放清单', 'LIVE PLAYLIST'))}</a>` : ''}</div>
        </div>
        <div class="gig-stub">${poster ? `<div style="border:2px solid var(--ink);background:#fff;padding:6px">${LGM.imgTag(poster, 'Poster', '')}</div>` : ''}
          ${barcode('LGM-ARCHIVE-' + n)}<div class="foot mono">SERIAL: LGM-${E(n)}-${dt ? dt.getFullYear() : 'TBA'}</div></div>
      </div>
      ${vid ? `<div class="sec"><div class="label">FULL CONCERT TAPE // ${E(L('完整录影', 'FULL RECORDING'))}</div>
        <div class="box" style="padding:8px"><div style="aspect-ratio:16/9"><iframe style="width:100%;height:100%;border:0" src="https://www.youtube-nocookie.com/embed/${vid}?rel=0" title="${E(LGM.termName(n))}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div></div></div>` : ''}
      ${ev.length ? `<div class="sec"><div class="label">GIG STUBS // ${E(L('这一届的活动', 'EVENTS THIS YEAR'))}</div><div class="grid">${ev.map(evCard).join('')}</div></div>` : ''}
      ${sg.length ? `<div class="sec"><div class="sec-h"><h2>TRACKLIST <em>// ${E(L('这一届的歌', 'SONGS'))}</em></h2><span class="tag">${sg.length} TRACKS</span></div><div class="grid">${sg.map(songStub).join('')}</div></div>` : ''}
      ${merch.length ? `<div class="sec film"><div class="label">MERCH TABLE // ${E(L('本届周边', 'MERCHANDISE'))}</div>
        ${LGM.pick(t, '周边说明') ? `<p style="margin:0 0 6px;color:#ddd">${E(LGM.pick(t, '周边说明'))}</p>` : ''}
        <div class="frames">${merch.map((m, k) => `<div class="frame"><span class="fno">ITEM #${pad(k + 1)}</span>${LGM.imgTag(m, 'Merch', '')}</div>`).join('')}</div></div>` : ''}
      ${t['团照'] || crew.length ? `<div class="sec"><div class="label">CREW // ${E(L('这一届的筹委', 'COMMITTEE'))}</div>
        ${t['团照'] ? `<div class="crew-photo" style="margin-bottom:18px">${LGM.imgTag(t['团照'], 'Committee', '')}<span class="cap">${E(t['学年'] || '')} COMMITTEE</span></div>` : ''}
        ${crewGroups(crew).map((g) => `${deptLabel(g.k, g.rows.length)}<div class="grid">${g.rows.map((r) => { const k = crew.indexOf(r); return `<div class="pass"><span class="no">${pad(k + 1)}</span><span class="tag ${k === 0 ? 'r' : 'y'}">${E(LGM.pick(r, '职位'))}</span><h3>${E(nm(r['成员']).main)}</h3>${nm(r['成员']).sub ? `<div class="en">${E(nm(r['成员']).sub)}</div>` : ''}${barcode('P-' + n + '-' + k)}<div class="foot"><span>LGM-${E(n)}-${pad(k + 1)}</span><span>${E(g.k ? L(g.k, DEPT_EN[g.k] || g.k).toUpperCase() : 'ALL ACCESS')}</span></div></div>`; }).join('')}</div>`).join('')}</div>` : ''}
      ${spons.length ? `<div class="sec"><div class="label">PATRONS // ${E(L('这一届的赞助伙伴', 'SPONSORS'))}</div><div class="allies">${spons.map((r) => `<div class="ally">${r['logo'] ? LGM.imgTag(r['logo'], r['商家名'], '') : ''}<b>${E(r['商家名'])}</b><small>${tierName(r['等级'])}</small></div>`).join('')}</div></div>` : ''}
      </div>
      <div class="stage-band hidden" id="term-donors"></div>
      <div class="wrap"><div class="sec" style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
        ${older ? `<a class="btn" href="term.html?t=${encodeURIComponent(older['届数'])}">← ${E(LGM.termName(older['届数']))}</a>` : '<span></span>'}
        <a class="btn y" href="history.html">${E(L('回到历届', 'BACK TO HISTORY'))}</a>
        ${newer ? `<a class="btn" href="term.html?t=${encodeURIComponent(newer['届数'])}">${E(LGM.termName(newer['届数']))} →</a>` : '<span></span>'}</div></div>`;
  };

  /* ---------- 互动：筛选、搜寻 ---------- */
  function wire() {
    setTimeout(() => LGM.fun && LGM.fun(app, MO()), 0);
    app.querySelectorAll('.ticker .run').forEach((r) => LGM.marquee(r, 45));
    document.getElementById('more-t')?.addEventListener('click', (e) => {
      const b = e.currentTarget, open = b.getAttribute('aria-expanded') !== 'true';
      app.querySelectorAll('#tracks .extra').forEach((x) => x.classList.toggle('hidden', !open));
      b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Show fewer ↑' : `Show all ${b.dataset.n} songs ↓`;
      if (!open) document.getElementById('tracks').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.getElementById('miles-more')?.addEventListener('click', (e) => { app.querySelectorAll('#miles .old').forEach((x) => x.classList.remove('hidden')); e.target.closest('.more').remove(); });
    app.querySelectorAll('.mo-scroll, .nb-film').forEach((sc) => {
      const box = sc.querySelector('.mo-scroll-in, .frames');
      sc.querySelectorAll('.mo-nav').forEach((b) => b.addEventListener('click', () => box.scrollBy({ left: (b.classList.contains('next') ? 1 : -1) * box.clientWidth * 0.8, behavior: 'smooth' })));
      let down = null, moved = false;
      box.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = { x: e.clientX, l: box.scrollLeft }; moved = false; });
      window.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 5) { moved = true; box.classList.add('dragging'); } box.scrollLeft = down.l - dx; });
      window.addEventListener('pointerup', () => { down = null; box.classList.remove('dragging'); });
      box.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
      box.addEventListener('dragstart', (e) => e.preventDefault());
    });
    // 活动类型筛选
    app.querySelectorAll('.filters button[data-f]').forEach((b) => b.addEventListener('click', () => {
      app.querySelectorAll('.filters button[data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const f = b.dataset.f;
      app.querySelectorAll('.term-block').forEach((blk) => {
        let n = 0;
        blk.querySelectorAll('.stub').forEach((c) => { const ok = !f || c.dataset.type === f; c.classList.toggle('hidden', !ok); n += ok; });
        blk.classList.toggle('hidden', !n);
      });
    }));
    // 歌曲筛选
    app.querySelectorAll('.filters button[data-y]').forEach((b) => b.addEventListener('click', () => {
      app.querySelectorAll('.filters button[data-y]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const y = b.dataset.y;
      document.getElementById('more')?.parentElement.remove(); document.getElementById('more-t')?.parentElement.remove();
      app.querySelectorAll('#tracks .trk').forEach((c) => c.classList.toggle('hidden', !!y && (y === 'award' ? c.dataset.award !== '1' : c.dataset.year !== y)));
    }));
    const sq = document.getElementById('song-q');
    if (sq) sq.addEventListener('input', () => {
      const v = sq.value.trim().toLowerCase();
      document.getElementById('more')?.parentElement.remove(); document.getElementById('more-t')?.parentElement.remove();
      app.querySelectorAll('.filters button[data-y]').forEach((x) => x.setAttribute('aria-pressed', String(!x.dataset.y)));
      app.querySelectorAll('#tracks .trk').forEach((c) => c.classList.toggle('hidden', !!v && !c.textContent.toLowerCase().includes(v)));
    });
    document.getElementById('more')?.addEventListener('click', (e) => { app.querySelectorAll('#tracks .extra').forEach((x) => x.classList.remove('hidden')); e.target.parentElement.remove(); });
    // 名册搜寻 + 届数筛选
    const q = document.getElementById('q');
    let tf = '';
    const filt = () => {
      const v = (q ? q.value : '').trim().toLowerCase(); let n = 0;
      app.querySelectorAll('#roster tr').forEach((tr) => { const ok = (!tf || tr.dataset.t === tf) && (!v || tr.textContent.toLowerCase().includes(v)); tr.classList.toggle('hidden', !ok); n += ok; });
      const c = document.getElementById('roster-n'); if (c) c.textContent = L(`${n} 个名字`, `${n} RECORDS`);
      if (v || tf) { app.querySelector('.roster-wrap')?.classList.remove('clamp'); document.getElementById('roster-more')?.closest('.more')?.remove(); }
    };
    if (q) q.addEventListener('input', filt);
    document.getElementById('roster-more')?.addEventListener('click', (e) => { app.querySelector('.roster-wrap')?.classList.remove('clamp'); e.target.closest('.more').remove(); });
    app.querySelectorAll('.filters button[data-t]').forEach((b) => b.addEventListener('click', () => {
      app.querySelectorAll('.filters button[data-t]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      tf = b.dataset.t; filt();
    }));
  }

  // 试听弹窗：按外面或 Esc 就关掉（lgm-modal-close）
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.is-playing')) LGM.onLangStop && LGM.onLangStop(); });
  document.addEventListener('click', (e) => {
    const p = document.querySelector('#tracks .stub.is-playing'); if (!p || !MO()) return;
    if (!e.target.closest('.is-playing .cover') && !e.target.closest('.listen')) LGM.onLangStop && LGM.onLangStop();
  });
  // 墨韵：英文小标只留中文那半；标题中英对调（中文大、英文小）
  function polish() {
    if (!MO()) return;
    // 小标「ENGLISH // 中文」：中文版留中文那半，英文版留翻译那半（最后一段）
    app.querySelectorAll('.label').forEach((el) => {
      const parts = el.textContent.split('//').map((x) => x.trim()).filter(Boolean);
      const z = EN() ? parts[parts.length - 1] : parts.find((x) => CJK.test(x));
      if (parts.length > 1 && z) el.textContent = z;
    });
    // 标题「ENGLISH <em>// 中文</em>」：中文版中文变大、英文变小字
    app.querySelectorAll('.sec-h h2').forEach((h) => {
      const em = h.querySelector('em'); if (!em || !/^\s*\/\//.test(em.textContent)) return;
      const z = em.textContent.replace(/^\s*\/\/\s*/, '').trim();
      const en = h.textContent.replace(em.textContent, '').trim();
      if (EN()) em.textContent = z; // 英文：主标题不动，小字拿掉「//」
      else if (CJK.test(z) && !CJK.test(en)) { h.textContent = z; const sm = document.createElement('em'); sm.textContent = en; h.appendChild(sm); }
    });
  }
  function render() {
    timers.forEach(clearInterval); timers = [];
    document.documentElement.lang = LGM.lang === 'en' ? 'en' : 'zh-Hans';
    const th = document.getElementById('theme');
    if (th && !UNI) { const want = MO() ? 'moyun' : 'campus'; if (!th.href.includes(want + '.css')) th.href = th.href.replace(/(moyun|campus)\.css/, want + '.css'); }
    document.documentElement.dataset.theme = MO() ? 'moyun' : 'campus';
    chrome();
    app.innerHTML = (P[page] || P.index)();
    document.querySelectorAll('[data-pre]').forEach((el) => el.removeAttribute('data-pre')); // 预先画好的内容已被换掉
    polish();
    startCountdown();
    wire();
    runAllies();
    const don = document.getElementById('donate');
    if (don && LGM.donorBlock) LGM.donorBlock(don, d, { cta: !!LGM.setting(d, 'donation') });
    const td = document.getElementById('term-donors');
    if (td && LGM.donorBlock) { const tt = new URLSearchParams(location.search).get('t') || cur; LGM.donorBlock(td, d, { term: String(tt) }); }
  }
  render();
  LGM.onLang(render);
  // 背景读到较新的 Sheet 资料：访客还没开始捲动 / 点东西才重画，免得画面跳走
  let touched = false;
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => addEventListener(ev, () => { touched = true; }, { once: true, passive: true }));
  LGM.onFresh && LGM.onFresh((nd) => {
    d = nd; s = d.settings; cur = String(s.current_term || '');
    waNum = String(s.sponsor_whatsapp || '').replace(/\D/g, '');
    songs = LGM.live(d.songs).filter((r) => r['歌名']);
    if (!touched && scrollY < 80) render();
  });
})();
