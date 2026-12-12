/* 小草颂 LGM — 每届档案（term.html?t=届数）的版面。共用的小工具和资料从 K 拿（assets/js/site.js 提供）。 */
(LGM.pages = LGM.pages || {}).term = (K) => {
  const { d, s, page, L, E, cur, pad, nm, ord, DEPT_EN, crewGroups, deptLabel, zhNum, barcode, parseDT, ymd, wk, hm, film, evCard, songs, songStub, tierName, allies } = K;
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
      <div class="gig-side"><span class="v">${L('第' + zhNum(n) + '届', 'LGM · ' + ord(n))}</span><span class="n">${E(n)}<br>GEN</span><span class="mono" style="font-size:11px;writing-mode:vertical-rl;transform:rotate(180deg)">${E(t['学年'] || '')}</span></div>
      <div class="gig-body">
        <div class="tags"><span class="tag k">${E(LGM.termName(n))}</span>${isCur ? `<span class="tag r">● ${E(L('本届', 'CURRENT'))}</span>` : `<span class="tag y">ARCHIVED</span>`}</div>
        <div class="gig-k">★ ${E(n)}TH ANNUAL ORIGINAL MUSIC SHOWCASE</div>
        <h1 class="gig-t" style="margin:4px 0 10px">${E(LGM.termName(n))} ${E(L('音乐创作演绎会', 'Annual Concert'))}</h1>
        ${t['主题_zh'] ? `<div class="gig-theme">《${E(LGM.pick(t, '主题'))}》${LGM.lang === 'zh' && t['主题_en'] ? `<small>${E(t['主题_en'])}</small>` : ''}</div>` : ''}
        <dl class="gig-rows">${[[L('日期', 'DATE'), dt ? ymd(dt) + wk(dt) : t['日期']], [L('时间', 'TIME'), hm(dt)], [L('地点', 'VENUE'), venue]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${E(v)}</dd></div>`).join('')}</dl>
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
