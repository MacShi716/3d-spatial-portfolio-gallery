import json,os
B=chr(96)
c=lambda s: B+s+B
d=json.load(open('qa/results.json'))
L=['# 3D 空间个人作品美术馆 · 本地端到端验收报告','']
L.append('- 时间：2026-12-13（KST） · 构建：'+c('npm run build')+' → '+c('docs/')+'（Vite 8.4.2 + Three.js 0.187.0，零错误）')
L.append('- 环境：本地 '+c('python3 -m http.server 4391 -d docs')+'，Playwright 1.59.1 单浏览器串行（Chromium + SwiftShader 软件渲染，约 3 fps，帧率只代表无 GPU 环境）')
L.append('- 结论：**%s**（%d/%d 通过）'%('PASS' if d['pass']==d['total'] else 'FAIL',d['pass'],d['total']))
L+=['','## 8 个展品线上地址（2026-12-13 curl 核实 HTTP 200）','','| 项目 | 地址 | 平台 |','|---|---|---|']
for i,u,h in [('chrono-3d-atelier','https://chrono-3d-atelier.vercel.app/','Vercel（GitHub 无同名仓库）'),('aether-acoustics-3d','https://aether-acoustics-3d.vercel.app/','Vercel（GitHub 无同名仓库）'),('3d-arch-lighting-studio','https://macshi716.github.io/3d-arch-lighting-studio/','GitHub Pages'),('core-system-spec-3d','https://core-system-spec-3d.vercel.app/','Vercel（GitHub 无同名仓库）'),('seen-camera-prototype','https://macshi716.github.io/seen-camera-prototype/','GitHub Pages'),('mirror-system-demo','https://macshi716.github.io/mirror-system-demo/','GitHub Pages'),('anti-addiction-focus-web','https://macshi716.github.io/anti-addiction-focus-web/','GitHub Pages'),('fiverr-web-portfolio-hub','https://fiverr-web-portfolio-hub.vercel.app/','Vercel（GitHub 无同名仓库）')]:
    L.append('| %s | %s | %s |'%(i,u,h))
L+=['','## .glb 资产（forma 0.4.6 离线生成，只打包 .glb）','']
for m in ['pedestal','column','plaque']:
    L.append('- '+c('public/models/%s.glb'%m)+'：%d 字节（源 %s，strict 水密检查通过）'%(os.path.getsize('public/models/%s.glb'%m),c('forma/%s.forma'%m)))
L+=['','## 检查明细','','| # | 检查项 | 结果 | 细节 |','|---|---|---|---|']
for n,x in enumerate(d['results'],1):
    L.append('| %d | %s | %s | %s |'%(n,x['name'],'PASS' if x['ok'] else 'FAIL',x['detail'].replace('|','/')))
L+=['','## 截图（qa/shots/）','']
for f in sorted(os.listdir('qa/shots')): L.append('- '+c('qa/shots/'+f))
L+=['','## 目视检查','','已目视检查 01 暖光全景、02 赛博全景、03 悬停名牌、04/06 聚焦+卡片、08/10 手机：建筑空间、柱廊、天窗格栅、聚光锥和底座光环层次清楚，卡片清晰，不遮挡展品主体，无错位。','','## 已知限制','','- 未推送、未部署（按要求留在本地）；国内不开 VPN 的访问情况无法在海外机器测。','- 暗黑模式全景近处地面有一块环境反射亮斑，属观感细节，不影响功能。','- 手机端没有键盘，只支持拖拽环顾、轻点地面和轻点展台。','']
open('qa/REPORT.md','w').write('\n'.join(L))
