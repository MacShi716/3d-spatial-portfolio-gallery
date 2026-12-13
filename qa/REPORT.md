# 3D 空间个人作品美术馆 · 本地端到端验收报告

- 时间：2026-12-13（KST） · 构建：`npm run build` → `docs/`（Vite 8.4.2 + Three.js 0.187.0，零错误）
- 环境：本地 `python3 -m http.server 4391 -d docs`，Playwright 1.59.1 单浏览器串行（Chromium + SwiftShader 软件渲染，约 3 fps，帧率只代表无 GPU 环境）
- 结论：**PASS**（61/61 通过）

## 8 个展品线上地址（2026-12-13 curl 核实 HTTP 200）

| 项目 | 地址 | 平台 |
|---|---|---|
| chrono-3d-atelier | https://chrono-3d-atelier.vercel.app/ | Vercel（GitHub 无同名仓库） |
| aether-acoustics-3d | https://aether-acoustics-3d.vercel.app/ | Vercel（GitHub 无同名仓库） |
| 3d-arch-lighting-studio | https://macshi716.github.io/3d-arch-lighting-studio/ | GitHub Pages |
| core-system-spec-3d | https://core-system-spec-3d.vercel.app/ | Vercel（GitHub 无同名仓库） |
| seen-camera-prototype | https://macshi716.github.io/seen-camera-prototype/ | GitHub Pages |
| mirror-system-demo | https://macshi716.github.io/mirror-system-demo/ | GitHub Pages |
| anti-addiction-focus-web | https://macshi716.github.io/anti-addiction-focus-web/ | GitHub Pages |
| fiverr-web-portfolio-hub | https://fiverr-web-portfolio-hub.vercel.app/ | Vercel（GitHub 无同名仓库） |

## .glb 资产（forma 0.4.6 离线生成，只打包 .glb）

- `public/models/pedestal.glb`：8520 字节（源 `forma/pedestal.forma`，strict 水密检查通过）
- `public/models/column.glb`：34480 字节（源 `forma/column.forma`，strict 水密检查通过）
- `public/models/plaque.glb`：8056 字节（源 `forma/plaque.forma`，strict 水密检查通过）

## 检查明细

