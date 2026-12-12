/* 小草颂 LGM — 音乐作品的版面。共用的小工具和资料从 K 拿（assets/js/site.js 提供）。 */
(LGM.pages = LGM.pages || {}).music = (K) => {
  const { d, s, L, E, cur, pad, head, songs, songStub, featured } = K;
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
