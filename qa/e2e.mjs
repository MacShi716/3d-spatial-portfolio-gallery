// 单浏览器串行 Playwright 端到端验收：node qa/e2e.mjs（需先起 docs/ 静态服务于 4391）
import { chromium } from "playwright";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4391/";
const SHOTS = "qa/shots/";
const EXPECT = {
  "chrono-3d-atelier": "https://chrono-3d-atelier.vercel.app/",
  "aether-acoustics-3d": "https://aether-acoustics-3d.vercel.app/",
  "3d-arch-lighting-studio": "https://macshi716.github.io/3d-arch-lighting-studio/",
  "core-system-spec-3d": "https://core-system-spec-3d.vercel.app/",
  "seen-camera-prototype": "https://macshi716.github.io/seen-camera-prototype/",
  "mirror-system-demo": "https://macshi716.github.io/mirror-system-demo/",
  "anti-addiction-focus-web": "https://macshi716.github.io/anti-addiction-focus-web/",
  "fiverr-web-portfolio-hub": "https://fiverr-web-portfolio-hub.vercel.app/",
};
const results = []; const metrics = {};
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok, detail: String(detail) }); console.log((ok ? "PASS " : "FAIL ") + name + (detail ? " — " + detail : "")); };
const exe = process.env.HOME + "/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome";
const browser = await chromium.launch({ executablePath: exe, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const net = { external: [], failed: [], errors: [] };
async function newPage(label, opts = {}, init) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage();
  p.on("request", (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith("data:") && !u.startsWith("blob:")) net.external.push(label + " " + u); });
  p.on("requestfailed", (r) => net.failed.push(label + " " + r.url() + " " + (r.failure()?.errorText || "")));
  p.on("console", (m) => { if (m.type() === "error") net.errors.push(label + " console: " + m.text()); });
  p.on("pageerror", (e) => net.errors.push(label + " pageerror: " + e.message));
  const resp = await p.goto(BASE, { waitUntil: "load" });
  check(label + "：HTTP 200", resp.status() === 200, resp.status());
  return { ctx, p };
}
const st = (p) => p.evaluate(() => window.__GALLERY_DEBUG__.state());
const waitReady = (p) => p.waitForFunction(() => window.__GALLERY_DEBUG__ && window.__GALLERY_DEBUG__.state().ready && window.__GALLERY_DEBUG__.state().frames > 3, null, { timeout: 90000 });
const waitIdle = async (p, ms = 600) => { await p.waitForFunction(() => !window.__GALLERY_DEBUG__.state().flying, null, { timeout: 60000 }); await p.waitForTimeout(ms); };
const pix = (p) => p.evaluate(() => {
  const src = document.getElementById("scene"); const c = document.createElement("canvas"); c.width = 64; c.height = 40; const x = c.getContext("2d");
  x.drawImage(src, 0, 0, 64, 40); const d = x.getImageData(0, 0, 64, 40).data; const lum = []; let nb = 0, sum = 0, sum2 = 0;
  for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; lum.push(l); sum += l; sum2 += l * l; if (l > 12) nb++; }
  const n = lum.length, mean = sum / n; return { lum, mean: +mean.toFixed(1), std: +Math.sqrt(sum2 / n - mean * mean).toFixed(1), nonBlack: +(nb / n).toFixed(3) };
});
const diff = (a, b) => +(a.lum.reduce((s, v, i) => s + Math.abs(v - b.lum[i]), 0) / a.lum.length).toFixed(2);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const audit = (p) => p.evaluate(() => {
  const parse = (s) => { const m = s.match(/[\d.]+/g) || [0, 0, 0, 0]; return [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]]; };
  const L = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const blend = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const vis = (el) => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return false; } return true; };
  let minC = 99, worst = "", n = 0; const fails = [];
  for (const el of document.querySelectorAll("body *")) {
    if (!vis(el) || el.closest("svg") || el.tagName === "CANVAS") continue;
    const hasText = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()); if (!hasText) continue;
    const fg = parse(getComputedStyle(el).color); const layers = [];
    for (let e = el; e; e = e.parentElement) { const bg = parse(getComputedStyle(e).backgroundColor); if (bg[3] > 0) layers.push(bg); if (bg[3] >= 1) break; }
    const bases = layers.length && layers[layers.length - 1][3] >= 1 ? [null] : [[255, 255, 255, 1], [0, 0, 0, 1]];
    let r = 99; for (const base of bases) { let col = base || layers[layers.length - 1]; const ls = base ? layers : layers.slice(0, -1); for (let i = ls.length - 1; i >= 0; i--) col = blend(ls[i], col); r = Math.min(r, ratio(blend(fg, col), col)); }
    n++; if (r < minC) { minC = r; worst = el.tagName + "." + el.className + " '" + el.textContent.trim().slice(0, 20) + "'"; } if (r < 4.5) fails.push(worst);
  }
  let minT = 999, smallT = []; for (const el of document.querySelectorAll("button,a[href],[role=switch]")) { if (!vis(el)) continue; const r = el.getBoundingClientRect(); const m = Math.min(r.width, r.height); if (m < minT) minT = m; if (r.width < 24 || r.height < 24) smallT.push((el.id || el.textContent.trim().slice(0, 10)) + " " + Math.round(r.width) + "x" + Math.round(r.height)); }
  const de = document.documentElement;
  return { textCount: n, minContrast: +minC.toFixed(2), worst, fails: fails.slice(0, 5), minTarget: Math.round(minT), smallTargets: smallT, scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, bodySW: document.body.scrollWidth };
});
async function auditCheck(p, label) {
  const a = await audit(p); metrics[label] = a;
  check(label + "：0 横向溢出", a.scrollWidth <= a.clientWidth && a.bodySW <= a.clientWidth, "scrollWidth " + a.scrollWidth + " / clientWidth " + a.clientWidth);
  check(label + "：文本对比度 ≥ 4.5:1", a.minContrast >= 4.5, a.textCount + " 个文本元素，最低 " + a.minContrast + ":1（" + a.worst + "）");
  check(label + "：触控热区 ≥ 24px", a.smallTargets.length === 0, "最小边 " + a.minTarget + "px" + (a.smallTargets.length ? "；过小：" + a.smallTargets.join(", ") : ""));
}
async function renderCheck(p, label, shot) {
  const s = await st(p); const px = await pix(p);
  check(label + "：.glb 资产加载 3/3", s.glbLoaded === 3 && s.glbFailed === 0, s.glbLoaded + "/" + s.glbTotal);
  check(label + "：WebGL 画布非黑屏非空白", px.nonBlack > 0.3 && px.std > 8, "非黑像素 " + px.nonBlack + "，亮度均值 " + px.mean + "，标准差 " + px.std);
  if (shot) await p.screenshot({ path: SHOTS + shot });
  return { s, px };
}

