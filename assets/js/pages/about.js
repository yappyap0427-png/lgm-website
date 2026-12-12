/* 小草颂 LGM — 关于我们的版面。共用的小工具和资料从 K 拿（assets/js/site.js 提供）。 */
(LGM.pages = LGM.pages || {}).about = (K) => {
  const { d, L, E, cur, pad, nm, deptOf, barcode, stat, statCells, head, season, recruit } = K;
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
