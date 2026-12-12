/* 小草颂 LGM — 年度活动的版面。共用的小工具和资料从 K 拿（assets/js/site.js 提供）。 */
(LGM.pages = LGM.pages || {}).events = (K) => {
  const { d, s, L, E, cur, head, gigTicket, season, film, evCard } = K;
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
