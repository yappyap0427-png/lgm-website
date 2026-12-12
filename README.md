# 小草颂 LGM 官网

## 🔗 常用连结（交接时先看这里）

| 要做什么 | 连结 |
| --- | --- |
| 看网站 | https://yappyap0427-png.github.io/lgm-website/ |
| **改网站内容**（Google Sheet 后台） | https://docs.google.com/spreadsheets/d/1LABBTTJHO2lmUwbuvhg8TLqOj8EO4l_NXpRhTbGMwB8/edit |
| **新增活动**（手机填表单就好） | https://docs.google.com/forms/d/e/1FAIpQLSe5fM4vtPR4jaRPRhHW8vodg-w1SDZ-uCpZ_V0KQMektWoI2w/viewform |
| Sheet 每天的备份（每个分页一个 CSV，可下载用 Excel 打开） | [`data/sheet/`](data/sheet/) |

> 编辑 Sheet 需要被加进共用名单（Sheet 右上角「共用」）；只有连结的人只能看、不能改。
> 网站外观：「墨韵」`assets/css/moyun.css`（中英文同一套外观，只换文字），共用底层 `assets/css/stitch.css`。版面程式：共用部分 `assets/js/site.js`，每一页在 `assets/js/pages/`。旧版（Zine、英文 Campus）已移除，要找可以翻 git 历史。


理大工程系分院原创音乐团体「小草颂 LitleGras Music Club」的官网。
纯 HTML / CSS / JS，放在 GitHub Pages，**内容全部在 Google Sheet 里改**，不用碰程式码。

---

## 给每届宣传组 / 赞助组：只需要改 Google Sheet

后台：**小草颂 LGM 网站后台 v2**（Google Sheet，第一页「说明」有详细规则）

| 想做什么 | 去哪个分页 | 怎么改 |
|---|---|---|
| 首页切换「敬请期待 / 宣传期 / 回顾期」 | `settings` → `phase` | 下拉选单选一个 |
| 公布本届主题、日期、地点、票价、购票连结 | `settings` | 填 value 栏 |
| 改首页 / 赞助页的数字 | `stats` | 改「数字」；空白的那一行不会显示 |
| 新增活动 | `events` | 加一行，「上架」选 TRUE |
| 新增歌曲 | `songs` | 加一行，想上首页就把「精选」改 TRUE |
| 新增赞助商 logo（首页会滚动） | `sponsors` | 加一行，logo 档名见下面「图片」 |
| 改赞助配套价格 | `packages` | 一行一个等级；`推荐` 打勾会显示「推荐」标签 |
| 改配套权益（比较表） | `package_benefits` | 每个等级一栏，有就填 ✔，数量直接填数字 |
| 节目册广告价格 | `ads` | |
| 实物 / 服务赞助 | `other_packages` | 权益用 `\|` 分隔 |
| 条款与细则 | `terms_conditions` | |
| 目标观众、媒体伙伴 | `audience`、`media` | |
| 赞助计划书 PDF | 把 PDF 放进 `assets/docs/`，`settings` 的 `sponsor_pdf_url` 填路径 | |
| 本届筹委名单 | `committee` | 成员空白的职位不会显示 |
| 新一届开始 | `settings` 的 `current_term` +1；`terms` 加一行 | |

改完**大约 1–5 分钟**网站就会更新（Google 有快取）。

### 图片
- **重要图片（logo、海报、赞助商 logo）**：上传到 GitHub 的 `assets/img/` 资料夹
  （GitHub 网页 → 进入资料夹 → Add file → Upload files），Sheet 里只填路径，例如 `posters/27.jpg`、`sponsors/abc.png`。
- 活动封面这类小图：可以直接贴 Google Drive 连结（档案要设成「知道连结的任何人」），网站会自动转换。
- 图片载不到时会显示灰色占位框，不会破图。
- 首页招商期右边那张照片：在 `settings` 加一行 `hero_photo`，填档名。

### 注意
- Sheet 必须设成 **「知道连结的任何人 → 检视者」**，网站才读得到。
- 所以 **Sheet 里的东西等于公开**：不要放私人电话、预算、银行资料。`上架 = FALSE` 只是不显示，不是保密。
- 栏位名称（第一行）不要改，网站靠它认资料。

---

### 新增活动表单（最简单）

办完活动，任何人用手机填「小草颂 LGM · 新增活动」表单就好（网址在 Sheet 第一个分页「怎么更新」）：
填名称、日期、类型、地点、简介，上传 1 张照片 → 自动在 events 分页加一行，届数自动用 settings 的 current_term，照片自动设成公开可看。
表单背后的程序在 Sheet → 扩充功能 → Apps Script（原始码备份：`scripts/apps-script-form.gs`）。

### 照片用 Google Drive

图片栏位可以直接贴 Drive 分享连结（先设成「知道连结的任何人可检视」），网站会自动转换并缩小。
海报、首页照这种常用大图仍建议放 `assets/img/`，载入比较稳。

