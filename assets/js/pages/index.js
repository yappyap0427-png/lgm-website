/* 小草颂 LGM — 首页的版面。共用的小工具和资料从 K 拿（assets/js/site.js 提供）。 */
(LGM.pages = LGM.pages || {}).index = (K) => {
  const { d, s, L, E, cur, num, pad, parseDT, stat, statCells, gigTicket, film, songs, songStub, featured, allies, recruit } = K;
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
        ${gigTicket()}
      </section>`;
  }

  const ev = LGM.sortEvents(LGM.live(d.events)).reverse();
  const feat = songs.filter((r) => LGM.on(r['精选']));
  const raw = String(s.donation_progress || '').replace('%', '').trim();
  return `<div class="wrap">
    ${moHero(feat)}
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
