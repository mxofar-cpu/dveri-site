// 3D-галерея дверей на первом экране (Three.js)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DV = window.DV;
const host = document.getElementById('d3');
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- экспонаты ---------- */
const EXH = [
  { style: 'classic', wood: 'oak', finish: 'oil', panels: '4', glass: 'none', handle: 'lever', metal: 'brass', hinge: 'L',
    ru: ['Классика из дуба', 'Дуб под маслом, четыре филёнки, латунь'], hy: ['Դասական կաղնի', 'Կաղնի յուղով, չորս ֆիլենկա, արույր'] },
  { style: 'shaker', wood: 'beech', finish: 'paint', paint: 'white', panels: '3', glass: 'none', handle: 'knob', metal: 'black', hinge: 'L',
    ru: ['Белый шейкер', 'Бук, белая эмаль, три филёнки'], hy: ['Սպիտակ շեյքեր', 'Հաճարենի, սպիտակ էմալ, երեք ֆիլենկա'] },
  { style: 'modern', wood: 'walnut', finish: 'oil', panels: '4', glass: 'frost', handle: 'pull', metal: 'black', hinge: 'L',
    ru: ['Орех модерн', 'Гладкое полотно, фрезеровка, матовое стекло'], hy: ['Ընկուզենի մոդեռն', 'Հարթ փեղկ, ֆրեզերում, փայլատ ապակի'] },
  { style: 'arch', wood: 'cherry', finish: 'oil', panels: '2', glass: 'grid', handle: 'lever', metal: 'bronze', hinge: 'L',
    ru: ['Арка из вишни', 'Вишня, стекло с раскладкой, бронза'], hy: ['Բալենու կամար', 'Բալենի, վանդակավոր ապակի, բրոնզ'] },
  { style: 'classic', wood: 'ash', finish: 'paint', paint: 'graphite', panels: '6', glass: 'none', handle: 'lever', metal: 'chrome', hinge: 'L',
    ru: ['Графитовая классика', 'Ясень, эмаль графит, шесть филёнок'], hy: ['Գրաֆիտե դասական', 'Հացենի, գրաֆիտ էմալ, վեց ֆիլենկա'] },
  { style: 'rustic', wood: 'pine', finish: 'dark', panels: '6', glass: 'none', handle: 'pull', metal: 'black', hinge: 'L',
    ru: ['Сельский рустик', 'Сосновые доски, тёмная тонировка, кованые петли'], hy: ['Գյուղական ռուստիկ', 'Սոճու տախտակներ, մուգ երանգ, դարբնոցային ծխնիներ'] },
];

