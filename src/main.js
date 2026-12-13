import "./style.css";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EXHIBITS } from "./exhibits.js";
import { buildSculpture } from "./sculptures.js";
import { sfx, unlock, isMuted, setMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(pointer: coarse)").matches;
const root = document.documentElement;
const EYE = 1.65, BOUNDS = { x: 12.3, zMin: -22.5, zMax: 9.5 };

// ---------- 像素图标（昼夜开关 / 静音） ----------
function pixelSvg(svg, cells, color) { svg.innerHTML = cells.map(([x, y]) => '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + color + '"/>').join(""); }
(() => {
  const sun = []; for (let y = 5; y <= 9; y++) for (let x = 5; x <= 9; x++) sun.push([x, y]);
  [[7, 1], [7, 2], [7, 12], [7, 13], [1, 7], [2, 7], [12, 7], [13, 7], [3, 3], [11, 3], [3, 11], [11, 11], [4, 4], [10, 4], [4, 10], [10, 10]].forEach((p) => sun.push(p));
  pixelSvg(document.querySelector(".pix.sun"), sun, "#3a2a14");
  const moon = []; for (let y = 2; y <= 12; y++) for (let x = 2; x <= 12; x++) { const d1 = Math.hypot(x - 7, y - 7), d2 = Math.hypot(x - 9.5, y - 5.5); if (d1 <= 5.2 && d2 > 4) moon.push([x, y]); }
  [[12, 2], [13, 3], [11, 3], [12, 4]].forEach((p) => moon.push(p));
  pixelSvg(document.querySelector(".pix.moon"), moon, "#ffffff");
})();
const ICON_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const ICON_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';

// ---------- Toast ----------
let toastTimer = 0;
function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2200); }

// ---------- WebGL 检测与降级 ----------
function hasWebGL() { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch { return false; } }
function showNoGL() {
  $("loader").classList.add("done"); $("nogl").hidden = false;
  $("noglList").innerHTML = EXHIBITS.map((e) => '<li><a href="' + e.url + '" target="_blank" rel="noopener noreferrer">' + e.zh + "</a></li>").join("");
  window.__GALLERY_DEBUG__ = Object.freeze({ state: () => ({ webgl: false, ready: true, glbLoaded: 0 }) });
}
if (!hasWebGL()) showNoGL(); else { try { init(); } catch (err) { console.warn("3D init failed", err); showNoGL(); } }

function init() {
  const canvas = $("scene");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.FogExp2(0xefe9df, 0.012);
  const camera = new THREE.PerspectiveCamera(isTouch ? 70 : 60, 1, 0.1, 120);

  // ---------- 灯光 ----------
  const hemi = new THREE.HemisphereLight(0xfff7ea, 0xb9ad9c, 1.4); scene.add(hemi);
  const sunL = new THREE.DirectionalLight(0xfff1d6, 2.2); sunL.position.set(8, 16, 6); sunL.castShadow = true;
  sunL.shadow.mapSize.set(1024, 1024); Object.assign(sunL.shadow.camera, { left: -16, right: 16, top: 20, bottom: -20, near: 1, far: 50 }); sunL.shadow.bias = -0.0008;
  sunL.target.position.set(0, 0, -7); scene.add(sunL, sunL.target);

  // ---------- 材质（可随主题过渡） ----------
  function terrazzo() {
    const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d");
    x.fillStyle = "#808080"; x.fillRect(0, 0, 512, 512);
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2600; i++) { const v = 90 + rnd() * 120; x.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; x.beginPath(); x.arc(rnd() * 512, rnd() * 512, 0.6 + rnd() * 2.6, 0, 7); x.fill(); }
    x.strokeStyle = "rgba(40,40,40,.5)"; x.lineWidth = 2; for (let i = 0; i <= 512; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 9); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const mats = {
    floor: new THREE.MeshStandardMaterial({ color: 0xe9e4dc, map: terrazzo(), roughness: 0.28, metalness: 0.08, envMapIntensity: 0.6 }),
    wall: new THREE.MeshStandardMaterial({ color: 0xefeae2, roughness: 0.9, metalness: 0 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xdedad2, roughness: 0.7, metalness: 0.02 }),
    stone_top: new THREE.MeshStandardMaterial({ color: 0xf1efea, roughness: 0.4, metalness: 0.02 }),
    stone_dark: new THREE.MeshStandardMaterial({ color: 0x4a4a50, roughness: 0.6, metalness: 0.1 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc69a5a, roughness: 0.3, metalness: 0.9 }),
    panel: new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.35, metalness: 0.2 }),
    neon: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd9a0, emissiveIntensity: 0.4, roughness: 0.5 }),
    neon2: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd9a0, emissiveIntensity: 0.4, roughness: 0.5 }),
    sky: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xfff8ec, emissiveIntensity: 1.2, side: THREE.DoubleSide }),
    beam: new THREE.MeshStandardMaterial({ color: 0xe7e2d9, roughness: 0.8 }),
  };

  // ---------- 建筑空间 ----------
  const W = 27, L = 36, CZ = -6.5, H = 6.6;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), mats.floor); floor.rotation.x = -Math.PI / 2; floor.position.z = CZ; floor.receiveShadow = true; floor.name = "floor"; scene.add(floor);
  const box = (w, h, d, m, x, y, z, shadow = false) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = shadow; scene.add(o); return o; };
  box(0.4, H, L, mats.wall, -W / 2, H / 2, CZ); box(0.4, H, L, mats.wall, W / 2, H / 2, CZ); box(W, H, 0.4, mats.wall, 0, H / 2, CZ - L / 2);
  box(9.5, H, 0.4, mats.wall, -9, H / 2, CZ + L / 2); box(9.5, H, 0.4, mats.wall, 9, H / 2, CZ + L / 2); box(8.5, 1.6, 0.4, mats.wall, 0, H - 0.8, CZ + L / 2);
  // 挑高格栅吊顶 + 采光天窗
  box(W, 0.3, L, mats.beam, 0, H + 0.15, CZ);
  const sky1 = new THREE.Mesh(new THREE.PlaneGeometry(6, L - 6), mats.sky); sky1.rotation.x = Math.PI / 2; sky1.position.set(0, H - 0.01, CZ); scene.add(sky1);
  for (let z = CZ - L / 2 + 3; z <= CZ + L / 2 - 3; z += 1.5) box(6.2, 0.35, 0.12, mats.beam, 0, H - 0.2, z);
  for (const x of [-3.1, 3.1]) box(0.25, 0.5, L - 5.6, mats.beam, x, H - 0.25, CZ);
  // 霓虹/暖光边缘灯带
  for (const s of [-1, 1]) { box(0.06, 0.06, L - 1, mats.neon, s * (W / 2 - 0.25), 0.05, CZ); box(0.06, 0.06, L - 1, mats.neon2, s * (W / 2 - 0.25), H - 0.05, CZ); box(0.06, 0.06, 6, mats.neon2, s * 3.25, H - 0.52, CZ); }
  box(W - 1, 0.06, 0.06, mats.neon, 0, 0.05, CZ - L / 2 + 0.25);
  // 后墙主题字
  function textTex(lines, w = 1024, h = 256, fg = "#1d1d1f", bg = null) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle";
    lines.forEach(([t, size, weight], i) => { x.font = (weight || 600) + " " + size + 'px "Noto Sans CJK SC","Noto Serif CJK SC",system-ui,sans-serif'; x.fillText(t, w / 2, h * (lines.length === 1 ? 0.5 : 0.3 + i * (0.42 / (lines.length - 1)))); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const backTitle = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), new THREE.MeshBasicMaterial({ map: textTex([["MALCOAM SHI · SPATIAL PORTFOLIO", 76, 700], ["3D 空间作品美术馆 · 8 件线上作品", 54, 500]], 1600, 400, "#ffffff"), transparent: true }));
  backTitle.position.set(0, 3.6, CZ - L / 2 + 0.22); scene.add(backTitle);

  // ---------- 展台与展品 ----------
  const stations = EXHIBITS.map((e, i) => {
    const [x, z] = e.pos; const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const ringMat = new THREE.MeshBasicMaterial({ color: e.neon, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.22, 64), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; g.add(ring);
    const pulse = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.08, 64), ringMat.clone()); pulse.rotation.x = -Math.PI / 2; pulse.position.y = 0.015; pulse.material.opacity = 0; g.add(pulse);
    const spot = new THREE.SpotLight(0xffd9a0, 40, 9, 0.32, 0.55, 1.6); spot.position.set(x, H - 0.4, z); spot.target.position.set(x, 1, z); scene.add(spot, spot.target);
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.25, H - 1.4, 40, 1, true), coneMat); cone.position.y = (H - 1.4) / 2 + 1.2; g.add(cone);
    const fixture = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.35, 20), mats.stone_dark); fixture.position.y = H - 0.45; g.add(fixture);
    const sc = buildSculpture(e.id); const holder = new THREE.Group(); holder.position.y = 1.0; holder.add(sc.group); g.add(holder);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.6, 16), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.3; hit.userData.idx = i; g.add(hit);
    // 观赏位：侧排面向中轴，中轴展台从入口方向看
    const dir = x === 0 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(-Math.sign(x), 0, 0.55).normalize();
    const view = new THREE.Vector3(x, 0, z).addScaledVector(dir, isTouch ? 4.8 : 3.6); view.y = isTouch ? 2.2 : 1.8;
    return { e, i, g, ring, pulse, spot, cone, holder, sc, hit, view, dir, hover: 0, sel: 0, float: 0, spin: 0, pulseT: 0, label: null };
  });
  const hitMeshes = stations.map((s) => s.hit);

  // ---------- GLB 资产（forma 离线生成） ----------
  const glb = { loaded: 0, total: 3, failed: 0 };
  const loader = new GLTFLoader(); const base = import.meta.env.BASE_URL;
  const loadGLB = (name) => new Promise((res) => loader.load(base + "models/" + name + ".glb", (g) => { glb.loaded++; g.scene.traverse((o) => { if (o.isMesh) { const n = o.material && o.material.name; o.material = mats[n] || mats.stone; o.castShadow = true; o.receiveShadow = true; } }); res(g.scene); }, undefined, () => { glb.failed++; res(null); }));
  Promise.all(["pedestal", "column", "plaque"].map(loadGLB)).then(([ped, col, plq]) => {
    stations.forEach((s) => {
      if (ped) { const p = ped.clone(); s.g.add(p); }
      if (plq) { // 展台铭牌：缩小的 plaque.glb + 名称贴图
        const p = plq.clone(); p.scale.setScalar(0.42); const off = s.dir.clone().multiplyScalar(1.15); p.position.set(off.x, 0, off.z); p.rotation.y = Math.atan2(s.dir.x, s.dir.z); s.g.add(p);
        const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.72), new THREE.MeshBasicMaterial({ map: textTex([[s.e.zh.split(" · ")[0], 64, 700], [s.e.id, 40, 500]], 1024, 512, "#f4ead8", "#18181d") }));
        lab.position.set(0, 1.4, 0.07); p.add(lab); s.label = lab;
      }
    });
    if (col) for (const sx of [-11, 11]) for (let z = 8; z >= -22; z -= 6) { const c = col.clone(); c.position.set(sx, 0, z); c.scale.y = H / 6; scene.add(c); colliders.push({ x: sx, z, r: 0.7 }); }
    if (plq) { const p = plq.clone(); p.scale.setScalar(1.1); p.position.set(-4.2, 0, 6.4); p.rotation.y = 0.45; scene.add(p);
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.72), new THREE.MeshBasicMaterial({ map: textTex([["3D 空间作品美术馆", 90, 700], ["Malcoam Shi · 8 件线上作品", 54, 500], ["WASD 漫游 · 点击展台查看", 46, 400]], 1024, 600, "#f4ead8", "#18181d") }));
      lab.position.set(0, 1.4, 0.07); p.add(lab); colliders.push({ x: -4.2, z: 6.4, r: 1.0 }); }
    finishLoad();
  });
  const colliders = stations.map((s) => ({ x: s.e.pos[0], z: s.e.pos[1], r: 1.45 }));

  // ---------- 主题 ----------
  const THEMES = {
    day: { bg: 0xf3efe8, fog: 0xefe9df, fogD: 0.012, hemiS: 0xfff7ea, hemiG: 0xb9ad9c, hemiI: 1.35, sun: 0xfff1d6, sunI: 2.0, spot: 0xffd9a0, spotI: 38, cone: 0xffe2b0, coneO: 0.05,
      floor: 0xe9e4dc, floorR: 0.28, floorM: 0.08, wall: 0xefeae2, beam: 0xe7e2d9, stone: 0xdedad2, stoneTop: 0xf1efea, stoneDark: 0x4a4a50, neon: 0xffd9a0, neon2: 0xffd9a0, neonI: 0.35, sky: 0xfff8ec, skyI: 1.25, ringBlend: THREE.NormalBlending, env: 0.6, expo: 1.0 },
    night: { bg: 0x05060b, fog: 0x070814, fogD: 0.03, hemiS: 0x3a3f7a, hemiG: 0x05050a, hemiI: 0.28, sun: 0x6a7cff, sunI: 0.35, spot: 0x9fefff, spotI: 120, cone: 0x7fe9ff, coneO: 0.09,
      floor: 0x15161e, floorR: 0.22, floorM: 0.25, wall: 0x11121b, beam: 0x16172a, stone: 0x2a2b36, stoneTop: 0x34354a, stoneDark: 0x0b0b10, neon: 0x22e6ff, neon2: 0x9b5cff, neonI: 2.6, sky: 0x2a1c55, skyI: 0.6, ringBlend: THREE.AdditiveBlending, env: 0.18, expo: 1.1 },
  };
  let mode = "day", modeT = 0, modeTarget = 0; // 0=day 1=night
  const cA = new THREE.Color(), cB = new THREE.Color();
  const mix = (a, b, t) => cA.setHex(a).lerp(cB.setHex(b), t);
  const lerp = (a, b, t) => a + (b - a) * t;
  function applyTheme(t) {
    const d = THEMES.day, n = THEMES.night;
    scene.background = (scene.background || new THREE.Color()).copy(mix(d.bg, n.bg, t));
    scene.fog.color.copy(mix(d.fog, n.fog, t)); scene.fog.density = lerp(d.fogD, n.fogD, t);
    hemi.color.copy(mix(d.hemiS, n.hemiS, t)); hemi.groundColor.copy(mix(d.hemiG, n.hemiG, t)); hemi.intensity = lerp(d.hemiI, n.hemiI, t);
    sunL.color.copy(mix(d.sun, n.sun, t)); sunL.intensity = lerp(d.sunI, n.sunI, t);
    mats.floor.color.copy(mix(d.floor, n.floor, t)); mats.floor.roughness = lerp(d.floorR, n.floorR, t); mats.floor.metalness = lerp(d.floorM, n.floorM, t);
    mats.wall.color.copy(mix(d.wall, n.wall, t)); mats.beam.color.copy(mix(d.beam, n.beam, t));
    mats.stone.color.copy(mix(d.stone, n.stone, t)); mats.stone_top.color.copy(mix(d.stoneTop, n.stoneTop, t)); mats.stone_dark.color.copy(mix(d.stoneDark, n.stoneDark, t));
    mats.neon.emissive.copy(mix(d.neon, n.neon, t)); mats.neon2.emissive.copy(mix(d.neon2, n.neon2, t)); mats.neon.emissiveIntensity = mats.neon2.emissiveIntensity = lerp(d.neonI, n.neonI, t);
    mats.sky.emissive.copy(mix(d.sky, n.sky, t)); mats.sky.emissiveIntensity = lerp(d.skyI, n.skyI, t);
    scene.environmentIntensity = lerp(d.env, n.env, t); renderer.toneMappingExposure = lerp(d.expo, n.expo, t);
    backTitle.material.color.copy(mix(0x3b2b18, 0x9fefff, t));
    stations.forEach((s) => { s.baseSpot = mix(d.spot, n.spot, t).getHex(); s.spotBase = lerp(d.spotI, n.spotI, t); s.cone.material.color.copy(mix(d.cone, n.cone, t)); s.coneBase = lerp(d.coneO, n.coneO, t);
      const ringCol = mix(0xc8862e, s.e.neon, t); s.ring.material.color.copy(ringCol); s.pulse.material.color.copy(ringCol); });
  }
  applyTheme(0);
  function setMode(next, silent) {
    if (next === mode) return; mode = next; modeTarget = mode === "night" ? 1 : 0; if (reduced) { modeT = modeTarget; applyTheme(modeT); }
    root.dataset.theme = mode; const b = $("themeBtn"); b.setAttribute("aria-checked", String(mode === "night"));
    b.setAttribute("aria-label", "切换昼夜展厅灯光：当前" + (mode === "night" ? "暗黑赛博展厅" : "美术馆暖光"));
    stations.forEach((s) => (s.ring.material.blending = s.pulse.material.blending = mode === "night" ? THREE.AdditiveBlending : THREE.NormalBlending));
    stations.forEach((s) => { s.ring.material.needsUpdate = s.pulse.material.needsUpdate = true; });
    try { localStorage.setItem("gallery-theme", mode); } catch {}
    if (!silent) { unlock(); mode === "night" ? sfx.themeNight() : sfx.themeDay(); toast(mode === "night" ? "已切换：暗黑赛博展厅" : "已切换：美术馆暖光"); }
  }
  $("themeBtn").addEventListener("click", () => setMode(mode === "day" ? "night" : "day"));
  stations.forEach((s) => (s.ring.material.blending = s.pulse.material.blending = THREE.NormalBlending));

  // ---------- 静音 ----------
  const muteBtn = $("muteBtn");
  const renderMute = () => { const m = isMuted(); muteBtn.innerHTML = m ? ICON_OFF : ICON_ON; muteBtn.setAttribute("aria-pressed", String(m)); muteBtn.setAttribute("aria-label", m ? "取消静音" : "静音"); muteBtn.title = m ? "已静音" : "音效开启"; };
  renderMute();
  muteBtn.addEventListener("click", () => { unlock(); setMuted(!isMuted()); renderMute(); if (!isMuted()) sfx.unmute(); toast(isMuted() ? "音效已静音" : "音效已开启"); });

  // ---------- 相机控制 ----------
  const HOME = { pos: new THREE.Vector3(0, EYE + 0.6, 9.0), yaw: 0, pitch: -0.12 };
  const cam = { pos: HOME.pos.clone(), yaw: HOME.yaw, pitch: HOME.pitch, vel: new THREE.Vector3() };
  let fly = null; // {from,to,yaw0,yaw1,p0,p1,t,dur}
  const keys = new Set();
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
  function lookYawPitch(from, target) { const d = target.clone().sub(from); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; }
  function flyTo(pos, yaw, pitch, dur = 1.25) {
    fly = { from: cam.pos.clone(), to: pos.clone(), yaw0: cam.yaw, yaw1: cam.yaw + angDiff(cam.yaw, yaw), p0: cam.pitch, p1: pitch, t: 0, dur: reduced ? 0.15 : dur }; cam.vel.set(0, 0, 0);
  }
  function collide(p) {
    p.x = THREE.MathUtils.clamp(p.x, -BOUNDS.x, BOUNDS.x); p.z = THREE.MathUtils.clamp(p.z, BOUNDS.zMin, BOUNDS.zMax);
    for (const c of colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d < c.r) { const k = (c.r - d) / (d || 1e-4); p.x += dx * k; p.z += dz * k; } }
    return p;
  }
  function goHome(silent) { flyTo(HOME.pos, HOME.yaw, HOME.pitch, 1.4); select(-1); setActiveNav(-1); if (!silent) { unlock(); sfx.fly(); toast("全景视角"); } }
  function focusStation(i, open = true) {
    const s = stations[i]; const t = lookYawPitch(s.view, new THREE.Vector3(s.e.pos[0], isTouch && window.innerWidth < 720 ? 0.1 : 1.55, s.e.pos[1])); $("tip").hidden = true;
    flyTo(s.view, t.yaw, t.pitch); setActiveNav(i); s.pulseT = 1; unlock(); sfx.fly();
    if (open) openCard(i);
  }

  // ---------- 导航 ----------
  const nav = $("nav");
  const navBtns = [];
  const mkBtn = (label, onClick, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.dataset.idx = String(i); b.addEventListener("click", onClick); nav.appendChild(b); navBtns.push(b); return b; };
  mkBtn("全景", () => goHome(), -1);
  EXHIBITS.forEach((e, i) => mkBtn(e.zh.split(" · ")[0], () => { sfx.click(); focusStation(i); }, i));
  let activeNav = -1;
  function setActiveNav(i) { activeNav = i; navBtns.forEach((b) => b.setAttribute("aria-current", String(Number(b.dataset.idx) === i))); const b = navBtns.find((x) => Number(x.dataset.idx) === i); if (b && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "center", behavior: reduced ? "auto" : "smooth" }); }
  setActiveNav(-1);

  // ---------- 卡片 ----------
  let selected = -1;
  function select(i) { selected = i; if (i < 0) $("card").hidden = true; }
  function openCard(i) {
    const s = stations[i], e = s.e; selected = i;
    $("cardIdx").textContent = "展台 " + String(i + 1).padStart(2, "0") + " / 08";
    $("cardTitle").textContent = e.zh; $("cardEn").textContent = e.en + " · " + e.id;
    $("cardHl").innerHTML = ""; e.highlights.forEach((h) => { const li = document.createElement("li"); li.textContent = h; $("cardHl").appendChild(li); });
    $("cardTags").innerHTML = ""; e.tags.forEach((t) => { const sp = document.createElement("span"); sp.textContent = t; $("cardTags").appendChild(sp); });
    const a = $("cardLink"); a.href = e.url; a.setAttribute("aria-label", "在新标签打开 " + e.zh + " 线上站点");
    $("cardHost").textContent = e.host + " · " + e.url;
    $("card").hidden = false; $("card").dataset.id = e.id;
  }
  $("cardClose").addEventListener("click", () => { select(-1); sfx.close(); });
  $("cardPrev").addEventListener("click", () => { sfx.click(); focusStation((selected + 7) % 8); });
  $("cardNext").addEventListener("click", () => { sfx.click(); focusStation((selected + 1) % 8); });
  $("cardLink").addEventListener("click", () => sfx.click());

  // ---------- 指针：拖拽环顾 / 悬停 / 点击 ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hovered = -1, drag = null, lastClick = 0;
  const ripples = [];
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(hitMeshes, false)[0]; if (h) return { type: "station", idx: h.object.userData.idx, point: h.point };
    const f = ray.intersectObject(floor, false)[0]; if (f) return { type: "floor", point: f.point };
    return null;
  }
  function setHover(i, cx, cy) {
    if (i !== hovered) { hovered = i; if (i >= 0) { sfx.hover(); stations[i].pulseT = 1; } }
    const tip = $("tip");
    if (i >= 0) { $("tipName").textContent = stations[i].e.zh; tip.hidden = false; const r = canvas.getBoundingClientRect(); tip.style.left = Math.min(cx, r.width - 230) + "px"; tip.style.top = Math.min(cy, r.height - 70) + "px"; canvas.style.cursor = "pointer"; }
    else { tip.hidden = true; canvas.style.cursor = drag ? "grabbing" : "grab"; }
  }
  canvas.addEventListener("pointerdown", (ev) => { unlock(); drag = { x: ev.clientX, y: ev.clientY, moved: 0, yaw: cam.yaw, pitch: cam.pitch, id: ev.pointerId }; canvas.setPointerCapture?.(ev.pointerId); });
  canvas.addEventListener("pointermove", (ev) => {
    if (drag) { const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      if (drag.moved > 5) { fly = null; cam.yaw = drag.yaw + dx * 0.0042; cam.pitch = THREE.MathUtils.clamp(drag.pitch + dy * 0.0035, -0.9, 0.6); setHover(-1); return; } }
    if (ev.pointerType === "mouse" || ev.pointerType === "pen") { const p = pick(ev.clientX, ev.clientY); setHover(p && p.type === "station" ? p.idx : -1, ev.clientX, ev.clientY); }
  });
  canvas.addEventListener("pointerleave", () => { if (!drag) setHover(-1); });
  canvas.addEventListener("pointerup", (ev) => {
    const d = drag; drag = null; if (!d || d.moved > 5) return;
    const now = performance.now(); if (now - lastClick < 300) { lastClick = 0; goHome(); return; } lastClick = now;
    const p = pick(ev.clientX, ev.clientY); if (!p) return;
    if (p.type === "station") { sfx.click(); focusStation(p.idx); }
    else walkTo(p.point);
  });
  function walkTo(pt) {
    spawnRipple(pt); sfx.ripple();
    const target = collide(new THREE.Vector3(pt.x, EYE, pt.z));
    const dirv = target.clone().sub(cam.pos); dirv.y = 0;
    const yaw = dirv.lengthSq() > 0.25 ? Math.atan2(-dirv.x, -dirv.z) : cam.yaw;
    flyTo(target, yaw, -0.08, Math.min(1.6, 0.5 + dirv.length() * 0.08));
  }
  function spawnRipple(pt) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.24, 48), new THREE.MeshBasicMaterial({ color: mode === "night" ? 0x6ee7ff : 0xb5762a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(pt.x, 0.02, pt.z); scene.add(m); ripples.push({ m, t: 0 }); rippleCount++;
  }
  let rippleCount = 0;
  window.addEventListener("keydown", (ev) => {
    if (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName)) return;
    const k = ev.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) { keys.add(k); fly = null; if (k.startsWith("arrow")) ev.preventDefault(); }
    if (k === "r") goHome();
    if (k === "escape" && selected >= 0) { select(-1); sfx.close(); }
  });
  window.addEventListener("keyup", (ev) => keys.delete(ev.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  // ---------- 尺寸 ----------
  function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  window.addEventListener("resize", resize); resize();
  $("hint").textContent = isTouch ? "拖拽环顾 · 轻点地面前往 · 轻点展台看详情" : "WASD/方向键漫游 · 拖拽环顾 · 点击地面前往 · 双击或 R 复位";

  // ---------- 主循环 ----------
  const clock = new THREE.Clock(); let elapsed = 0, frames = 0, ready = false;
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), want = new THREE.Vector3();
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function step(dt) {
    elapsed += dt;
    if (modeT !== modeTarget) { modeT += Math.sign(modeTarget - modeT) * dt / 0.9; if (Math.abs(modeT - modeTarget) < 0.02 || (modeTarget === 1 ? modeT > 1 : modeT < 0)) modeT = modeTarget; applyTheme(ease(modeT)); }
    // 键盘漫游（平滑加减速）
    fwd.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)); right.set(-fwd.z, 0, fwd.x); want.set(0, 0, 0);
    if (keys.has("w") || keys.has("arrowup")) want.add(fwd); if (keys.has("s") || keys.has("arrowdown")) want.sub(fwd);
    if (keys.has("d")) want.add(right); if (keys.has("a")) want.sub(right);
    if (keys.has("arrowleft")) cam.yaw += dt * 1.6; if (keys.has("arrowright")) cam.yaw -= dt * 1.6;
    if (want.lengthSq()) want.normalize().multiplyScalar(4.2);
    cam.vel.lerp(want, 1 - Math.exp(-dt * (want.lengthSq() ? 6 : 8)));
    if (!fly && cam.vel.lengthSq() > 1e-5) { cam.pos.addScaledVector(cam.vel, dt); cam.pos.y = lerp(cam.pos.y, EYE, 1 - Math.exp(-dt * 4)); collide(cam.pos); }
    if (fly) { fly.t += dt / fly.dur; const k = ease(Math.min(1, fly.t)); cam.pos.lerpVectors(fly.from, fly.to, k); cam.yaw = lerp(fly.yaw0, fly.yaw1, k); cam.pitch = lerp(fly.p0, fly.p1, k); if (fly.t >= 1) fly = null; }
    camera.position.copy(cam.pos); camera.rotation.set(cam.pitch, cam.yaw, 0, "YXZ");
    // 展台状态
    stations.forEach((s, i) => {
      const on = i === hovered ? 1 : 0, sel = i === selected || i === activeNav ? 1 : 0;
      s.hover = lerp(s.hover, on, 1 - Math.exp(-dt * 8)); s.sel = lerp(s.sel, sel, 1 - Math.exp(-dt * 6));
      const act = Math.max(s.hover, s.sel);
      s.float = (reduced ? 0.12 : 0.28) * act + (reduced ? 0 : Math.sin(elapsed * 1.3 + i) * 0.025);
      s.holder.position.y = 1.0 + s.float;
      s.spin += dt * (reduced ? 0.1 : 0.35 + act * 1.1); s.holder.rotation.y = s.spin;
      s.sc.animate(reduced ? elapsed * 0.3 : elapsed);
      s.spot.color.setHex(s.baseSpot ?? 0xffd9a0); s.spot.intensity = (s.spotBase ?? 40) * (1 + act * 1.6); s.spot.angle = 0.32 + act * 0.06;
      s.cone.material.opacity = (s.coneBase ?? 0.05) * (1 + act * 1.8);
      const breathe = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 2 + i);
      s.ring.material.opacity = 0.18 + breathe * 0.12 + act * 0.6; s.ringLevel = s.ring.material.opacity;
      if (act > 0.5 && s.pulseT <= 0 && !reduced) s.pulseT = 1;
      if (s.pulseT > 0) { s.pulseT -= dt / 1.2; const p = 1 - Math.max(0, s.pulseT); s.pulse.scale.setScalar(1 + p * 0.9); s.pulse.material.opacity = 0.7 * (1 - p); } else s.pulse.material.opacity = 0;
    });
    for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.t += dt / (reduced ? 0.5 : 1.1); r.m.scale.setScalar(1 + r.t * 7); r.m.material.opacity = 0.9 * (1 - r.t); if (r.t >= 1) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); ripples.splice(i, 1); } }
  }
  function loop() { const dt = Math.min(clock.getDelta(), 0.25); step(dt); renderer.render(scene, camera); frames++; requestAnimationFrame(loop); }
  function finishLoad() {
    try { const saved = localStorage.getItem("gallery-theme"); if (saved === "night") { setMode("night", true); modeT = 1; applyTheme(1); } } catch {}
    ready = true; $("loader").classList.add("done"); setTimeout(() => ($("loader").hidden = true), 600);
    toast("欢迎来到 3D 空间作品美术馆");
  }
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); toast("3D 渲染暂时中断，正在恢复"); });
  loop();

  // ---------- 只读调试钩子 ----------
  const v = new THREE.Vector3();
  const api = {
    state() {
      const r = canvas.getBoundingClientRect();
      return JSON.parse(JSON.stringify({
        webgl: true, ready, frames, mode, modeT: +modeT.toFixed(3), reducedMotion: reduced, muted: isMuted(),
        camera: { x: +cam.pos.x.toFixed(3), y: +cam.pos.y.toFixed(3), z: +cam.pos.z.toFixed(3), yaw: +cam.yaw.toFixed(3), pitch: +cam.pitch.toFixed(3) },
        flying: !!fly, glbLoaded: glb.loaded, glbTotal: glb.total, glbFailed: glb.failed,
        hovered: hovered >= 0 ? EXHIBITS[hovered].id : null, selected: selected >= 0 ? EXHIBITS[selected].id : null, activeNav: activeNav >= 0 ? EXHIBITS[activeNav].id : "home",
        ripplesActive: ripples.length, ripplesTotal: rippleCount,
        background: "#" + scene.background.getHexString(), hemiIntensity: +hemi.intensity.toFixed(3),
        exhibits: stations.map((s) => { v.set(s.e.pos[0], 1.6 + s.float, s.e.pos[1]).project(camera); const vis = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
          return { id: s.e.id, url: s.e.url, screen: { x: Math.round(r.left + (v.x + 1) / 2 * r.width), y: Math.round(r.top + (1 - v.y) / 2 * r.height), visible: vis },
            float: +s.float.toFixed(3), spotIntensity: +s.spot.intensity.toFixed(2), spotColor: "#" + s.spot.color.getHexString(), ring: +s.ringLevel?.toFixed(3) || 0, pulse: +s.pulse.material.opacity.toFixed(3) }; }),
      }));
    },
  };
  Object.defineProperty(window, "__GALLERY_DEBUG__", { value: Object.freeze(api), writable: false, configurable: false });
}
