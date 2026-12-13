// 8 个展品：全部 URL 于 2026-12-13 用 curl 核实为 HTTP 200
export const EXHIBITS = [
  {
    id: "chrono-3d-atelier", zh: "Chrono 腕表工坊", en: "Chrono Atelier · 3D Watch & Movement",
    url: "https://chrono-3d-atelier.vercel.app/", host: "Vercel",
    highlights: ["全程序化 Three.js 自动机械腕表，可看到最后一颗螺丝", "蓝宝石镜面、多面切割指针、扭索纹表盘", "表壳 / 表盘 / 表带材质实时切换"],
    tags: ["Three.js", "程序化建模", "PBR 材质", "产品配置器"], pos: [-7, -1], color: 0xd9a35a, neon: 0x22e6ff,
  },
  {
    id: "aether-acoustics-3d", zh: "Aether 开放式声学耳机", en: "Aether Acoustics · 3D Open-Back Headphones",
    url: "https://aether-acoustics-3d.vercel.app/", host: "Vercel",
    highlights: ["全程序化开放式监听耳机，蜂窝格栅可透视", "机身涂装与耳垫音色风格可切换", "0–100% 爆炸视图拆解结构"],
    tags: ["Three.js", "爆炸视图", "声学结构", "交互展示"], pos: [7, -1], color: 0x9aa7b8, neon: 0x9b5cff,
  },
  {
    id: "3d-arch-lighting-studio", zh: "3D 建筑书房 · 光影材质工作室", en: "3D Arch Lighting Studio",
    url: "https://macshi716.github.io/3d-arch-lighting-studio/", host: "GitHub Pages",
    highlights: ["交互式 3D 建筑书房程序化建模", "实时 PBR 材质与动态日照光影", "建模视图与镜头预设一键切换"],
    tags: ["WebGL", "PBR", "动态日照", "建筑可视化"], pos: [0, -5], color: 0xe8d9bf, neon: 0x22e6ff,
  },
  {
    id: "core-system-spec-3d", zh: "底层系统 · 3D 规格地图", en: "Core System Spec 3D",
    url: "https://core-system-spec-3d.vercel.app/", host: "Vercel",
    highlights: ["把系统规格拆成可点击的 3D 节点地图", "节点详情面板与参考实现说明", "附答辩演示页与中英切换"],
    tags: ["Three.js", "信息架构", "节点图谱", "i18n"], pos: [-7, -9], color: 0x5fd0c5, neon: 0x9b5cff,
  },
  {
    id: "seen-camera-prototype", zh: "所见相机 · 人眼校准与定帧原型", en: "Seen Camera Prototype",
    url: "https://macshi716.github.io/seen-camera-prototype/", host: "GitHub Pages",
    highlights: ["人眼校准：让成片贴近眼睛看到的样子", "定帧 vs 成片对比", "预设与示例场景快速体验"],
    tags: ["相机原型", "色彩校准", "交互原型", "Web"], pos: [7, -9], color: 0x2b2d33, neon: 0x22e6ff,
  },
  {
    id: "mirror-system-demo", zh: "纯粹镜像系统 · 3D 概念原型", en: "Mirror System Demo",
    url: "https://macshi716.github.io/mirror-system-demo/", host: "GitHub Pages",
    highlights: ["现实与镜中房间实时同步的 3D 场景", "多视角、多镜面材质与魔方拖拽轨迹", "布景道具、录制回放与台灯同步"],
    tags: ["Three.js", "镜像交互", "概念原型", "无障碍"], pos: [0, -13], color: 0xc9d4e6, neon: 0x9b5cff,
  },
  {
    id: "anti-addiction-focus-web", zh: "专注小工具 · 3D 专注书桌馆", en: "Anti-Addiction Focus Web",
    url: "https://macshi716.github.io/anti-addiction-focus-web/", host: "GitHub Pages",
    highlights: ["倒计时专注与防分心提醒", "今日核心任务（最多 3 件）与专注统计", "近 7 天记录驱动的 3D 专注书桌与成就卡片"],
    tags: ["专注工具", "本地存储", "3D 统计", "PWA 风格"], pos: [-7, -17], color: 0x7fbf7a, neon: 0x22e6ff,
  },
  {
    id: "fiverr-web-portfolio-hub", zh: "Studio Portfolio · 作品橱窗", en: "Fiverr Web Portfolio Hub",
    url: "https://fiverr-web-portfolio-hub.vercel.app/", host: "Vercel",
    highlights: ["8 个在线网页作品矩阵，其中 3 个为实时 3D", "定制响应式落地页与交互 Demo", "交互式需求范围与报价估算器"],
    tags: ["作品集", "落地页", "报价估算", "响应式"], pos: [7, -17], color: 0xf0a04b, neon: 0x9b5cff,
  },
];
