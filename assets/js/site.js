/* 小草颂 LGM — 网站共用部分：读资料、页首页尾、共用元件（票根、歌曲卡、赞助墙…）、互动、画面更新。
   每一页自己的版面在 assets/js/pages/<页名>.js（<body data-page="..."> 决定画哪一页），
   共用工具打包成 K 传给各页。资料来自 Google Sheet（LGM.load）。 */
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
  // 中英文都用墨韵外观，只换文字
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
  const statCells = (rows, ar) => ar
    ? `<div class="mo-stats ar">${rows.slice(0, 4).map((r) => `<div><b>${E(r['数字'])}${E(r['后缀'] || '')}</b><span>${E(LGM.pick(r, '名称'))}</span>${EN() ? '' : `<small>${zhBig(r['数字'], r['后缀'])}</small>`}</div>`).join('')}</div>`
    : EN() ? `<div class="mo-stats ar">${rows.slice(0, 4).map((r) => `<div><b>${E(r['数字'])}${E(r['后缀'] || '')}</b><span>${E(LGM.pick(r, '名称'))}</span></div>`).join('')}</div>`
    : `<div class="mo-stats">${rows.slice(0, 4).map((r) => `<div><b>${zhBig(r['数字'], r['后缀'])}</b><span>${E(LGM.pick(r, '名称'))}</span><small>${E(r['数字'])}${E(r['后缀'] || '')}</small></div>`).join('')}</div>`;
  const head = ({ intro, side, mo }) => `
    <div class="mo-head"><div class="mo-head-t"><div class="mo-kick">${E(L(mo.k, mo.ke))}</div><h1>${E(L(mo.t, mo.te))}</h1>${intro ? `<p>${intro}</p>` : ''}${side || ''}</div>
      <div class="mo-head-v" aria-hidden="true"><span class="v">${E(mo.v)}</span><span class="mo-seal">小草<br>颂印</span></div></div>`;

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
    const yr = new Date().getFullYear() + 1;
    const joinU = s.join_form_url || s.instagram;
    const navTxt = (zh, en) => (EN() ? en[0] + en.slice(1).toLowerCase() : zh);
    document.getElementById('top').innerHTML = `<header class="hdr"><div class="wrap">
          <a class="brand" href="index.html"><img src="${(window.LGM_BASE || '')}assets/img/logo.png" alt="小草颂 LGM logo">
            <span><b>小草颂</b><small>LitleGras Music Club · ${L('理大工程系分院', 'USM Engineering Campus')}</small></span></a>
          <nav class="nav" aria-label="${E(L('主选单', 'Main menu'))}">${NAV.map(([k, h, zh, en]) => `<a href="${h}" class="${page === k ? 'on' : ''}" ${page === k ? 'aria-current="page"' : ''}>${navTxt(zh, en)}</a>`).join('')}</nav>
          <button class="lang" type="button" aria-label="切换语言 / Switch language">${EN() ? '中文' : 'EN'}</button>
          <a class="join" href="${E(joinU || 'about.html')}" ${joinU ? 'target="_blank" rel="noopener"' : ''}>${L('加入我们', 'Join us')}</a>
        </div></header>`
