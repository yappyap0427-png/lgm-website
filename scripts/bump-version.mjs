// 自动更新 HTML 里 css / js 的版本号（?v=...），让访客的浏览器一定拿到最新档案
// 版本号 = 所有 css / js 内容算出来的指纹：档案没改就不会变，所以可以放心重复跑
// GitHub Actions 在 main 有 css / js 变动时自动跑；也可以手动：node scripts/bump-version.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const files = ['assets/css/', 'assets/js/'].flatMap((dir) =>
  readdirSync(new URL(dir, root)).filter((f) => /\.(css|js)$/.test(f)).sort().map((f) => dir + f));
const h = createHash('sha1');
for (const f of files) h.update(f).update(readFileSync(new URL(f, root)));
const v = h.digest('hex').slice(0, 10);

let changed = 0;
const pages = [...readdirSync(root).filter((x) => x.endsWith('.html')),
  ...(existsSync(new URL('preview/', root)) ? readdirSync(new URL('preview/', root)).filter((x) => x.endsWith('.html')).map((x) => 'preview/' + x) : [])];
for (const f of pages) {
  const url = new URL(f, root), old = readFileSync(url, 'utf8');
  const next = old.replace(/(\.(?:css|js)\?v=)[\w-]+/g, `$1${v}`);
  if (next !== old) { writeFileSync(url, next); changed++; }
}
console.log(`版本号 ${v}，更新了 ${changed} 个 HTML`);