/* ---------- процедурная текстура дерева ---------- */
const GRAIN = {
  oak: { lines: 420, wave: 18, cath: 1, noise: 14 }, ash: { lines: 380, wave: 22, cath: 1, noise: 12 },
  walnut: { lines: 360, wave: 14, cath: 1, noise: 10 }, pine: { lines: 220, wave: 26, knots: 1, cath: 1, noise: 10 },
  beech: { lines: 520, wave: 6, noise: 16 }, cherry: { lines: 420, wave: 10, noise: 10 }, larch: { lines: 260, wave: 24, knots: 1, cath: 1, noise: 10 },
};
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const texCache = new Map();
function woodTexture(hex, wood, painted, seed) {
  const key = hex + wood + painted + seed;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const g = c.getContext('2d'), r = rng(seed), gr = GRAIN[wood] || GRAIN.oak, k = painted ? 0.18 : 1;
  g.fillStyle = hex; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,235,200'},${(r() * .07) * k})`; g.fillRect(r() * 512, 0, 8 + r() * 70, 1024); }
  for (let i = 0; i < gr.lines; i++) {
    const x = r() * 540 - 14, a = (r() * .26 + .05) * k, dark = r() < .72;
    g.strokeStyle = dark ? `rgba(45,22,6,${a})` : `rgba(255,238,205,${a * .7})`;
    g.lineWidth = r() * 1.9 + .3; g.beginPath();
    const f = r() * .008 + .002, ph = r() * 6.3, amp = r() * gr.wave;
    for (let y = 0; y <= 1024; y += 12) { const xx = x + Math.sin(y * f + ph) * amp + Math.sin(y * f * 3.3 + ph * 2) * amp * .25; y ? g.lineTo(xx, y) : g.moveTo(xx, y); }
    g.stroke();
  }
  if (gr.cath && !painted) for (let n = 0; n < 3; n++) {
    const cx = 60 + r() * 392, cy = 150 + r() * 760;
    for (let i = 1; i < 16; i++) { g.strokeStyle = `rgba(55,26,8,${.05 + r() * .07})`; g.lineWidth = 1 + r(); g.beginPath(); g.ellipse(cx + Math.sin(i) * 3, cy, i * 5.5, i * 34, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke(); }
  }
  if (gr.knots && !painted) for (let n = 0; n < 3; n++) {
    const cx = r() * 512, cy = r() * 1024, rr = 8 + r() * 9;
    const rg = g.createRadialGradient(cx, cy, 1, cx, cy, rr); rg.addColorStop(0, 'rgba(40,18,4,.85)'); rg.addColorStop(1, 'rgba(60,28,8,0)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(cx, cy, rr, rr * 1.5, 0, 0, 7); g.fill();
    for (let i = 1; i < 6; i++) { g.strokeStyle = 'rgba(60,28,8,.18)'; g.beginPath(); g.ellipse(cx, cy, rr + i * 5, (rr + i * 5) * 2.6, 0, 0, 7); g.stroke(); }
  }
  const im = g.getImageData(0, 0, 512, 1024), d = im.data, nz = gr.noise * (painted ? .4 : 1);
  for (let i = 0; i < d.length; i += 4) { const v = (r() - .5) * nz; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  texCache.set(key, t); return t;
}

/* ---------- материалы ---------- */
function materials(cfg) {
  const painted = cfg.finish === 'paint';
  const hex = painted ? DV.PAINT[cfg.paint] : DV.shade(DV.WOOD[cfg.wood], DV.FIN[cfg.finish]);
  const seed = Object.keys(DV.WOOD).indexOf(cfg.wood) * 13 + 5;
  const tv = woodTexture(hex, cfg.wood, painted, seed);
  const th = tv.clone(); th.center.set(.5, .5); th.rotation = Math.PI / 2; th.needsUpdate = true;
  const base = { roughness: painted ? .42 : .58, clearcoat: painted ? .5 : .15, clearcoatRoughness: .45, sheen: painted ? 0 : .2 };
  const M = (map) => new THREE.MeshPhysicalMaterial({ map, ...base });
  const metal = DV.METAL[cfg.metal];
  return {
    v: M(tv), h: M(th),
    dark: new THREE.MeshStandardMaterial({ color: 0x120a05, roughness: .9 }),
    metal: new THREE.MeshStandardMaterial({ color: new THREE.Color(metal[2]), metalness: 1, roughness: cfg.metal === 'black' ? .45 : .22 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x1b1b1b, metalness: .7, roughness: .55 }),
    glass: new THREE.MeshPhysicalMaterial({ color: cfg.glass === 'frost' ? 0xf2f6f7 : 0xdfeef0, transmission: 1, thickness: .01, roughness: cfg.glass === 'frost' ? .45 : .04, ior: 1.5, transparent: true }),
  };
}

/* ---------- геометрия двери ---------- */
const T = .044;
function box(w, h, d, m, x, y, z, parent) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
function raisedPanel(w, h, m, x, y, parent, arch) {
  const b = Math.min(.04, w * .16, h * .16), s = new THREE.Shape(), iw = w - 2 * b, ih = h - 2 * b;
  if (arch) { const rr = iw / 2; s.moveTo(0, 0); s.lineTo(iw, 0); s.lineTo(iw, ih - rr); s.absarc(iw / 2, ih - rr, rr, 0, Math.PI, false); s.lineTo(0, 0); }
  else { s.moveTo(0, 0); s.lineTo(iw, 0); s.lineTo(iw, ih); s.lineTo(0, ih); s.lineTo(0, 0); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelThickness: .011, bevelSize: b, bevelSegments: 1, curveSegments: 24 });
  geo.translate(-iw / 2, -ih / 2, 0);
  // UV под размер панели
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / 1.2, (pos.getY(i) + h / 2) / 2.2);
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, -.002); o.castShadow = o.receiveShadow = true; parent.add(o);
  box(w, h, .016, m, x, y, -.006, parent);
}
function flatPanel(w, h, m, x, y, parent) { box(w, h, .014, m, x, y, -.008, parent); }
function glassPanel(w, h, M, cfg, x, y, parent, mx, my, arch) {
  let g;
  if (arch) { const s = new THREE.Shape(), rr = w / 2; s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2 - rr); s.absarc(0, h / 2 - rr, rr, 0, Math.PI, false); s.lineTo(-w / 2, -h / 2); g = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .008, bevelEnabled: false, curveSegments: 24 }), M.glass); g.position.set(x, y, -.004); parent.add(g); }
  else g = box(w, h, .008, M.glass, x, y, 0, parent);
  g.castShadow = false;
  if (cfg.glass === 'grid') {
    for (let i = 1; i < mx; i++) box(.018, h - (arch ? w * .35 : 0), .026, M.v, x - w / 2 + w * i / mx, y - (arch ? w * .17 : 0), 0, parent);
    for (let j = 1; j < my; j++) box(w, .018, .026, M.h, x, y - h / 2 + h * j / my, 0, parent);
  }
  // штапик
  if (!arch) { box(w, .014, .03, M.h, x, y + h / 2, 0, parent); box(w, .014, .03, M.h, x, y - h / 2, 0, parent); box(.014, h, .03, M.v, x - w / 2, y, 0, parent); box(.014, h, .03, M.v, x + w / 2, y, 0, parent); }
}
function hardware(cfg, M, W, H, leaf) {
  const side = cfg.hinge === 'L' ? 1 : -1, hx = cfg.hinge === 'L' ? W - .065 : .065, hy = 1.0;
  const g = new THREE.Group();
  const cyl = (r1, r2, len, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 32), m); o.castShadow = true; return o; };
  if (cfg.handle === 'lever') {
    const ros = cyl(.027, .027, .01, M.metal); ros.rotation.x = Math.PI / 2; ros.position.set(hx, hy, .005); g.add(ros);
    const neck = cyl(.011, .011, .05, M.metal); neck.rotation.x = Math.PI / 2; neck.position.set(hx, hy, .03); g.add(neck);
    const lev = new THREE.Mesh(new THREE.CapsuleGeometry(.009, .11, 6, 16), M.metal); lev.rotation.z = Math.PI / 2; lev.position.set(hx - side * .06, hy, .055); lev.castShadow = true; g.add(lev);
    const esc = cyl(.018, .018, .008, M.metal); esc.rotation.x = Math.PI / 2; esc.position.set(hx, hy - .09, .004); g.add(esc);
    box(.006, .016, .004, M.dark, hx, hy - .092, .009, g);
  } else if (cfg.handle === 'knob') {
    const ros = cyl(.03, .03, .01, M.metal); ros.rotation.x = Math.PI / 2; ros.position.set(hx, hy, .005); g.add(ros);
    const neck = cyl(.012, .016, .04, M.metal); neck.rotation.x = Math.PI / 2; neck.position.set(hx, hy, .028); g.add(neck);
    const k = new THREE.Mesh(new THREE.SphereGeometry(.031, 32, 24), M.metal); k.scale.z = .8; k.position.set(hx, hy, .064); k.castShadow = true; g.add(k);
  } else {
    const bar = cyl(.011, .011, .62, M.metal); bar.position.set(hx, hy + .1, .06); g.add(bar);
    for (const dy of [-.18, .38]) { const s = cyl(.008, .008, .06, M.metal); s.rotation.x = Math.PI / 2; s.position.set(hx, hy + dy, .03); g.add(s); }
  }
  g.position.z = T / 2; leaf.add(g);
  const back = g.clone(); back.scale.z = -1; back.position.z = -T / 2; leaf.add(back);
  if (cfg.style !== 'rustic') for (const y of [.25, H - .3]) { const hg = cyl(.009, .009, .11, M.metal); hg.position.set(cfg.hinge === 'L' ? -.002 : W + .002, y, T / 2); leaf.add(hg); }
}
export function buildDoor(cfg) {
  const W = (cfg.w || 800) / 1000, H = (cfg.h || 2000) / 1000, M = materials(cfg);
  const root = new THREE.Group(), pivot = new THREE.Group(), leaf = new THREE.Group();
  pivot.position.x = cfg.hinge === 'L' ? -W / 2 : W / 2; root.add(pivot);
  leaf.position.x = cfg.hinge === 'L' ? 0 : -W; pivot.add(leaf);
  const s = W * .15, rt = W * .15, rb = W * .26, gap = W * .13, n = +cfg.panels;
  const frame = ['classic', 'shaker', 'glazed', 'arch'].includes(cfg.style);
  if (frame) {
    box(s, H, T, M.v, s / 2, H / 2, 0, leaf); box(s, H, T, M.v, W - s / 2, H / 2, 0, leaf);
    box(W - 2 * s, rt, T, M.h, W / 2, H - rt / 2, 0, leaf); box(W - 2 * s, rb, T, M.h, W / 2, rb / 2, 0, leaf);
    const aw = W - 2 * s, ah = H - rt - rb, ax = s, ay = rb;
    if (cfg.style === 'classic' || cfg.style === 'shaker') {
      const cols = (n === 4 || n === 6) ? 2 : 1, rows = n / cols, wts = rows === 2 ? [1, 1.25] : Array(rows).fill(1), tw = wts.reduce((a, b) => a + b, 0);
      const avh = ah - gap * (rows - 1), cw = (aw - gap * (cols - 1)) / cols;
      let yy = ay;
      wts.forEach((wt, ri) => {
        const rh = avh * wt / tw;
        if (cols === 2) box(gap, rh, T, M.v, ax + cw + gap / 2, yy + rh / 2, 0, leaf);
        for (let c = 0; c < cols; c++) {
          const cx = ax + c * (cw + gap) + cw / 2, cy = yy + rh / 2;
          if (ri === rows - 1 && cfg.glass !== 'none') glassPanel(cw, rh, M, cfg, cx, cy, leaf, cols === 1 ? 3 : 2, rows === 1 ? 5 : 3);
          else (cfg.style === 'classic' ? raisedPanel : flatPanel)(cw, rh, M.v, cx, cy, leaf);
        }
        yy += rh;
        if (ri < rows - 1) { box(aw, gap, T, M.h, W / 2, yy + gap / 2, 0, leaf); yy += gap; }
      });
    } else {
      const th = ah * .6, bh = ah - th - gap;
      box(aw, gap, T, M.h, W / 2, ay + bh + gap / 2, 0, leaf);
      raisedPanel(aw, bh, M.v, W / 2, ay + bh / 2, leaf);
      const ty = ay + bh + gap + th / 2;
      if (cfg.style === 'arch') {
        // заполнение углов над аркой
        const rr = aw / 2, sh = new THREE.Shape(); sh.moveTo(-aw / 2, th / 2); sh.lineTo(-aw / 2, th / 2 - rr); sh.absarc(0, th / 2 - rr, rr, Math.PI, 0, true); sh.lineTo(aw / 2, th / 2); sh.lineTo(-aw / 2, th / 2);
        const cg = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false, curveSegments: 24 }); cg.translate(0, 0, -T / 2);
        const cm2 = M.h.clone(); cm2.side = THREE.DoubleSide; const corner = new THREE.Mesh(cg, cm2); corner.position.set(W / 2, ty, 0); corner.castShadow = true; leaf.add(corner);
        if (cfg.glass !== 'none') glassPanel(aw, th, M, cfg, W / 2, ty, leaf, 3, 4, true); else raisedPanel(aw, th, M.v, W / 2, ty, leaf, true);
      } else glassPanel(aw, th, M, { ...cfg, glass: cfg.glass === 'none' ? 'grid' : cfg.glass }, W / 2, ty, leaf, 2, 4);
    }
  } else if (cfg.style === 'modern') {
    box(W, H, T, M.v, W / 2, H / 2, 0, leaf);
    const k = n + 1; for (let i = 1; i < k; i++) box(W - .002, .005, .003, M.dark, W / 2, H * i / k, T / 2, leaf);
    if (cfg.glass !== 'none') { const gx = cfg.hinge === 'L' ? W * .22 : W * .78; glassPanel(W * .11, H * .84, M, cfg, gx, H / 2, leaf, 1, 1); }
  } else {
    const b = Math.max(4, n + 1), bw = W / b;
    for (let i = 0; i < b; i++) { const p = box(bw - .005, H, T, M.v, bw * i + bw / 2, H / 2, 0, leaf); p.rotation.z = (i % 2 ? 1 : -1) * .0015; }
    box(W - .01, .14, .025, M.h, W / 2, .32, -T / 2 - .012, leaf); box(W - .01, .14, .025, M.h, W / 2, H - .32, -T / 2 - .012, leaf);
    for (const y of [.32, H - .32]) {
      const hx = cfg.hinge === 'L' ? .29 : W - .29; box(.58, .045, .006, M.iron, hx, y, T / 2 + .003, leaf);
      for (let k = 0; k < 4; k++) { const bolt = new THREE.Mesh(new THREE.SphereGeometry(.009, 12, 8), M.iron); bolt.position.set((cfg.hinge === 'L' ? .06 : W - .06) + (cfg.hinge === 'L' ? 1 : -1) * k * .15, y, T / 2 + .007); leaf.add(bolt); }
    }
    if (cfg.glass !== 'none') glassPanel(W * .4, H * .14, M, cfg, W / 2, H * .82, leaf, 2, 1);
  }
  root.userData.pivot = pivot; root.userData.W = W; root.userData.H = H;
  hardware(cfg, M, W, H, leaf);
  // наличник и коробка
  const cw = .075, cd = .022, cm = M.h.clone(), cmv = M.v.clone();
  box(cw, H + cw, cd, cmv, -W / 2 - cw / 2 - .004, (H + cw) / 2, T / 2 + .03, root);
  box(cw, H + cw, cd, cmv, W / 2 + cw / 2 + .004, (H + cw) / 2, T / 2 + .03, root);
  box(W + 2 * cw + .008, cw, cd, cm, 0, H + cw / 2 + .004, T / 2 + .03, root);
  box(.012, H, .14, cmv, -W / 2 - .01, H / 2, -.02, root); box(.012, H, .14, cmv, W / 2 + .01, H / 2, -.02, root); box(W + .03, .012, .14, cm, 0, H + .008, -.02, root);
  return root;
}

