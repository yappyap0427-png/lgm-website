// ===== 网站设定：一般只需要改这里 =====
// Google Sheet 的 ID（网址 /d/ 和 /edit 之间那串）
// Sheet 需要设成「知道连结的任何人 → 检视者」
window.LGM_CONFIG = {
  sheetId: '1LABBTTJHO2lmUwbuvhg8TLqOj8EO4l_NXpRhTbGMwB8',
  tabs: ['settings', 'stats', 'terms', 'events', 'songs', 'awards_other', 'packages', 'package_benefits', 'ads',
         'other_packages', 'terms_conditions', 'audience', 'media', 'sponsors', 'committee', 'members', 'donors'],
  // 第一次来的访客：读 Google Sheet 超过这个时间（毫秒）就先用 data/data.json 备份画出来，Sheet 到了再自动更新
  timeoutMs: 3000
};
