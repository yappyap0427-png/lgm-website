/* 小草颂 LGM — 历届筹委的版面。共用的小工具和资料从 K 拿（assets/js/site.js 提供）。 */
(LGM.pages = LGM.pages || {}).history = (K) => {
  const { d, s, L, E, cur, pad, nm, DEPT_EN, crewGroups, deptLabel, zhNum, barcode, parseDT, ymd, head, songs, recruit } = K;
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