/* ---------- сцена ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); }
catch (e) { host.classList.add('fail'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
host.appendChild(renderer.domElement);
const scene = new THREE.Scene(); const WALL = new THREE.Color('#39444a'); scene.background = WALL.clone().multiplyScalar(.72);
scene.fog = new THREE.Fog(scene.background, 7, 16);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
const cam = new THREE.PerspectiveCamera(34, 1, .1, 50);

const SP = 1.75; // расстояние между дверями
const wallMat = new THREE.MeshStandardMaterial({ color: WALL, roughness: .92 });
const floorMat = new THREE.MeshStandardMaterial({ color: 0x2a2520, roughness: .35, metalness: .1 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
scene.add(new THREE.HemisphereLight(0xdfe6ea, 0x2a2520, .35));
const key = new THREE.DirectionalLight(0xfff1dc, 1.1); key.position.set(-2.5, 4.5, 4); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -1, near: 1, far: 14 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
scene.add(key, key.target);

const doors = [];
function buildWall() {
  // стена с проёмами
  const total = EXH.length * SP + 20, x0 = -10, shape = new THREE.Shape();
  shape.moveTo(x0, 0); shape.lineTo(x0 + total, 0); shape.lineTo(x0 + total, 5); shape.lineTo(x0, 5); shape.lineTo(x0, 0);
  EXH.forEach((e, i) => { const W = .8 + .012, H = 2.0 + .004, cx = i * SP; const h = new THREE.Path(); h.moveTo(cx - W / 2 - .01, 0); h.lineTo(cx - W / 2 - .01, H + .008); h.lineTo(cx + W / 2 + .01, H + .008); h.lineTo(cx + W / 2 + .01, 0); h.lineTo(cx - W / 2 - .01, 0); shape.holes.push(h); });
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(shape), wallMat); wall.position.z = -.09; wall.receiveShadow = true; scene.add(wall);
  // плинтус
  const sk = new THREE.Mesh(new THREE.BoxGeometry(total, .08, .015), new THREE.MeshStandardMaterial({ color: 0x2f383d, roughness: .7 })); sk.position.set(x0 + total / 2, .04, -.08); scene.add(sk);
}
function addDoor(cfg, i) {
  const d = buildDoor({ ...DV.DEF, ...cfg, w: 800, h: 2000 }); d.position.set(i * SP, 0, 0); scene.add(d);
  // тёплая комната за дверью
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.3), new THREE.MeshBasicMaterial({ color: 0xffd39a })); glow.position.set(i * SP, 1.1, -1.18); scene.add(glow);
  const room = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, 1.1), new THREE.MeshStandardMaterial({ color: 0xa9855c, roughness: 1, side: THREE.BackSide })); room.position.set(i * SP, 1.15, -.66); scene.add(room);
  doors[i] = { group: d, pivot: d.userData.pivot, open: 0, target: 0, hinge: cfg.hinge || 'L' };
}
buildWall(); EXH.forEach(addDoor);
const bulb = new THREE.PointLight(0xffc88a, 0, 5, 1.4); bulb.position.set(0, 1.3, -.8); scene.add(bulb);
const spot = new THREE.SpotLight(0xfff0d8, 26, 9, .38, .7, 1.1); spot.position.set(0, 3.9, 1.6); scene.add(spot, spot.target);

/* ---------- управление ---------- */
let cur = 0, camX = 0, camXT = 0, mx = 0, my = 0, smx = 0, smy = 0, forced = false;
const cap = document.getElementById('d3cap'), nameEl = document.getElementById('d3name'), descEl = document.getElementById('d3desc'), cnt = document.getElementById('d3count');
function caption() { const L = DV.lang, e = EXH[cur]; nameEl.textContent = (e[L] || e.ru)[0]; descEl.textContent = (e[L] || e.ru)[1]; cnt.textContent = `${cur + 1} / ${EXH.length}`; }
function go(i) {
  cur = (i + EXH.length) % EXH.length; camXT = cur * SP; forced = false; obText();
  doors.forEach((d, k) => d.target = 0);
  cap.classList.remove('in'); void cap.offsetWidth; caption(); cap.classList.add('in');
  clearTimeout(go.t); go.t = setTimeout(() => { doors[cur].target = RM ? .35 : .55; }, RM ? 0 : 700);
}
document.getElementById('d3prev').onclick = () => go(cur - 1);
document.getElementById('d3next').onclick = () => go(cur + 1);
const ob = document.getElementById('d3open');
const obText = () => { ob.textContent = DV.L()[forced ? 'close3d' : 'open3d']; };
ob.onclick = () => { forced = !forced; doors[cur].target = forced ? 1.45 : .55; obText(); };
document.getElementById('d3try').onclick = () => DV.apply(EXH[cur]);
host.tabIndex = 0;
host.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
let sx = null;
host.addEventListener('pointerdown', e => { sx = e.clientX; });
host.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1)); else { const r = host.getBoundingClientRect(); if (Math.abs(e.clientX - r.left - r.width / 2) < r.width * .2) document.getElementById('d3open').click(); } });
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
DV.onLang.push(caption, obText);