| # | 检查项 | 结果 | 细节 |
|---|---|---|---|
| 1 | 桌面：HTTP 200 | PASS | 200 |
| 2 | 桌面暖光：.glb 资产加载 3/3 | PASS | 3/3 |
| 3 | 桌面暖光：WebGL 画布非黑屏非空白 | PASS | 非黑像素 1，亮度均值 189.3，标准差 33 |
| 4 | 调试钩子只读 | PASS |  |
| 5 | 桌面暖光：0 横向溢出 | PASS | scrollWidth 1280 / clientWidth 1280 |
| 6 | 桌面暖光：文本对比度 ≥ 4.5:1 | PASS | 11 个文本元素，最低 16.74:1（SPAN.brand-text '3D 空间作品美术馆'） |
| 7 | 桌面暖光：触控热区 ≥ 24px | PASS | 最小边 32px |
| 8 | 导航飞镜 → chrono-3d-atelier | PASS | 相机 (-3.846,0.735)，位移 9.13，像素差 33.08 |
| 9 | 导航飞镜 → seen-camera-prototype | PASS | 相机 (3.846,-7.265)，位移 11.10，像素差 24.95 |
| 10 | 导航高亮当前项 | PASS |  |
| 11 | 飞镜触发底座光环与聚光反馈 | PASS | ring 0.781，聚光 98.8 |
| 12 | 卡片 8 个展品线上链接 href 准确且 target=_blank | PASS | chrono-3d-atelier→https://chrono-3d-atelier.vercel.app/；aether-acoustics-3d→https://aether-acoustics-3d.vercel.app/；3d-arch-lighting-studio→https://macshi716.github.io/3d-arch-lighting-studio/；core-system-spec-3d→https://core-system-spec-3d.vercel.app/；seen-camera-prototype→https://macshi716.github.io/seen-camera-prototype/；mirror-system-demo→https://macshi716.github.io/mirror-system-demo/；anti-addiction-focus-web→https://macshi716.github.io/anti-addiction-focus-web/；fiverr-web-portfolio-hub→https://fiverr-web-portfolio-hub.vercel.app/ |
| 13 | 上一个展台切换 | PASS | fiverr-web-portfolio-hub |
| 14 | 下一个展台切换（循环） | PASS | chrono-3d-atelier |
| 15 | 桌面暖光+卡片：0 横向溢出 | PASS | scrollWidth 1280 / clientWidth 1280 |
| 16 | 桌面暖光+卡片：文本对比度 ≥ 4.5:1 | PASS | 26 个文本元素，最低 6.79:1（A.card-link '在新标签打开线上站点 ↗'） |
| 17 | 桌面暖光+卡片：触控热区 ≥ 24px | PASS | 最小边 32px |
| 18 | 关闭卡片 | PASS |  |
| 19 | WASD 键盘漫游（W/D） | PASS | z 9→6.9，x 0→0.879，像素差 16.09 |
| 20 | R 复位全景 | PASS | {"x":0,"y":2.25,"z":9,"yaw":0,"pitch":-0.12} |
| 21 | 点击地面漫游：落点光环 + 相机移动 | PASS | 光环 0→1（活动 1），相机位移 4.09 |
| 22 | 悬停展台：状态/微浮/聚光/光环/名牌/指针 | PASS | hovered=chrono-3d-atelier，微浮 0.016→0.26，聚光 38→98.8，光环 0.298→0.784，名牌「Chrono 腕表工坊」，cursor=pointer |
| 23 | 点击展台：聚焦并弹出信息卡片 | PASS | selected=chrono-3d-atelier |
| 24 | 昼夜切换 → 暗黑赛博展厅 | PASS | 背景 #f3efe8→#05060b，半球光 1.35→0.28，聚光色 #ffd9a0→#9fefff，像素亮度 200.7→38.8（差 163.87），Toast「已切换：暗黑赛博展厅」 |
| 25 | 桌面赛博+卡片：0 横向溢出 | PASS | scrollWidth 1280 / clientWidth 1280 |
| 26 | 桌面赛博+卡片：文本对比度 ≥ 4.5:1 | PASS | 26 个文本元素，最低 10.61:1（P.card-idx '展台 01 / 08'） |
| 27 | 桌面赛博+卡片：触控热区 ≥ 24px | PASS | 最小边 32px |
| 28 | Esc 关闭卡片 | PASS |  |
| 29 | 桌面赛博：.glb 资产加载 3/3 | PASS | 3/3 |
| 30 | 桌面赛博：WebGL 画布非黑屏非空白 | PASS | 非黑像素 0.575，亮度均值 20.3，标准差 18.9 |
| 31 | 桌面赛博：0 横向溢出 | PASS | scrollWidth 1280 / clientWidth 1280 |
| 32 | 桌面赛博：文本对比度 ≥ 4.5:1 | PASS | 11 个文本元素，最低 14.01:1（BUTTON. '全景'） |
| 33 | 桌面赛博：触控热区 ≥ 24px | PASS | 最小边 32px |
| 34 | 静音开关切换 | PASS | muted false→true→false，aria-pressed=true |
| 35 | 切回美术馆暖光 | PASS | #f3efe8 |
| 36 | 手机：HTTP 200 | PASS | 200 |
| 37 | 手机暖光：.glb 资产加载 3/3 | PASS | 3/3 |
| 38 | 手机暖光：WebGL 画布非黑屏非空白 | PASS | 非黑像素 1，亮度均值 198.3，标准差 32.4 |
| 39 | 手机暖光：0 横向溢出 | PASS | scrollWidth 390 / clientWidth 390 |
| 40 | 手机暖光：文本对比度 ≥ 4.5:1 | PASS | 11 个文本元素，最低 16.74:1（SPAN.brand-text '3D 空间作品美术馆'） |
| 41 | 手机暖光：触控热区 ≥ 24px | PASS | 最小边 32px |
| 42 | 手机导航飞镜 + 卡片 | PASS | 3d-arch-lighting-studio |
| 43 | 手机暖光+卡片：0 横向溢出 | PASS | scrollWidth 390 / clientWidth 390 |
| 44 | 手机暖光+卡片：文本对比度 ≥ 4.5:1 | PASS | 26 个文本元素，最低 6.79:1（A.card-link '在新标签打开线上站点 ↗'） |
| 45 | 手机暖光+卡片：触控热区 ≥ 24px | PASS | 最小边 32px |
| 46 | 手机赛博+卡片：0 横向溢出 | PASS | scrollWidth 390 / clientWidth 390 |
| 47 | 手机赛博+卡片：文本对比度 ≥ 4.5:1 | PASS | 27 个文本元素，最低 10.61:1（P.card-idx '展台 03 / 08'） |
| 48 | 手机赛博+卡片：触控热区 ≥ 24px | PASS | 最小边 32px |
| 49 | 手机赛博：.glb 资产加载 3/3 | PASS | 3/3 |
| 50 | 手机赛博：WebGL 画布非黑屏非空白 | PASS | 非黑像素 0.717，亮度均值 22.4，标准差 18 |
| 51 | 手机赛博：0 横向溢出 | PASS | scrollWidth 390 / clientWidth 390 |
| 52 | 手机赛博：文本对比度 ≥ 4.5:1 | PASS | 11 个文本元素，最低 14.01:1（BUTTON. '全景'） |
| 53 | 手机赛博：触控热区 ≥ 24px | PASS | 最小边 32px |
| 54 | 减弱动态：HTTP 200 | PASS | 200 |
| 55 | prefers-reduced-motion：飞镜快速完成且无报错 | PASS | reducedMotion=true，微浮 0.093 |
| 56 | 减弱动态下昼夜即时切换 | PASS | modeT=1 |
| 57 | 无WebGL：HTTP 200 | PASS | 200 |
| 58 | 无 WebGL 优雅降级（不白屏、列出 8 个链接） | PASS | 降级面板 true，链接 8 |
| 59 | 全程 0 外部请求 | PASS | 0 |
| 60 | 全程 0 请求失败 | PASS | 0 |
| 61 | 全程 0 console error / 0 pageerror | PASS | 0 |

## 截图（qa/shots/）

- `qa/shots/01-desktop-day-overview.png`
- `qa/shots/02-desktop-night-overview.png`
- `qa/shots/03-desktop-hover.png`
- `qa/shots/04-desktop-focus-card.png`
- `qa/shots/05-desktop-floor-ripple.png`
- `qa/shots/06-desktop-night-card.png`
- `qa/shots/07-mobile-day.png`
- `qa/shots/08-mobile-day-card.png`
- `qa/shots/09-mobile-night-card.png`
- `qa/shots/10-mobile-night.png`
- `qa/shots/11-no-webgl.png`

## 目视检查

已目视检查 01 暖光全景、02 赛博全景、03 悬停名牌、04/06 聚焦+卡片、08/10 手机：建筑空间、柱廊、天窗格栅、聚光锥和底座光环层次清楚，卡片清晰，不遮挡展品主体，无错位。

## 已知限制

- 未推送、未部署（按要求留在本地）；国内不开 VPN 的访问情况无法在海外机器测。
- 暗黑模式全景近处地面有一块环境反射亮斑，属观感细节，不影响功能。
- 手机端没有键盘，只支持拖拽环顾、轻点地面和轻点展台。