// ================= A. 桌面 1280×800 =================
{
  const { ctx, p } = await newPage("桌面");
  await waitReady(p); await p.waitForTimeout(1500);
  const { px: dayPx, s: s0 } = await renderCheck(p, "桌面暖光", "01-desktop-day-overview.png");
  check("调试钩子只读", await p.evaluate(() => { try { window.__GALLERY_DEBUG__ = null; } catch {} return !!window.__GALLERY_DEBUG__ && Object.isFrozen(window.__GALLERY_DEBUG__); }), "");
  await auditCheck(p, "桌面暖光");
  // 导航飞镜
  await p.click("#nav button[data-idx='0']"); await waitIdle(p);
  const sA = await st(p); const pA = await pix(p);
  check("导航飞镜 → chrono-3d-atelier", sA.selected === "chrono-3d-atelier" && sA.activeNav === "chrono-3d-atelier" && dist(sA.camera, s0.camera) > 3, "相机 (" + [sA.camera.x, sA.camera.z] + ")，位移 " + dist(sA.camera, s0.camera).toFixed(2) + "，像素差 " + diff(pA, dayPx));
  await p.click("#nav button[data-idx='4']"); await waitIdle(p);
  const sB = await st(p); const pB = await pix(p);
  check("导航飞镜 → seen-camera-prototype", sB.selected === "seen-camera-prototype" && dist(sA.camera, sB.camera) > 3 && diff(pA, pB) > 5, "相机 (" + [sB.camera.x, sB.camera.z] + ")，位移 " + dist(sA.camera, sB.camera).toFixed(2) + "，像素差 " + diff(pA, pB));
  check("导航高亮当前项", await p.$eval("#nav button[data-idx='4']", (b) => b.getAttribute("aria-current") === "true"), "");
  const sB2 = await st(p); const ex = sB2.exhibits.find((e) => e.id === "seen-camera-prototype");
  check("飞镜触发底座光环与聚光反馈", ex.ring > 0.6 && ex.spotIntensity > 60, "ring " + ex.ring + "，聚光 " + ex.spotIntensity);
  // 卡片：8 个链接
  await p.click("#nav button[data-idx='0']"); await waitIdle(p, 200);
  const seen = [];
  for (let i = 0; i < 8; i++) {
    const c = await p.evaluate(() => { const a = document.getElementById("cardLink"); return { id: document.getElementById("card").dataset.id, href: a.href, target: a.target, rel: a.rel, title: document.getElementById("cardTitle").textContent }; });
    seen.push(c); await p.click("#cardNext"); await p.waitForTimeout(150);
  }
  const linkOk = seen.every((c) => EXPECT[c.id] === c.href && c.target === "_blank" && /noopener/.test(c.rel) && /noreferrer/.test(c.rel)) && new Set(seen.map((c) => c.id)).size === 8;
  check("卡片 8 个展品线上链接 href 准确且 target=_blank", linkOk, seen.map((c) => c.id + "→" + c.href).join("；"));
  await waitIdle(p, 100);
  await p.click("#cardPrev"); await waitIdle(p, 200);
  check("上一个展台切换", (await st(p)).selected === "fiverr-web-portfolio-hub", (await st(p)).selected);
  await p.click("#cardNext"); await waitIdle(p, 200);
  check("下一个展台切换（循环）", (await st(p)).selected === "chrono-3d-atelier", (await st(p)).selected);
  await auditCheck(p, "桌面暖光+卡片");
  // 关闭 + 全景
  await p.click("#cardClose"); check("关闭卡片", await p.$eval("#card", (c) => c.hidden), "");
  await p.click("#nav button[data-idx='-1']"); await waitIdle(p, 800);
  // WASD
  const k0 = await st(p); const kp0 = await pix(p);
  await p.mouse.move(640, 760);
  await p.keyboard.down("w"); await p.waitForTimeout(1600); await p.keyboard.up("w");
  await p.keyboard.down("d"); await p.waitForTimeout(1000); await p.keyboard.up("d"); await p.waitForTimeout(800);
  const k1 = await st(p); const kp1 = await pix(p);
  check("WASD 键盘漫游（W/D）", k1.camera.z < k0.camera.z - 0.5 && k1.camera.x > k0.camera.x + 0.2 && diff(kp0, kp1) > 3, "z " + k0.camera.z + "→" + k1.camera.z + "，x " + k0.camera.x + "→" + k1.camera.x + "，像素差 " + diff(kp0, kp1));
  await p.keyboard.press("r"); await waitIdle(p, 600);
  check("R 复位全景", dist((await st(p)).camera, s0.camera) < 0.2, JSON.stringify((await st(p)).camera));
  // 点击地面
  const f0 = await st(p);
  await p.mouse.click(330, 720); await p.waitForTimeout(250);
  const fMid = await st(p); await p.screenshot({ path: SHOTS + "05-desktop-floor-ripple.png" });
  await waitIdle(p, 400); const f1 = await st(p);
  check("点击地面漫游：落点光环 + 相机移动", fMid.ripplesTotal === f0.ripplesTotal + 1 && fMid.ripplesActive >= 1 && dist(f1.camera, f0.camera) > 1, "光环 " + f0.ripplesTotal + "→" + fMid.ripplesTotal + "（活动 " + fMid.ripplesActive + "），相机位移 " + dist(f1.camera, f0.camera).toFixed(2));
  // 悬停
  await p.keyboard.press("r"); await waitIdle(p, 800);
  const h0 = await st(p); const tgt = h0.exhibits.find((e) => e.id === "chrono-3d-atelier");
  await p.mouse.move(tgt.screen.x, tgt.screen.y + 30); await p.waitForTimeout(400); await p.mouse.move(tgt.screen.x + 2, tgt.screen.y + 32); await p.waitForTimeout(2200);
  const h1 = await st(p); const e0 = tgt, e1 = h1.exhibits.find((e) => e.id === "chrono-3d-atelier");
  const tipOn = await p.evaluate(() => !document.getElementById("tip").hidden && document.getElementById("tipName").textContent);
  const cursor = await p.$eval("#scene", (c) => c.style.cursor);
  check("悬停展台：状态/微浮/聚光/光环/名牌/指针", h1.hovered === "chrono-3d-atelier" && e1.float > e0.float + 0.15 && e1.spotIntensity > e0.spotIntensity * 1.8 && e1.ring > e0.ring + 0.3 && tipOn && cursor === "pointer",
    "hovered=" + h1.hovered + "，微浮 " + e0.float + "→" + e1.float + "，聚光 " + e0.spotIntensity + "→" + e1.spotIntensity + "，光环 " + e0.ring + "→" + e1.ring + "，名牌「" + tipOn + "」，cursor=" + cursor);
  metrics.hover = { before: e0, after: e1 };
  await p.screenshot({ path: SHOTS + "03-desktop-hover.png" });
  // 点击展台
  await p.mouse.click(tgt.screen.x + 2, tgt.screen.y + 32); await waitIdle(p, 900);
  const c1 = await st(p);
  check("点击展台：聚焦并弹出信息卡片", c1.selected === "chrono-3d-atelier" && !(await p.$eval("#card", (c) => c.hidden)), "selected=" + c1.selected);
  await p.screenshot({ path: SHOTS + "04-desktop-focus-card.png" });
  // 昼夜切换
  const d0 = await st(p); const dp0 = await pix(p);
  await p.click("#themeBtn"); await p.waitForTimeout(300);
  const toastTxt = await p.$eval("#toast", (t) => (t.hidden ? "" : t.textContent));
  await p.waitForFunction(() => window.__GALLERY_DEBUG__.state().modeT === 1, null, { timeout: 30000 }); await p.waitForTimeout(600);
  const d1 = await st(p); const dp1 = await pix(p);
  check("昼夜切换 → 暗黑赛博展厅", d1.mode === "night" && d0.background !== d1.background && d1.hemiIntensity < d0.hemiIntensity && diff(dp0, dp1) > 15 && /暗黑赛博/.test(toastTxt) && (await p.$eval("html", (h) => h.dataset.theme)) === "night",
    "背景 " + d0.background + "→" + d1.background + "，半球光 " + d0.hemiIntensity + "→" + d1.hemiIntensity + "，聚光色 " + d0.exhibits[0].spotColor + "→" + d1.exhibits[0].spotColor + "，像素亮度 " + dp0.mean + "→" + dp1.mean + "（差 " + diff(dp0, dp1) + "），Toast「" + toastTxt + "」");
  await auditCheck(p, "桌面赛博+卡片");
  await p.screenshot({ path: SHOTS + "06-desktop-night-card.png" });
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  check("Esc 关闭卡片", await p.$eval("#card", (c) => c.hidden), "");
  await p.keyboard.press("r"); await waitIdle(p, 1000);
  await renderCheck(p, "桌面赛博", "02-desktop-night-overview.png");
  await auditCheck(p, "桌面赛博");
  // 静音
  const m0 = (await st(p)).muted; await p.click("#muteBtn"); await p.waitForTimeout(200);
  const m1 = await st(p); const pressed = await p.$eval("#muteBtn", (b) => b.getAttribute("aria-pressed"));
  await p.click("#muteBtn"); await p.waitForTimeout(200); const m2 = await st(p);
  check("静音开关切换", m0 === false && m1.muted === true && pressed === "true" && m2.muted === false, "muted " + m0 + "→" + m1.muted + "→" + m2.muted + "，aria-pressed=" + pressed);
  await p.click("#themeBtn"); await p.waitForFunction(() => window.__GALLERY_DEBUG__.state().modeT === 0, null, { timeout: 30000 });
  check("切回美术馆暖光", (await st(p)).mode === "day", (await st(p)).background);
  await ctx.close();
}
// ================= B. 手机 390×844 =================
{
  const { ctx, p } = await newPage("手机", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await waitReady(p); await p.waitForTimeout(1500);
  await renderCheck(p, "手机暖光", "07-mobile-day.png");
  await auditCheck(p, "手机暖光");
  await p.tap("#nav button[data-idx='2']"); await waitIdle(p, 800);
  check("手机导航飞镜 + 卡片", (await st(p)).selected === "3d-arch-lighting-studio" && !(await p.$eval("#card", (c) => c.hidden)), (await st(p)).selected);
  await auditCheck(p, "手机暖光+卡片");
  await p.screenshot({ path: SHOTS + "08-mobile-day-card.png" });
  await p.tap("#themeBtn"); await p.waitForFunction(() => window.__GALLERY_DEBUG__.state().modeT === 1, null, { timeout: 30000 }); await p.waitForTimeout(500);
  await auditCheck(p, "手机赛博+卡片");
  await p.screenshot({ path: SHOTS + "09-mobile-night-card.png" });
  await p.tap("#cardClose"); await p.tap("#nav button[data-idx='-1']"); await waitIdle(p, 800);
  await renderCheck(p, "手机赛博", "10-mobile-night.png");
  await auditCheck(p, "手机赛博");
  await ctx.close();
}
// ================= C. prefers-reduced-motion =================
{
  const { ctx, p } = await newPage("减弱动态", { reducedMotion: "reduce" });
  await waitReady(p);
  await p.click("#nav button[data-idx='5']"); await p.waitForTimeout(1200);
  const s = await st(p);
  check("prefers-reduced-motion：飞镜快速完成且无报错", s.reducedMotion && !s.flying && s.selected === "mirror-system-demo" && s.exhibits[5].float <= 0.13, "reducedMotion=" + s.reducedMotion + "，微浮 " + s.exhibits[5].float);
  await p.click("#themeBtn"); await p.waitForTimeout(400);
  check("减弱动态下昼夜即时切换", (await st(p)).modeT === 1, "modeT=" + (await st(p)).modeT);
  await ctx.close();
}
// ================= D. 无 WebGL 降级 =================
{
  const { ctx, p } = await newPage("无WebGL", {}, () => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/i.test(t) ? null : o.call(this, t, ...a); }; });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => ({ shown: !document.getElementById("nogl").hidden, links: [...document.querySelectorAll("#noglList a")].map((a) => a.href), dbg: window.__GALLERY_DEBUG__?.state() }));
  check("无 WebGL 优雅降级（不白屏、列出 8 个链接）", r.shown && r.links.length === 8 && r.links.every((h) => Object.values(EXPECT).includes(h)) && r.dbg.webgl === false, "降级面板 " + r.shown + "，链接 " + r.links.length);
  await p.screenshot({ path: SHOTS + "11-no-webgl.png" });
  await ctx.close();
}
await browser.close();
check("全程 0 外部请求", net.external.length === 0, net.external.slice(0, 5).join(" | ") || "0");
check("全程 0 请求失败", net.failed.length === 0, net.failed.slice(0, 5).join(" | ") || "0");
check("全程 0 console error / 0 pageerror", net.errors.length === 0, net.errors.slice(0, 5).join(" | ") || "0");
const pass = results.filter((r) => r.ok).length;
fs.writeFileSync("qa/results.json", JSON.stringify({ when: new Date().toISOString(), pass, total: results.length, results, metrics: Object.fromEntries(Object.entries(metrics).map(([k, v]) => [k, v])) }, null, 2));
console.log("TOTAL " + pass + "/" + results.length);
