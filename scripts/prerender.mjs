// 预先画好每一页（中文版），写进 HTML 的 <!--pre--> ... <!--/pre--> 之间
// 好处：搜索引擎看得到内容；第一次来的访客不用先看 LOADING…（JS 画好后会换成最新资料）
// 每天同步完 Sheet 之后由 GitHub Actions 自动跑。手动：npm i --no-save playwright && npx playwright install chromium && node scripts/prerender.mjs
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
// term.html 不预先画：网址 ?t=25 会看不同届，先显示本届反而会误导
const PAGES = ['index', 'events', 'music', 'history', 'about', 'partners'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

// 本机小伺服器：只读网站资料夹里的档案
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = join(ROOT, path || 'index.html');
  if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;

// 把互动层加上的出场动画状态拿掉，存成「静止」的样子
const clean = (html) => html
  .replace(/\s(?:data-fx|data-counted)="[^"]*"/g, '')
  .replace(/\sclass="([^"]*)"/g, (m, c) => { const k = c.split(/\s+/).filter((x) => x && !/^fx-(card|head|in|pop)$/.test(x)).join(' '); return k ? ` class="${k}"` : ''; })
  .replace(/--fxd:\s*\d+ms;?\s*/g, '')
  .replace(/\sstyle=""/g, '');

const browser = await chromium.launch();
let changed = 0;
try {
  for (const page of PAGES) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('lgm-lang', 'zh'); } catch (e) { /* */ } });
    // 只用 data/data.json（刚同步好的备份），外部连结一律不载，结果才稳定
    await ctx.route((url) => !url.href.startsWith(base), (r) => r.abort());
    const pg = await ctx.newPage();
    const errors = [];
    pg.on('pageerror', (e) => errors.push(e.message));
    await pg.goto(base + page + '.html');
    await pg.waitForFunction(() => document.documentElement.dataset.source && !document.querySelector('#app[data-pre]'), null, { timeout: 30000 });
    await pg.waitForTimeout(500);
    if (errors.length) throw new Error(`${page}: ${errors.join('; ')}`);
    const parts = await pg.evaluate(() => {
      const cd = document.getElementById('cd'); if (cd) cd.innerHTML = '';
      return { top: document.getElementById('top').innerHTML, app: document.getElementById('app').innerHTML, foot: document.getElementById('foot').innerHTML };
    });
    await ctx.close();

    const file = join(ROOT, page + '.html'), old = readFileSync(file, 'utf8');
    let n = 0;
    const next = old.replace(/(<(?:div|main) id="(top|app|foot)" data-pre><!--pre-->)[\s\S]*?(<!--\/pre-->)/g, (m, a, id, b) => { n++; return a + clean(parts[id]).trim() + b; });
    if (n !== 3) throw new Error(`${page}.html 找不到 3 个 <!--pre--> 位置（找到 ${n} 个）`);
    if (next !== old) { writeFileSync(file, next); changed++; }
    console.log(`${page}: ${Math.round(parts.app.length / 1024)}KB`);
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`更新了 ${changed} 个 HTML`);
