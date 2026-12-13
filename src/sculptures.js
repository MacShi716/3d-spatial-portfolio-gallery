import * as THREE from "three";
// 每个展台顶部的程序化 3D 展品主体（总高约 1.3m，底部在 y=0）
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.6, ...o });
const glow = (color, i = 1.6) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: i, roughness: 0.4 });
const glass = (color = 0xcfe8ff) => new THREE.MeshStandardMaterial({ color, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35, depthWrite: false });
function gearGeo(teeth, r, depth, tooth = 0.18) {
  const s = new THREE.Shape(); const n = teeth * 2;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = i % 2 ? r : r * (1 + tooth); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  const h = new THREE.Path(); h.absarc(0, 0, r * 0.25, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -depth / 2); return g;
}
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; }

const builders = {
  "chrono-3d-atelier"(g, anim) {
    const steel = M(0xd8d8de, { metalness: 0.95, roughness: 0.18 }), gold = M(0xd9a35a, { metalness: 0.95, roughness: 0.25 });
    const watch = new THREE.Group(); watch.position.y = 0.72; g.add(watch);
    const caseM = mesh(new THREE.TorusGeometry(0.42, 0.07, 24, 64), steel); watch.add(caseM);
    const dial = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 64), M(0x10141f, { metalness: 0.3, roughness: 0.5 })); dial.rotation.x = Math.PI / 2; dial.position.z = -0.03; watch.add(dial);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const idx = mesh(new THREE.BoxGeometry(0.025, i % 3 ? 0.06 : 0.1, 0.02), gold, Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0.0); idx.rotation.z = -a; watch.add(idx); }
    const cage = new THREE.Group(); cage.position.set(0, -0.17, 0.02); watch.add(cage);
    const g1 = mesh(gearGeo(14, 0.09, 0.02), gold); cage.add(g1);
    const bal = mesh(new THREE.TorusGeometry(0.07, 0.008, 8, 32), steel); bal.position.z = 0.02; cage.add(bal);
    const g2 = mesh(gearGeo(10, 0.07, 0.02), steel, 0.17, 0.2, 0.01), g3 = mesh(gearGeo(18, 0.1, 0.02), gold, -0.16, 0.16, 0.01); watch.add(g2, g3);
    const hh = mesh(new THREE.BoxGeometry(0.03, 0.2, 0.012), gold); hh.geometry.translate(0, 0.09, 0); hh.position.z = 0.04; watch.add(hh);
    const mh = mesh(new THREE.BoxGeometry(0.02, 0.3, 0.012), steel); mh.geometry.translate(0, 0.14, 0); mh.position.z = 0.05; watch.add(mh);
    const crystal = mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.02, 64), glass()); crystal.rotation.x = Math.PI / 2; crystal.position.z = 0.07; watch.add(crystal);
    const crown = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 16), steel, 0.52, 0, 0); crown.rotation.z = Math.PI / 2; watch.add(crown);
    const strapWrap = new THREE.Group(); strapWrap.rotation.y = -Math.PI / 2; strapWrap.position.z = -0.06; watch.add(strapWrap);
    const strap = mesh(new THREE.TorusGeometry(0.5, 0.045, 12, 48, Math.PI), M(0x6b4a2e, { metalness: 0.1, roughness: 0.7 })); strap.rotation.z = Math.PI / 2; strap.scale.z = 2.4; strapWrap.add(strap);
    const stand = mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.3, 24), steel, 0, 0.15, 0); g.add(stand);
    anim.push((t) => { cage.rotation.z = t * 1.2; bal.rotation.y = Math.sin(t * 8) * 0.6; g2.rotation.z = -t * 0.8; g3.rotation.z = t * 0.5; mh.rotation.z = -t * 0.3; hh.rotation.z = -t * 0.025; });
  },
  "aether-acoustics-3d"(g, anim) {
    const shell = M(0x9aa7b8, { metalness: 0.85, roughness: 0.3 }), dark = M(0x1c1f26, { metalness: 0.2, roughness: 0.8 }), cyan = glow(0x5be3ff, 1.4);
    const band = mesh(new THREE.TorusGeometry(0.42, 0.035, 16, 64, Math.PI), shell); band.position.y = 0.75; g.add(band);
    const pad = mesh(new THREE.TorusGeometry(0.38, 0.04, 12, 48, Math.PI), dark); pad.position.y = 0.75; pad.scale.set(0.98, 0.98, 1.6); g.add(pad);
    const cups = [];
    for (const s of [-1, 1]) {
      const cup = new THREE.Group(); cup.position.set(s * 0.44, 0.62, 0); g.add(cup); cups.push(cup);
      const body = mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.14, 48), shell); body.rotation.z = Math.PI / 2; cup.add(body);
      const cushion = mesh(new THREE.TorusGeometry(0.16, 0.05, 16, 48), dark, -s * 0.08, 0, 0); cushion.rotation.y = Math.PI / 2; cup.add(cushion);
      const grille = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 6, 1, true), M(0xcccccc, { wireframe: true, metalness: 1 }), s * 0.075, 0, 0); grille.rotation.z = Math.PI / 2; cup.add(grille);
      const ringL = mesh(new THREE.TorusGeometry(0.2, 0.008, 8, 64), cyan, s * 0.072, 0, 0); ringL.rotation.y = Math.PI / 2; cup.add(ringL);
      const yoke = mesh(new THREE.BoxGeometry(0.03, 0.18, 0.03), shell, 0, 0.17, 0); cup.add(yoke);
    }
    const waves = [];
    for (let i = 0; i < 3; i++) { const w = mesh(new THREE.TorusGeometry(0.3, 0.006, 8, 96), new THREE.MeshBasicMaterial({ color: 0x5be3ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); w.rotation.x = Math.PI / 2; w.position.y = 0.6; g.add(w); waves.push(w); }
    anim.push((t) => { waves.forEach((w, i) => { const p = (t * 0.35 + i / 3) % 1; w.scale.setScalar(1 + p * 1.6); w.material.opacity = 0.55 * (1 - p); w.position.y = 0.35 + p * 0.5; }); cups.forEach((c, i) => (c.position.y = 0.62 + Math.sin(t * 2 + i) * 0.015)); });
  },
  "3d-arch-lighting-studio"(g, anim) {
    const conc = M(0xe8e2d6, { metalness: 0.05, roughness: 0.85 }), wood = M(0x8a5a33, { metalness: 0.05, roughness: 0.6 });
    g.add(mesh(new THREE.BoxGeometry(0.9, 0.06, 0.7), conc, 0, 0.03, 0));
    for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), conc, x, 0.5, z));
    g.add(mesh(new THREE.BoxGeometry(0.95, 0.05, 0.75), conc, 0, 0.5, 0));
    const roof = mesh(new THREE.BoxGeometry(1.05, 0.06, 0.85), conc, 0, 0.97, 0); g.add(roof);
    g.add(mesh(new THREE.BoxGeometry(0.4, 0.04, 0.2), wood, -0.1, 0.25, 0), mesh(new THREE.BoxGeometry(0.1, 0.35, 0.5), wood, -0.35, 0.72, 0));
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(0.06, 0.04, 0.22), conc, 0.28, 0.08 + i * 0.07, -0.2 + i * 0.07));
    g.add(mesh(new THREE.BoxGeometry(0.02, 0.4, 0.6), glass(0xbfe6ff), 0.46, 0.73, 0));
    const lamp = mesh(new THREE.SphereGeometry(0.05, 16, 12), glow(0xffc870, 3), 0.1, 0.38, 0.1); g.add(lamp);
    const sun = mesh(new THREE.SphereGeometry(0.07, 16, 12), glow(0xffb347, 2.5)); g.add(sun);
    const pl = new THREE.PointLight(0xffc870, 1.2, 1.5, 2); pl.position.copy(lamp.position); g.add(pl);
    anim.push((t) => { const a = t * 0.4; sun.position.set(Math.cos(a) * 0.75, 0.9 + Math.sin(a) * 0.25, Math.sin(a) * 0.75); lamp.material.emissiveIntensity = 2.4 + Math.sin(t * 3) * 0.6; });
  },
  "core-system-spec-3d"(g, anim) {
    const sub = M(0x1d2a33, { metalness: 0.5, roughness: 0.4 }), pin = M(0xd9a35a, { metalness: 1, roughness: 0.25 });
    const board = new THREE.Group(); board.position.y = 0.2; g.add(board);
    board.add(mesh(new THREE.BoxGeometry(1.0, 0.05, 1.0), sub));
    const tops = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      if ((i === 1 || i === 2) && (j === 1 || j === 2)) continue;
      const chip = mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), M(0x0e1117, { metalness: 0.3 }), -0.36 + i * 0.24, 0.055, -0.36 + j * 0.24); board.add(chip);
      const top = mesh(new THREE.BoxGeometry(0.1, 0.01, 0.1), glow(0x5fd0c5, 1.2), chip.position.x, 0.09, chip.position.z); board.add(top); tops.push(top);
    }
    const core = mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), glow(0x45f0d8, 1.8)); core.position.y = 0.62; g.add(core);
    const frame = mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), M(0x9fe9df, { wireframe: true })); frame.position.y = 0.62; g.add(frame);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; const p = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), pin, Math.cos(a) * 0.12, 0.36, Math.sin(a) * 0.12); g.add(p); }
    anim.push((t) => { core.rotation.set(t * 0.4, t * 0.6, 0); frame.rotation.set(-t * 0.3, -t * 0.2, 0); tops.forEach((m, i) => (m.material.emissiveIntensity = 0.6 + Math.max(0, Math.sin(t * 2.5 - i * 0.6)) * 1.8)); });
  },
  "seen-camera-prototype"(g, anim) {
    const black = M(0x22242a, { metalness: 0.6, roughness: 0.35 }), ring = M(0xc8ccd4, { metalness: 0.95, roughness: 0.2 });
    const lens = new THREE.Group(); lens.position.y = 0.62; lens.rotation.x = Math.PI / 2; g.add(lens);
    const segs = [[0.3, 0.16], [0.27, 0.12], [0.25, 0.18], [0.22, 0.1], [0.2, 0.14]]; let y = -0.35;
    segs.forEach(([r, h], i) => { const c = mesh(new THREE.CylinderGeometry(r, r, h, 48), i % 2 ? ring : black, 0, y + h / 2, 0); lens.add(c); y += h; });
    for (let i = 0; i < 3; i++) { const e = mesh(new THREE.SphereGeometry(0.24 - i * 0.03, 32, 12, 0, Math.PI * 2, 0, 0.5), glass(0x9fd3ff)); e.position.y = -0.36 - i * 0.002; e.rotation.x = Math.PI; lens.add(e); }
    const blades = new THREE.Group(); blades.position.y = -0.3; lens.add(blades);
    for (let i = 0; i < 7; i++) { const b = mesh(new THREE.BoxGeometry(0.16, 0.005, 0.07), M(0x15161a, { metalness: 0.8 }), 0, 0, 0); b.geometry.translate(0.1, 0, 0); b.rotation.y = (i / 7) * Math.PI * 2; blades.add(b); }
    const ringGlow = mesh(new THREE.TorusGeometry(0.255, 0.006, 8, 64), glow(0xff5a5a, 2)); ringGlow.rotation.x = Math.PI / 2; ringGlow.position.y = -0.18; lens.add(ringGlow);
    const mount = mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.32, 24), black, 0, 0.16, 0); g.add(mount);
    anim.push((t) => { blades.children.forEach((b, i) => (b.rotation.z = 0.25 + Math.sin(t * 1.2) * 0.2)); blades.rotation.y = t * 0.2; lens.children[1].rotation.y = t * 0.3; });
  },
  "mirror-system-demo"(g, anim) {
    const cols = [0xff5a5a, 0x3fb950, 0x4f8cff, 0xffd33d, 0xffffff, 0xff9a3c];
    const mk = (mirror) => { const c = new THREE.Group(); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) c.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), M(cols[(x + y * 2 + z * 3 + 9) % 6], { metalness: 0.2, roughness: 0.35, opacity: mirror ? 0.75 : 1, transparent: mirror }), x * 0.13, y * 0.13, z * 0.13)); return c; };
    const real = mk(false), ghost = mk(true); real.position.set(-0.3, 0.7, 0); ghost.position.set(0.3, 0.7, 0); ghost.scale.x = -1; g.add(real, ghost);
    const frame = new THREE.Group(); frame.position.y = 0.7; g.add(frame);
    const edge = M(0xc9d4e6, { metalness: 1, roughness: 0.1 });
    frame.add(mesh(new THREE.BoxGeometry(0.02, 0.9, 0.02), edge, 0, 0, 0.36), mesh(new THREE.BoxGeometry(0.02, 0.9, 0.02), edge, 0, 0, -0.36), mesh(new THREE.BoxGeometry(0.02, 0.02, 0.74), edge, 0, 0.45, 0), mesh(new THREE.BoxGeometry(0.02, 0.02, 0.74), edge, 0, -0.45, 0));
    frame.add(mesh(new THREE.PlaneGeometry(0.72, 0.88), new THREE.MeshStandardMaterial({ color: 0xbfd8ff, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })).rotateY(Math.PI / 2));
    const fglow = mesh(new THREE.TorusGeometry(0.5, 0.006, 8, 4), glow(0xa8c8ff, 1.8)); fglow.rotation.set(0, Math.PI / 2, Math.PI / 4); fglow.scale.set(0.8, 1, 1); frame.add(fglow);
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.25, 16), edge, 0, 0.125, 0));
    anim.push((t) => { real.rotation.set(t * 0.5, t * 0.7, 0); ghost.rotation.set(t * 0.5, -t * 0.7, 0); real.position.y = ghost.position.y = 0.7 + Math.sin(t * 1.5) * 0.04; });
  },
  "anti-addiction-focus-web"(g, anim) {
    const wood = M(0x8a5a33, { metalness: 0.05, roughness: 0.6 }), sand = M(0xe6c27a, { metalness: 0, roughness: 0.9 }), leaf = M(0x5fae5a, { metalness: 0, roughness: 0.6, flatShading: true });
    const hg = new THREE.Group(); hg.position.set(-0.18, 0, 0); g.add(hg);
    hg.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), wood, 0, 0.02, 0), mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), wood, 0, 0.98, 0));
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; hg.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.94, 8), wood, Math.cos(a) * 0.19, 0.5, Math.sin(a) * 0.19)); }
    const pts = []; for (let i = 0; i <= 20; i++) { const y = i / 20; pts.push(new THREE.Vector2(0.03 + Math.pow(Math.abs(y - 0.5) * 2, 1.4) * 0.14, 0.04 + y * 0.92)); }
    hg.add(mesh(new THREE.LatheGeometry(pts, 40), glass(0xdff3ff)));
    const top = mesh(new THREE.ConeGeometry(0.12, 0.25, 32), sand, 0, 0.66, 0); top.rotation.x = Math.PI; hg.add(top);
    const bot = mesh(new THREE.ConeGeometry(0.14, 0.18, 32), sand, 0, 0.13, 0); hg.add(bot);
    const plant = new THREE.Group(); plant.position.set(0.25, 0, 0.05); g.add(plant);
    plant.add(mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 24), M(0xd8cfc0, { metalness: 0, roughness: 0.8 }), 0, 0.08, 0));
    const leaves = [];
    for (let i = 0; i < 7; i++) { const l = mesh(new THREE.IcosahedronGeometry(0.07 + i * 0.006, 0), leaf); const a = i * 2.4; l.position.set(Math.cos(a) * 0.06, 0.2 + i * 0.07, Math.sin(a) * 0.06); plant.add(l); leaves.push(l); }
    anim.push((t) => { const p = (t * 0.08) % 1; top.scale.setScalar(1 - p * 0.7); bot.scale.setScalar(0.4 + p * 0.6); leaves.forEach((l, i) => { const s = THREE.MathUtils.clamp(p * 7 - i + 1, 0.25, 1); l.scale.setScalar(s); l.rotation.y = t * 0.3 + i; }); });
  },
  "fiverr-web-portfolio-hub"(g, anim) {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 160; const c = cv.getContext("2d");
    const pal = ["#f0a04b", "#4f8cff", "#3fb950", "#ff5a7a", "#9b5cff", "#22c3e6"]; c.fillStyle = "#101318"; c.fillRect(0, 0, 256, 160);
    pal.forEach((p, i) => { c.fillStyle = p; c.fillRect(12 + (i % 3) * 80, 14 + Math.floor(i / 3) * 72, 72, 62); c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(18 + (i % 3) * 80, 20 + Math.floor(i / 3) * 72, 40, 6); });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const prism = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.62, 6, 1), [new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.1 }), M(0xf0a04b, { metalness: 0.9, roughness: 0.25 }), M(0xf0a04b, { metalness: 0.9, roughness: 0.25 })]);
    prism.position.y = 0.66; g.add(prism);
    const cards = new THREE.Group(); cards.position.y = 0.66; g.add(cards);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const card = mesh(new THREE.BoxGeometry(0.12, 0.08, 0.01), glow(new THREE.Color(pal[i % 6]), 1.1), Math.cos(a) * 0.58, Math.sin(i * 1.7) * 0.12, Math.sin(a) * 0.58); card.lookAt(0, card.position.y, 0); cards.add(card); }
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.35, 6), M(0x2a2d33), 0, 0.175, 0));
    anim.push((t) => { prism.rotation.y = -t * 0.25; cards.rotation.y = t * 0.4; });
  },
};
export function buildSculpture(id) {
  const g = new THREE.Group(), anim = []; builders[id](g, anim);
  return { group: g, animate: (t) => anim.forEach((f) => f(t)) };
}
