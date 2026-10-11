![THREE.D MAGAZINE 封面：把 PDF 交给 agent，几秒钟出一本书。标题旁边是一张在 3D 里弯起来的小册子封面。](evidence/cover.png)

**THREE.D MAGAZINE 是一个 agent 技能：把一个 PDF 或一组页面图片做成能在浏览器里翻的 3D 小册子。**

**在线试翻：** [在浏览器里翻一本做好的小册子](https://threed-magazine.pages.dev)。[English](README.md)


## 能做什么

### 像纸一样翻页

每一页翻动时都会弯曲、反光，并在下面那页投下阴影。纸面带纸纹。

![翻到一半的 THREE.D MAGAZINE 小册子：书页越过书脊弯起来，纸面反光](evidence/hero-mid-turn.png)

### 几种翻页方式

- 用鼠标拖动书页。松手后，书页带着你拖动的速度落到另一边；拖得不够远就落回原处。
- 点击书页翻一页。
- 在书页上按住不放，会一页接一页地连续翻，越翻越快。
- 按左右方向键翻一页。按 Home 回到封面，按 End 跳到封底。

### 封面和封底

第一页是封面，一打开是合上的，像一本真的小册子。最后一页是封底。

### 手机

竖屏一次显示一页，用的是单页手机渲染器。页码下方有「单页 / 双页」切换，切换后仍停在你正在看的那一页。

<p align="center"><img src="evidence/portrait-single.png" width="280" alt="竖屏一次显示一页，页码下方是 Single / Spread（单页 / 双页）切换"></p>

### PDF 和图片文件夹

- 可以用 PDF（扫描版也行），也可以用一个装着 PNG、JPG、WebP 或 AVIF 页面的文件夹。
- 比例不同的页面会完整显示在纸色留白上，不裁切，也不拉伸。
- 一份 60 页的 NASA 图形标准手册 PDF，从下命令到做好小册子用了 19 秒。

### Claude Code 和 Codex 都能用

THREE.D MAGAZINE 可以装成 Claude Code 插件，也可以装成 Codex 技能。其他能读 `SKILL.md`、能运行 Node.js 的 agent 也能用。

做出来的是一个 `.html` 文件，书页、渲染器和纸纹都在里面。打开时不发任何网络请求，可以直接发邮件，也可以放到任何静态网站上。

## 安装

### Claude Code

```sh
/plugin marketplace add sudo-prog/THREE.D_MAGAZINE
/plugin install threed-magazine
```

从本地克隆安装时，把仓库名换成文件夹路径：`/plugin marketplace add ./plugins/threed-magazine`。技能的调用名是 `/threed-magazine`。你说要做翻页书、小册子或 zine 时，Claude 也会自己用上它。

### Codex

Codex 从 `~/.codex/skills` 读取技能。把技能文件夹复制过去，然后重启 Codex：

```sh
git clone https://github.com/sudo-prog/THREE.D_MAGAZINE
cp -R THREE.D_MAGAZINE/plugins/threed-magazine/skills/threed-magazine ~/.codex/skills/threed-magazine
```

之后直接让 Codex 做翻页小册子，或者在消息里写 `$threed-magazine`。

### 其他 agent 或手动使用

技能就是 `plugins/threed-magazine/skills/threed-magazine` 这个文件夹，只需要 Node.js 18 或更新版本。让你的 agent 读里面的 `SKILL.md`，或者自己运行命令。

## 使用

对你的 agent 说「把 `portfolio.pdf` 做成翻页小册子」，或者运行命令：

```sh
node scripts/make-book.mjs --input <文件夹或PDF> --out <输出.html> [--title "书名"] [--lang en|zh] [--portrait single|spread]
```

仓库根目录的 `scripts/make-book.mjs` 会转交给 `plugins/threed-magazine/skills/threed-magazine/scripts/make-book.mjs`。`--lang zh` 让翻页界面显示中文，默认是英文。先用自带的演示页试一次：

```sh
node scripts/make-book.mjs --input examples/demo-pages --out demo.html --title "THREE.D MAGAZINE 演示" --lang zh
```

出错时，命令会打印 `Error:`、原因和处理办法，然后以退出码 1 结束。

## 书页规则

- 按文件名自然排序（`2.png` 排在 `10.png` 前面）。第一页是封面，最后一页是封底。
- 页数为奇数时，末尾自动补一页空白。
- 支持 PNG、JPG、WebP、AVIF。文件夹里的其他文件会被跳过，并在输出里列出。
- 单页宽高比是 **1 : 1.377**（例如 1440 × 1983 像素）。其他比例会完整显示在纸色留白上，不裁切也不拉伸。
- PDF 会先把每页转成 1440 像素宽的 JPG：装了 Poppler 的 `pdftoppm` 就用它，没装就用 pdf.js（需要先在技能文件夹里运行一次 `npm install`）。用 `--pdf-engine pdftoppm|pdfjs` 可以指定其中一种。
- 横屏显示双页。竖屏默认用单页手机渲染器，页码下方有「单页 / 双页」切换；加 `--portrait spread` 让竖屏一打开就是双页。

## 限制

- 需要 WebGL。很旧的浏览器或关闭了硬件加速的浏览器会显示加载失败。
- 所有书页都嵌在文件里，60 页的大尺寸 PNG 可能超过 100 MB。用 1440 像素宽左右的 JPG 可以让文件小很多。

## 目录结构

```text
.claude-plugin/marketplace.json     Claude Code 插件市场入口
plugins/threed-magazine/                   可安装的插件
  .claude-plugin/plugin.json
  skills/threed-magazine/
    SKILL.md                        给 agent 的说明
    scripts/make-book.mjs           生成命令（没有依赖）
    runtime/threed-magazine.js             预先构建好的翻页界面：翻页渲染器 + Three.js + 界面外壳
    runtime/grain.webp              纸纹贴图
    runtime/GEISTMONO-OFL.txt       翻页界面所用 Geist Mono 字体的许可证
    package.json                    可选的 pdf.js 备用依赖
renderer/                           runtime/threed-magazine.js 的源码
  src/book.js, loader.js, performance.js   翻页 booklet 渲染器和着色器
  src/mobile-book.js                竖屏单页 booklet 渲染器
  src/viewer.js                     THREE.D MAGAZINE 的界面外壳
  vendor/three.module.min.js        Three.js r162（MIT 许可证）
  vendor/GeistMono-Variable.woff2   Geist Mono 字体（SIL OFL 1.1），嵌入翻页界面

examples/demo-pages/                八张演示页
evidence/                           截图和来源比对记录
```

## 重新构建翻页界面

```sh
npm install
npm run build           # 生成 plugins/threed-magazine/skills/threed-magazine/runtime/threed-magazine.js
```


## 许可证

分几部分。THREE.D MAGAZINE 自己的代码使用 MIT 许可证。Three.js 使用 MIT 许可证。Geist Mono 字体使用 SIL OFL 1.1。纸纹贴图不在 MIT 许可证范围内。[LICENSE](LICENSE) 列出了每部分包含哪些文件。