;
    document.querySelector('.lang').addEventListener('click', () => LGM.toggleLang());
    const soc = [['Instagram', s.instagram], ['Facebook', s.facebook], ['YouTube', s.youtube], [L('小红书', 'Xiaohongshu'), s.xiaohongshu]].filter(([, u]) => u).map(([n, u]) => `<a href="${E(u)}" target="_blank" rel="noopener">${n}</a>`).join('');
    const mail = s.email ? `<p class="mono" style="font-size:12px">✉ <a href="mailto:${E(s.email)}">${E(s.email)}</a></p>` : '';
    document.getElementById('foot').innerHTML = `<footer class="ftr mo-ftr"><div class="wrap">
        <div class="mo-ftr-top"><span class="cao" aria-hidden="true">小草颂</span><div class="q"><p class="slogan" lang="en">No Music, No Life!</p><p class="motto">${L('力量虽小，也朝音乐梦生长。', 'Small as grass, still growing toward the music.')}</p></div><span class="mo-seal" aria-hidden="true">小草<br>颂印</span></div>
        <div class="ftr-main">
          <div><p>${E(LGM.setting(d, 'about') || '').slice(0, 160)}…</p>${mail}</div>
          <div><h4>${L('栏目', 'Explore')}</h4><nav>${NAV.map(([, h, zh, en]) => `<a href="${h}">${navTxt(zh, en)}</a>`).join('')}</nav></div>
          <div><h4>${L('关注我们', 'Follow us')}</h4><p>${L('演出、招新和新歌，都会第一时间在这里公布。', 'Gigs, recruitment and new songs are announced here first.')}</p><div class="soc">${soc}</div></div>
        </div>
        <div class="ftr-bot"><span>${EN() ? `© 2000–${yr}` : `© 二〇〇〇—${zhDig(yr)}`} 小草颂 LitleGras Music Club</span><span>${L('理大工程系分院 · 槟城', 'USM Engineering Campus · Penang')}</span></div>
      </div></footer>`;
    let tb = document.getElementById('tabbar');
    if (!tb) { tb = document.createElement('nav'); tb.id = 'tabbar'; tb.className = 'tabbar'; tb.setAttribute('aria-label', 'Tab'); document.body.appendChild(tb); }
    tb.innerHTML = NAV.map(([k, h, zh, en]) => `<a href="${h}" class="${page === k ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${L(TAB_ZH[k] || zh.slice(0, 2), en[0] + en.slice(1).toLowerCase())}</a>`).join('');
    document.querySelectorAll('.ticker .run').forEach((r) => LGM.marquee(r, 45));
  }
  const runAllies = () => app.querySelectorAll('.ally-run').forEach((r) => LGM.marquee(r, 38));

  /* ---------- 大门票：本届音乐会 ---------- */
  function gigTicket() {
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
        <h3>${E(a)}</h3><div class="stub-foot"><span>${qi(i + 1)}</span><span>${E(L('常年', 'ANNUAL'))}</span></div></div>`; }).join('')}</div></div>`;
  }

  /* ---------- 底片：活动照片 ---------- */
  function film(rows) {
    const ev = rows.filter((r) => r['封面']).slice(0, 10);
    if (!ev.length) return '';
    return `<div class="sec"><div class="sec-h"><h2>${L('现场留影<em>STAGE MOMENTS</em>', 'Stage moments<em>现场留影</em>')}</h2><span class="mo-note">${L('按两边卷轴，或直接拖动 ⇆', 'Use the arrows, or drag ⇆')}</span></div>
      <div class="mo-scroll"><button type="button" class="mo-nav prev" aria-label="${L('上一张', 'Previous')}">‹</button><button type="button" class="mo-nav next" aria-label="${L('下一张', 'Next')}">›</button><div class="mo-scroll-in">${ev.map((r) => `<a class="mo-pic" href="${r['连结'] ? E(r['连结']) : 'events.html'}" ${r['连结'] ? 'target="_blank" rel="noopener"' : ''}>${LGM.imgTag(r['封面'], LGM.pick(r, '名称'), '')}<span class="cap">${E(LGM.pick(r, '名称'))}</span><small>${E(String(r['日期'] || '').slice(0, 7).replace('-', '.'))}</small></a>`).join('')}</div></div></div>`;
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
      <div class="stub-top"><span class="tag ${award ? 'r' : 'k'}">${award ? E(L('金锋奖', 'AWARD')) : E(r['年份'] || 'LGM')}</span><span class="mono" style="font-size:11px;font-weight:700">${qi(i + 1)}</span></div>
      <h3>《${E(r['歌名'])}》</h3>
      <div class="en">${E([r['拼音'] || r['英文名'], r['年份'], r['届数'] ? LGM.termName(r['届数']) : ''].filter(Boolean).join(' · '))}</div>
      ${award ? `<p><b>${E(L('荣誉', 'HONOUR'))}:</b> ${E(award)}</p>` : ''}
      ${credits ? `<dl class="credits" style="margin-bottom:10px">${credits}</dl>` : ''}
      <div class="stub-foot"><span>${E(r['作曲'] ? L('曲 · ', 'Music · ') + r['作曲'] : L('小草颂原创', 'LGM original'))}</span>
        <span class="acts">${id ? `<button type="button" class="btn y sm listen" data-id="${id}" data-from="${from}" data-len="${len}" aria-label="${E(L('试听', 'Play'))}：${E(r['歌名'])}">▶ ${E(L('试听', 'PLAY'))}</button><a class="btn sm" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${E(L('完整', 'FULL'))}</a>` : ''}</span></div>
    </div>`;
  };
  function featured(r) {
    if (!r) return '';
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

  // 给各页（assets/js/pages/*.js）用的共用工具。资料（d、s、cur…）用 getter，Sheet 更新后各页拿到的是最新的
  const K = { page, L, E, num, wa, pad, nm, EN, MONTH, ord, cnum, qi, DEPT_EN, deptOf, crewGroups, deptLabel, CJK, zhNum, zhDig, zhBig, barcode, parseDT, ymd, wk, hm, ticker, stat, statCells, head, gigTicket, icsHref, season, film, evCard, songStub, featured, TIER_EN, tierName, allies, recruit,
    get d() { return d; }, get s() { return s; }, get cur() { return cur; }, get songs() { return songs; }, get waNum() { return waNum; } };

  /* ---------- 互动：筛选、搜寻 ---------- */
  function wire() {
    // 互动层 fun.js 排在后面载入：画面先好、fun.js 还没到的话先记下来，fun.js 一到就补上（以前会直接跳过，要重新载入才有互动）
    setTimeout(() => { if (LGM.fun) LGM.fun(app); else LGM.funWaiting = app; }, 0);
    app.querySelectorAll('.ticker .run').forEach((r) => LGM.marquee(r, 45));
    document.getElementById('more-t')?.addEventListener('click', (e) => {
      const b = e.currentTarget, open = b.getAttribute('aria-expanded') !== 'true';
      app.querySelectorAll('#tracks .extra').forEach((x) => x.classList.toggle('hidden', !open));
      b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Show fewer ↑' : `Show all ${b.dataset.n} songs ↓`;
      if (!open) document.getElementById('tracks').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.getElementById('miles-more')?.addEventListener('click', (e) => { app.querySelectorAll('#miles .old').forEach((x) => x.classList.remove('hidden')); e.target.closest('.more').remove(); });
    app.querySelectorAll('.mo-scroll').forEach((sc) => {
      const box = sc.querySelector('.mo-scroll-in');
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
    const p = document.querySelector('#tracks .stub.is-playing'); if (!p) return;
    if (!e.target.closest('.is-playing .cover') && !e.target.closest('.listen')) LGM.onLangStop && LGM.onLangStop();
  });
  // 小标、标题的中英文整理
  function polish() {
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
    chrome();
    app.innerHTML = (LGM.pages && LGM.pages[page] ? LGM.pages[page](K) : '');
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