function resize() {
  const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false);
  cam.aspect = w / h; cam.fov = w / h < .8 ? 46 : 34; cam.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host); resize();

let visible = true, last = performance.now(), t0 = last;
new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);
function frame(now) {
  requestAnimationFrame(frame);
  if (!visible || document.hidden) { last = now; return; }
  const dt = Math.min((now - last) / 1000, .05); last = now;
  const intro = Math.min((now - t0) / 2400, 1), ease = 1 - Math.pow(1 - intro, 3);
  camX += (camXT - camX) * Math.min(1, dt * 3.2);
  smx += (mx - smx) * dt * 2; smy += (my - smy) * dt * 2;
  const narrow = cam.aspect < .8, dist = (narrow ? 5.3 : 5.2) + (RM ? 0 : (1 - ease) * 1.6);
  cam.position.set(camX + smx * .5 + (narrow ? 0 : -.75), 1.3 - smy * .25, dist);
  cam.lookAt(camX + (narrow ? 0 : -.75) + smx * .15, narrow ? .82 : 1.0, 0);
  doors.forEach((d, k) => {
    d.open += (d.target - d.open) * Math.min(1, dt * 2.2);
    d.pivot.rotation.y = d.open * (d.hinge === 'L' ? 1 : -1) * .9;
  });
  const dc = doors[cur]; bulb.position.x = camX; bulb.intensity = Math.min(1, dc.open) * 4;
  spot.position.x = camX; spot.target.position.set(camX, .9, 0);
  key.position.x = camX - 2.5; key.target.position.set(camX, 1, 0);
  renderer.render(scene, cam);
}
host.classList.add('ready'); caption(); requestAnimationFrame(frame);
setTimeout(() => go(0), RM ? 0 : 900);