## 给负责网站的人（技术交接）

```
index.html / events.html / music.html / history.html / about.html / partners.html
term.html?t=26      每届档案页（届数换掉就是另一届）
                    每页只有空壳：<body data-page="..."> 决定画哪一页
assets/css/stitch.css         共用底层样式
assets/css/moyun.css          「墨韵」外观（中英文共用；英文专用的调整写在 html[lang=en] 下）
assets/js/config.js           Google Sheet ID（换 Sheet 时改这里）
assets/js/lgm.js              核心：读资料 + 快取、双语、歌曲试听、小工具
assets/js/strings.js          固定文字的中 / 英版本
assets/js/site.js             共用：页首页尾、票根、歌曲卡、赞助墙、互动、画面更新
assets/js/pages/*.js          每一页的版面，一页一个档（index.js = 首页 …）；共用工具从 K 拿
assets/js/fun.js              互动：出场动画、和弦、印章、撕票根、灯箱
assets/js/nameart.js          乐捐座位图、名字艺术字
assets/docs/                  赞助计划书等 PDF
data/data.json                Sheet 备份（自动产生，不要手改）
data/sheet/*.csv              每个分页的 CSV 备份（自动产生，可下载用 Excel 打开）
scripts/sync-sheet.mjs        把 Sheet 抓成 data.json
scripts/prerender.mjs         把每一页预先画好写进 HTML（给搜索引擎、第一次来的访客）
scripts/bump-version.mjs      更新 HTML 里 css/js 的 ?v= 版本号
.github/workflows/sync-sheet.yml    每天：同步 Sheet 备份 + 预先画好每一页
.github/workflows/bump-version.yml  main 的 css/js 有变动时自动更新版本号
```

**资料怎么来：** 网页打开时同时读 `data/data.json` 备份和 Google Sheet，谁先到就先用谁画出来、接上互动（通常是备份），Sheet 到了再自动更新。不要改成「等 Sheet」：页面是预先画好的，等 Sheet 的那几秒会变成「看得到却点不动」。
读到的资料会存在访客的浏览器里：之后再打开或换页会马上显示，同时在背景重新读 Sheet，有变动就自动更新（访客还没开始捲动时直接重画，否则下次打开生效）。
GitHub Actions 每天凌晨把 Sheet 同步成备份，并把每一页预先画好写进 HTML（`<!--pre-->` 和 `<!--/pre-->` 之间，自动产生，不要手改），所以就算 Google 挂了网站也不会空白，搜索引擎也看得到内容。
想马上更新备份：GitHub → Actions → 「同步 Google Sheet 备份」→ Run workflow。

**本机预览：** 在资料夹里跑 `python3 -m http.server`，打开 http://localhost:8000
（直接双击 html 档会读不到资料）。

### 第一次上线
1. 用**社团的 GitHub 帐号**（不要用个人帐号，毕业了才不会断）建一个 repo，例如 `lgm-website`。
2. 把这个资料夹全部上传（包括 `.github` 资料夹）。
3. Settings → Pages → Source 选 `main` 分支、`/ (root)` → Save。
4. 网址会是 `https://<帐号>.github.io/lgm-website/`。
5. Settings → Actions → General → Workflow permissions 选 **Read and write**（自动同步需要）。
6. 把 Google Sheet 设成「知道连结的任何人可检视」。

### Google Sheet 的小陷阱
同一栏里**不要混着放数字和文字**（例如「届数」栏全部填数字）。Google 的 CSV 输出遇到混合栏位，会把少数那种型态变成空白。
所以 `package_benefits` 里打勾用 ✔（文字），门票数量也当文字。

### 以后想加的
- 自订网域（约 RM50 / 年），在 Settings → Pages → Custom domain 设定

### 歌曲试听
音乐页和首页的歌曲卡有「试听 30 秒」按钮，会在卡片里直接播放 YouTube 的一小段。
在 `songs` 分页：`试听开始` 填从第几秒开始（空白 = 第 60 秒），`试听秒数` 填播多久（空白 = 30 秒，最多 90）。
建议把开始秒数设在副歌，每首歌各自调整。

### 图片大小
赞助商 logo、`logo.png` 已经压缩过（PNG 256 色）。新上传的图片尽量控制在 200KB 以内、宽度 1600px 以内，手机访客载入会快很多。

### 想改某一页的版面
到 `assets/js/pages/` 找那一页的档（例如赞助页是 `partners.js`）。两页以上共用的东西（票根、歌曲卡、赞助商 logo 墙、招新块）在 `site.js`。
文字都是 `L('中文', 'English')` 的写法：中文版显示第一个，英文版显示第二个。

### 改了 CSS / JS 之后
不用做什么。推到 `main` 后，GitHub Actions 会自动把所有 HTML 里的 `?v=版本号` 更新（版本号是档案内容算出来的），
访客的浏览器就会拿到新档案。想在本机先更新：`node scripts/bump-version.mjs`。
