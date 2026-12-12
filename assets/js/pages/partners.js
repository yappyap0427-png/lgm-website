/* 小草颂 LGM — 赞助支持的版面。共用的小工具和资料从 K 拿（assets/js/site.js 提供）。 */
(LGM.pages = LGM.pages || {}).partners = (K) => {
  const { d, s, L, E, cur, num, waNum, wa, ord, cnum, zhNum, barcode, parseDT, ymd, stat, statCells, head, allies } = K;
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
          <div class="top"><span class="tag ${rec ? 'r' : 'y'}">${rec ? E(L('推荐', 'RECOMMENDED')) : E(L('配套', 'TIER'))} ${cnum(i + 1)}</span><span>STUB TYPE: ${E(String(p.code || '').toUpperCase())}</span></div>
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
