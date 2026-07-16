# ARC-AGI-3 游戏合集 · H5 网页版

本目录是 ARC-AGI-3 微信小游戏（`../` 根目录的 `compileType: "miniGame"` 工程）的**网页版（H5）**，可直接部署到 Vercel、Netlify、Cloudflare Pages 等任意静态托管。无需后端、无需构建步骤。

游戏在浏览器里跑的是同一份逻辑/渲染代码 —— 通过 `shim.js` 把微信运行时的 `wx.*` API 映射到标准浏览器 API，从而让原始微信小游戏入口（`launcher.js`）几乎不动地跑在网页上。

---

## 目录结构

```
h5/
├── index.html      # 页面入口：一个全屏 <canvas> + 两个 <script>
├── shim.js         # wx.* → 浏览器 API 适配层（DOM canvas / touch / localStorage）
├── app.js          # esbuild 预打包 bundle（约 4.4MB），自包含全部代码与数据
├── vercel.json     # Vercel 部署配置（缓存策略 + 安全响应头）
└── README.md       # 本文件
```

### 各文件说明

| 文件 | 作用 |
|------|------|
| `index.html` | 单页入口。引入 `shim.js` 后再引入 `app.js`；`<canvas id="game-canvas">` 全屏铺满，禁用缩放与默认手势（`touch-action: none`）。页面上还固定两个浮层链接：左上角「‹ 返回主页」指向 `https://www.leige.online/`，底部居中为 ICP 备案号。 |
| `shim.js` | 适配层。在 `window.wx` 上实现微信小游戏用到的 API：`createCanvas` → 取 DOM canvas；`onTouchStart` → `touchstart` + `mousedown`（桌面调试）；`getSystemInfoSync` → `innerWidth/innerHeight/devicePixelRatio`；`getStorageSync/setStorageSync` → `localStorage`。 |
| `app.js` | 已打包的产物，**自包含、不依赖外部源文件**。内含：`shared/palette.js`、`shared/arcengine.js`、25 个游戏（`ar25` `m0r0` `cn04` `cd82` `sp80` `sk48` `wa30` `tr87` `vc33` `tu93` `sc25` `ft09` `ka59` `sb26` `ls20` `tn36` `re86` `s5i5` `r11l` `su15` `g50t` `bp35` `lp85` `dc22` `lf52`）各自的 `sprites/levels/constants/game` 数据与逻辑，以及 `launcher.js` 启动入口。 |
| `vercel.json` | 仅用于 Vercel。配置缓存头与安全响应头（见下文「vercel.json 做了什么」）。 |

---

## 本地预览

纯静态资源，任选一种方式起一个本地静态服务器，然后在手机/电脑浏览器打开：

```bash
# 方式一：npx（需要 Node）
npx serve h5
# 或
npx http-server h5 -p 8080

# 方式二：Python 标准库
python -m http.server 8080 --directory h5
```

然后访问 `http://localhost:8080/`。

> 不建议直接双击 `index.html` 用 `file://` 打开：部分浏览器在 `file` 协议下会限制 `localStorage`，导致进度无法保存。用上面的本地服务器最稳妥。
>
> 手机端预览：确保手机与电脑同一局域网，用 `http://<电脑局域网IP>:8080/` 访问；若用 HTTPS 资源或需要外网访问，部署到 Vercel 最省事。

---

## 部署到 Vercel

**关键前提**：`index.html` 在 `h5/` 子目录、不在仓库根。Vercel 必须把项目根指向 `h5`，否则会找不到入口。任选一种方式：

### 方式 A — Vercel CLI（最快）

```bash
cd h5
vercel          # 首次部署（预览环境），按提示选/建项目
vercel --prod   # 部署到生产域名
```

CLI 会自动读取本目录的 `vercel.json`。

### 方式 B — Git 集成（适合持续部署）

1. 把仓库推到 GitHub/GitLab/Bitbucket。
2. Vercel 控制台 → **Add New… → Project** → 选择该仓库。
3. 配置项：
   - **Root Directory** = `h5`  ← 关键
   - **Framework Preset** = `Other`
   - **Build Command** = 留空
   - **Output Directory** = 留空（Root Directory 本身就是输出）
   - **Install Command** = 留空
4. 点 **Deploy**。

之后每次 `git push`，Vercel 会自动重新部署 `h5/` 下的内容。

---

## vercel.json 做了什么

```jsonc
{
  "headers": [
    { "source": "/(.*)",     /* 安全头，对所有路径生效 */ },
    { "source": "/index.html", "Cache-Control": "no-cache" },
    { "source": "/app.js",     "Cache-Control": "public, max-age=0, must-revalidate" },
    { "source": "/shim.js",    "Cache-Control": "public, max-age=0, must-revalidate" }
  ]
}
```

- **`index.html` → `no-cache`**：入口页每次都向服务器验证，确保始终引用最新的 `app.js`/`shim.js`。
- **`app.js` / `shim.js` → `max-age=0, must-revalidate`**：这两个文件名**不含内容哈希**，无法走 `immutable` 长缓存。用 `must-revalidate` 配合 Vercel 的 ETag：未改动时返回 `304`（不重传约 4.4MB 的 body），改动后浏览器立即拿到新版本。既省流量又不会卡旧版本。
- **安全头（对所有路径）**：
  - `X-Content-Type-Options: nosniff` — 禁止 MIME 嗅探。
  - `Referrer-Policy: strict-origin-when-cross-origin` — 限制 Referer 泄露。
  - `X-Frame-Options: DENY` — 禁止被 `<iframe>` 嵌套（防点击劫持）。若将来需要把游戏嵌入其他页面，改为 `SAMEORIGIN` 或删除该项。

> 这些 header 与 Root Directory 无关：只要 `vercel.json` 与 `index.html` 同级放在 `h5/`，Vercel 即生效。

---

## 更新游戏代码后如何重新部署

- **只改了 `h5/` 下的内容**（`index.html` / `shim.js`，或 `vercel.json`）：直接重新部署即可，无需任何构建。
- **改了根目录的源码**（`shared/`、`games/*/`、`launcher.js` 等）：`app.js` 是**预打包的 esbuild bundle**，本仓库内**不包含** `package.json` 与打包脚本，因此重新生成 `app.js` 的流程不在本目录范围内。需在外部工程用 esbuild 将 `launcher.js` 及其依赖重新 bundle，产物覆盖本目录的 `app.js` 后再部署。

> 校验产物是否自包含：`app.js` 不应残留任何 `require(...)` 运行时外部模块的调用（esbuild 已内联全部依赖）。部署后若浏览器控制台报 `wx is not defined`，多半是 `shim.js` 未先于 `app.js` 加载 —— 检查 `index.html` 里两个 `<script>` 的顺序。

---

## 键盘操作

游戏对局进行中,除了点屏幕上的方向按钮,也支持键盘方向键:

- `↑` / `↓` / `←` / `→`(方向键)= 屏幕上的上 / 下 / 左 / 右四个按钮,每按一次移动一格(长按不会连续触发,需松开再按)。
- 仅在游戏对局内生效;菜单、选关界面、以及过关 / 失败的结算状态下方向键不触发任何操作,避免误触。
- 其余按钮(切换 / 撤销 / 重置)仍只通过点击屏幕操作,未绑定键盘。

> 实现位置:`app.js` 内 `init()` 调用的 `setupKeyboard()` —— 监听 `window` 的 `keydown`,把方向键映射到与按钮相同的 `perform_action({ id: 1/2/3/4 })`,与触屏走的是同一套逻辑。
