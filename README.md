# 3D 空间个人作品美术馆（3d-spatial-portfolio-gallery）

Three.js 极简现代 3D 美术馆，陈列 8 个线上作品，零外部请求。

- 线上：https://macshi716.github.io/3d-spatial-portfolio-gallery/
- 开发：npm run dev；构建：npm run build → docs/（可直接用于 GitHub Pages）
- 模型：public/models/*.glb 为离线导出的成品模型（仓库只含 .glb）
- 验收：在 4391 端口起 docs/ 静态服务后运行 npm run qa，再 python3 qa/make_report.py，报告见 qa/REPORT.md
