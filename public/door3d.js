// 3D-галерея дверей на первом экране (Three.js)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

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
  // рельеф волокон и блеск из той же картинки
  const W = 512, Hh = 1024, src = g.getImageData(0, 0, W, Hh).data, hgt = new Float32Array(W * Hh);
  for (let i = 0; i < W * Hh; i++) hgt[i] = (src[i * 4] * .3 + src[i * 4 + 1] * .59 + src[i * 4 + 2] * .11) / 255;
  const nc = document.createElement('canvas'); nc.width = W; nc.height = Hh; const ng = nc.getContext('2d'), nd = ng.createImageData(W, Hh);
  const rc = document.createElement('canvas'); rc.width = W; rc.height = Hh; const rg2 = rc.getContext('2d'), rd = rg2.createImageData(W, Hh);
  const st = painted ? 1.2 : 5, rough0 = painted ? .38 : .5;
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, l = hgt[y * W + (x + W - 1) % W], rr = hgt[y * W + (x + 1) % W], u = hgt[((y + Hh - 1) % Hh) * W + x], dn = hgt[((y + 1) % Hh) * W + x];
    let nx = (l - rr) * st, ny = (dn - u) * st, nz = 1; const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
    nd.data[i * 4] = (nx * .5 + .5) * 255; nd.data[i * 4 + 1] = (ny * .5 + .5) * 255; nd.data[i * 4 + 2] = (nz * .5 + .5) * 255; nd.data[i * 4 + 3] = 255;
    const rv = Math.min(1, Math.max(0, rough0 + (.5 - hgt[i]) * (painted ? .1 : .5))) * 255;
    rd.data[i * 4] = rd.data[i * 4 + 1] = rd.data[i * 4 + 2] = rv; rd.data[i * 4 + 3] = 255;
  }
  ng.putImageData(nd, 0, 0); rg2.putImageData(rd, 0, 0);
  const n = new THREE.CanvasTexture(nc), ro = new THREE.CanvasTexture(rc);
  for (const x of [n, ro]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; }
  const out = { map: t, normalMap: n, roughnessMap: ro };
  texCache.set(key, out); return out;
}

/* ---------- настоящие сканы дерева (Poly Haven, CC0) ---------- */
// rot: волокна на скане идут горизонтально, поворачиваем; c: контраст рисунка после тонировки
const SRC = { oak: { f: 'oak', rot: 0, c: 1.1 }, ash: { f: 'ash', rot: 1, c: 1.35 }, walnut: { f: 'walnut', rot: 1, c: 1.6 }, pine: { f: 'pine', rot: 1, c: 1 },
  larch: { f: 'pine', rot: 1, c: 1 }, beech: { f: 'beech', rot: 1, c: 1.5 }, cherry: { f: 'cherry', rot: 1, c: 1.5 } };
const IMG = {};
const loadImg = u => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = u; });
async function loadWoods() {
  const fs = [...new Set(Object.values(SRC).map(x => x.f)), 'floor'];
  await Promise.all(fs.map(async f => { const [d, n, r] = await Promise.all(['d', 'n', 'r'].map(k => loadImg(`tex/${f}_${k}.jpg`))); IMG[f] = { d, n, r }; }));
}
const tintCache = new Map();
function tinted(f, hex, contrast) {
  const key = f + hex + contrast; if (tintCache.has(key)) return tintCache.get(key);
  const img = IMG[f].d, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
  const mean = sum / (d.length / 4), tc = new THREE.Color(hex), gl = tc.r * .3 + tc.g * .59 + tc.b * .11;
  tc.lerp(new THREE.Color(gl, gl, gl), .28); // натуральное дерево менее насыщенное, чем образец цвета
  const T3 = [tc.r * 255, tc.g * 255, tc.b * 255];
  for (let i = 0; i < d.length; i += 4) {
    const L = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / mean, v = Math.max(.15, 1 + (L - 1) * contrast);
    // лёгкий сдвиг тона в тёмных волокнах (они теплее и насыщеннее)
    const warm = Math.max(0, 1 - v) * .25;
    d[i] = T3[0] * v * (1 + warm * .2); d[i + 1] = T3[1] * v; d[i + 2] = T3[2] * v * (1 - warm * .5);
  }
  g.putImageData(im, 0, 0); tintCache.set(key, c); return c;
}
function tex(img, srgb, rot) {
  const t = img instanceof HTMLCanvasElement ? new THREE.CanvasTexture(img) : new THREE.Texture(img);
  t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.center.set(.5, .5); t.rotation = rot; return t;
}
function realMaterials(cfg, hex, painted) {
  const s = SRC[cfg.wood] || SRC.oak, im = IMG[s.f], r0 = s.rot ? Math.PI / 2 : 0;
  const mk = rot => {
    const m = new THREE.MeshPhysicalMaterial({
      map: tex(tinted(s.f, hex, painted ? .06 : s.c), true, rot), normalMap: tex(im.n, false, rot),
      normalScale: new THREE.Vector2(painted ? .12 : 1, painted ? .12 : 1),
      roughnessMap: painted ? null : tex(im.r, false, rot), roughness: painted ? .55 : .95,
      clearcoat: painted ? .45 : .18, clearcoatRoughness: painted ? .28 : .42,
      sheen: painted ? 0 : .3, sheenRoughness: .5, sheenColor: new THREE.Color(hex).multiplyScalar(.5),
    });
    m.userData.wood = true; return m;
  };
  return { v: mk(r0), h: mk(r0 + Math.PI / 2) };
}
// проекция UV по реальному размеру: 1 повтор скана ≈ 0,9 м, у каждой детали свой участок доски
const uvR = rng(4242);
function planarUV(o, S = 1.5) {
  const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; if (!uv || !n) return;
  const ox = uvR() * 5, oy = uvR() * 5;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let u, v; if (az >= ax && az >= ay) { u = x; v = y; } else if (ax >= ay) { u = z; v = y; } else { u = x; v = z; }
    uv.setXY(i, u / S + ox, v / S + oy);
  }
  uv.needsUpdate = true;
}

/* ---------- материалы ---------- */
function materials(cfg) {
  const painted = cfg.finish === 'paint';
  const hex = painted ? DV.PAINT[cfg.paint] : DV.shade(DV.WOOD[cfg.wood], DV.FIN[cfg.finish]);
  const seed = Object.keys(DV.WOOD).indexOf(cfg.wood) * 13 + 5;
  const metal = DV.METAL[cfg.metal];
  const common = {
    dark: new THREE.MeshStandardMaterial({ color: 0x120a05, roughness: .9 }),
    metal: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(metal[2]), metalness: 1, roughness: cfg.metal === 'black' ? .5 : .2, clearcoat: cfg.metal === 'black' ? 0 : .3 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x1b1b1b, metalness: .7, roughness: .55 }),
    glass: new THREE.MeshPhysicalMaterial({ color: cfg.glass === 'frost' ? 0xf4f2ec : 0xcfe0e2, transparent: true, opacity: cfg.glass === 'frost' ? .78 : .22, roughness: cfg.glass === 'frost' ? .5 : .03, metalness: 0, clearcoat: 1, clearcoatRoughness: cfg.glass === 'frost' ? .3 : .02, depthWrite: false }),
  };
  if (IMG[(SRC[cfg.wood] || SRC.oak).f]) return { ...realMaterials(cfg, hex, painted), ...common };
  const tv = woodTexture(hex, cfg.wood, painted, seed);
  const rot = x => { const c = x.clone(); c.center.set(.5, .5); c.rotation = Math.PI / 2; c.needsUpdate = true; return c; };
  const th = { map: rot(tv.map), normalMap: rot(tv.normalMap), roughnessMap: rot(tv.roughnessMap) };
  const base = { roughness: 1, clearcoat: painted ? .35 : .12, clearcoatRoughness: painted ? .35 : .5, normalScale: new THREE.Vector2(.6, .6), sheen: painted ? 0 : .25, sheenRoughness: .6, sheenColor: new THREE.Color(hex).multiplyScalar(.6) };
  const M = (m) => new THREE.MeshPhysicalMaterial({ ...m, ...base });
  return { v: M(tv), h: M(th), ...common };
}

/* ---------- геометрия двери ---------- */
const T = .044;
function box(w, h, d, m, x, y, z, parent) { const r = Math.min(.0035, w / 2.2, h / 2.2, d / 2.2); const o = new THREE.Mesh(r > .0008 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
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
  molding(w, h, m, x, y, parent);
}
function molding(w, h, m, x, y, parent) {
  const mw = .013, md = .012, z = T / 2 - .004;
  const prof = (len, vert) => { const g = new RoundedBoxGeometry(vert ? mw : len, vert ? len : mw, md, 3, .0055); return g; };
  [[w + mw * 2, false, x, y + h / 2 + mw / 2], [w + mw * 2, false, x, y - h / 2 - mw / 2], [h, true, x - w / 2 - mw / 2, y], [h, true, x + w / 2 + mw / 2, y]].forEach(([len, v, px, py]) => {
    const o = new THREE.Mesh(prof(len, v), m); o.position.set(px, py, z - .006); o.castShadow = o.receiveShadow = true; parent.add(o);
  });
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
  const g = new THREE.Group(), levers = [];
  const lathe = (pts, m) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40), m); o.rotation.x = Math.PI / 2; o.castShadow = true; return o; };
  // розетка с фаской
  const rose = (r) => { const o = lathe([[0, 0], [r, 0], [r, .004], [r * .82, .009], [r * .5, .01], [0, .01]], M.metal); o.position.set(hx, hy, 0); g.add(o); return o; };
  const cyl = (r1, r2, len, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 32), m); o.castShadow = true; return o; };
  if (cfg.handle === 'lever') {
    rose(.028);
    const piv = new THREE.Group(); piv.position.set(hx, hy, 0); piv.name = 'lever'; g.add(piv);
    // ручка: шейка выходит из розетки и плавно уходит в сторону, конец утолщён
    const c = new THREE.CatmullRomCurve3([[0, 0, .008], [0, 0, .04], [-side * .012, 0, .058], [-side * .05, -.002, .062], [-side * .1, -.006, .06], [-side * .125, -.01, .056]].map(a => new THREE.Vector3(...a)));
    const tube = new THREE.TubeGeometry(c, 64, 1, 20, false), pa = tube.attributes.position;
    // переменная толщина: тоньше у шейки, толще к концу
    const tmp = new THREE.Vector3(); for (let i = 0; i < pa.count; i++) {
      const seg = Math.floor(i / 21) / 64, ctr = c.getPointAt(seg), rr = .0085 + .0035 * Math.sin(seg * Math.PI * .9);
      tmp.fromBufferAttribute(pa, i).sub(ctr).multiplyScalar(rr).add(ctr); pa.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    tube.computeVertexNormals();
    const lev = new THREE.Mesh(tube, M.metal); lev.castShadow = true; piv.add(lev);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.0105, 24, 16), M.metal); cap.position.copy(c.getPointAt(1)); cap.scale.set(1.15, .95, .95); piv.add(cap);
    // накладка под ключ
    const esc = lathe([[0, 0], [.017, 0], [.017, .003], [.013, .007], [0, .007]], M.metal); esc.position.set(hx, hy - .09, 0); g.add(esc);
    box(.005, .015, .004, M.dark, hx, hy - .092, .0065, g);
  } else if (cfg.handle === 'knob') {
    rose(.031);
    const piv = new THREE.Group(); piv.position.set(hx, hy, 0); piv.name = 'lever'; piv.userData.knob = true; g.add(piv);
    const k = lathe([[0, .008], [.011, .008], [.009, .03], [.016, .045], [.029, .058], [.031, .068], [.026, .08], [.014, .086], [0, .087]], M.metal); piv.add(k);
  } else {
    const bar = cyl(.011, .011, .62, M.metal); bar.position.set(hx, hy + .1, .06); g.add(bar);
    for (const y of [hy + .41, hy - .21]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.0112, 20, 12), M.metal); e.position.set(hx, y, .06); g.add(e); }
    for (const dy of [-.18, .38]) { const s = cyl(.008, .008, .06, M.metal); s.rotation.x = Math.PI / 2; s.position.set(hx, hy + dy, .03); g.add(s); rose(.016).position.y = hy + dy; }
  }
  g.position.z = T / 2; leaf.add(g);
  const back = g.clone(); back.scale.z = -1; back.position.z = -T / 2; leaf.add(back);
  g.traverse(o => o.name === 'lever' && levers.push(o)); back.traverse(o => o.name === 'lever' && levers.push(o));
  // язычок замка на торце: уходит внутрь, когда нажимают ручку
  const ex = cfg.hinge === 'L' ? W : 0, plate = box(.003, .2, .024, M.metal, ex + side * .0015, hy - .045, 0, leaf);
  const latch = box(.014, .02, .012, M.metal, ex + side * .006, hy, 0, leaf);
  latch.userData.x0 = latch.position.x; latch.userData.side = side;
  if (cfg.style !== 'rustic') for (const y of [.25, H - .3]) { const hg = cyl(.009, .009, .11, M.metal); hg.position.set(cfg.hinge === 'L' ? -.002 : W + .002, y, T / 2); leaf.add(hg); }
  return { levers, latch, side, pull: cfg.handle === 'pull' };
}
export function buildDoor(cfg) {
  const W = (cfg.w || 800) / 1000, H = (cfg.h || 2000) / 1000, M = materials(cfg);
  const root = new THREE.Group(), pivot = new THREE.Group(), leaf = new THREE.Group();
  pivot.position.x = cfg.hinge === 'L' ? -W / 2 : W / 2; root.add(pivot);
  leaf.position.x = cfg.hinge === 'L' ? 0 : -W; leaf.position.y = .008; pivot.add(leaf); // зазор под полотном, как у настоящей двери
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
  root.traverse(o => { if (o.isMesh && o.material.userData.wood) planarUV(o); });
  root.userData.pivot = pivot; root.userData.W = W; root.userData.H = H;
  root.userData.hw = hardware(cfg, M, W, H, leaf);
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
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 800 ? 1.5 : 1.25));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
host.appendChild(renderer.domElement);
const LOW = innerWidth < 800 || navigator.hardwareConcurrency <= 4;
const scene = new THREE.Scene(); const WALL = new THREE.Color('#39444a'); scene.background = WALL.clone().multiplyScalar(.72);
scene.fog = new THREE.Fog(scene.background, 7, 16);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
new RGBELoader().load('tex/room.hdr', t => { scene.environment = pm.fromEquirectangular(t).texture; t.dispose(); dirty = 3; }, undefined, () => {});
const cam = new THREE.PerspectiveCamera(34, 1, .1, 50);
let dirty = 3; // сцена перерисовывается только когда что-то меняется

const SP = 1.75; // расстояние между дверями
function plaster() { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(77); g.fillStyle = '#7f7f7f'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},.04)`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 30, 3 + r() * 20, r() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 3); return t; }
function parquet() { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), r = rng(31);
  for (let y = 0; y < 1024; y += 64) for (let x = -(y / 64 % 2) * 200; x < 1024; x += 400) { const v = 30 + r() * 18 | 0; g.fillStyle = `rgb(${v + 22},${v + 12},${v + 4})`; g.fillRect(x, y, 398, 62);
    for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(0,0,0,${r() * .25})`; g.beginPath(); const yy = y + r() * 62; g.moveTo(x, yy); g.bezierCurveTo(x + 130, yy + r() * 6 - 3, x + 260, yy + r() * 6 - 3, x + 398, yy); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 6); t.anisotropy = 8; return t; }
const pl = plaster();
const wallMat = new THREE.MeshStandardMaterial({ color: WALL, roughness: .95, bumpMap: pl, bumpScale: 1.2 });
await loadWoods().catch(() => {});
let floorMat;
if (IMG.floor) {
  const rep2 = t => { t.repeat.set(60 / 2.4, 20 / 2.4); return t; };
  floorMat = new THREE.MeshPhysicalMaterial({ map: rep2(tex(IMG.floor.d, true, 0)), normalMap: rep2(tex(IMG.floor.n, false, 0)), roughnessMap: rep2(tex(IMG.floor.r, false, 0)), roughness: .9, color: 0x5a4f48, clearcoat: .08, clearcoatRoughness: .4, envMapIntensity: .35 });
} else floorMat = new THREE.MeshStandardMaterial({ map: parquet(), roughness: .32, metalness: 0, envMapIntensity: .9 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 17), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.z = -.09 + 8.5; floor.receiveShadow = true; scene.add(floor);
scene.add(new THREE.HemisphereLight(0xdfe6ea, 0x2a2520, .18));
const key = new THREE.DirectionalLight(0xfff1dc, 1.7); key.position.set(-2.5, 4.5, 4); key.castShadow = true;
// неподвижный свет: тени не «плывут» при листании
const GX = (EXH.length - 1) * SP / 2; key.position.set(GX - 2.5, 4.5, 4); key.target.position.set(GX, 1, 0);
key.shadow.mapSize.set(4096, 1536); Object.assign(key.shadow.camera, { left: -GX - 1.6, right: GX + 1.6, top: 3.2, bottom: -1.4, near: 1, far: 14 }); key.shadow.bias = -.0006; key.shadow.normalBias = .03;
scene.add(key, key.target);

const doors = [];
function buildWall() {
  // стена с проёмами
  const total = EXH.length * SP + 20, x0 = -10, shape = new THREE.Shape();
  shape.moveTo(x0, 0); shape.lineTo(x0 + total, 0); shape.lineTo(x0 + total, 5); shape.lineTo(x0, 5); shape.lineTo(x0, 0);
  EXH.forEach((e, i) => { const W = .8 + .012, H = 2.0 + .004, cx = i * SP; const h = new THREE.Path(); h.moveTo(cx - W / 2 - .01, 0); h.lineTo(cx - W / 2 - .01, H + .008); h.lineTo(cx + W / 2 + .01, H + .008); h.lineTo(cx + W / 2 + .01, 0); h.lineTo(cx - W / 2 - .01, 0); shape.holes.push(h); });
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(shape), wallMat); wall.position.z = -.09; wall.receiveShadow = true; scene.add(wall);
  // плинтус
  // плинтус только между проёмами, чтобы полотно не проходило сквозь него
  const skm = new THREE.MeshStandardMaterial({ color: 0x2f383d, roughness: .7 }), hw = .8 / 2 + .085;
  const cuts = [x0, ...EXH.flatMap((e, i) => [i * SP - hw, i * SP + hw]), x0 + total];
  for (let k = 0; k < cuts.length; k += 2) { const a = cuts[k], b = cuts[k + 1]; const sk = new THREE.Mesh(new THREE.BoxGeometry(b - a, .08, .015), skm); sk.position.set((a + b) / 2, .04, -.08); scene.add(sk); }
}
function addDoor(cfg, i) {
  const d = buildDoor({ ...DV.DEF, ...cfg, w: 800, h: 2000 }); d.position.set(i * SP, 0, 0); scene.add(d);
  // тёплая комната за дверью
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.3), new THREE.MeshBasicMaterial({ color: 0xffd39a })); glow.position.set(i * SP, 1.1, -1.18); scene.add(glow);
  // комната за дверью: стены без пола, пол отдельным листом паркета (ничего не совпадает по плоскости — нет мерцания)
  const rg = new THREE.BoxGeometry(1.3, 2.3, 1.12); const room = new THREE.Mesh(rg, [0, 1, 2, 3, 4, 5].map(f => f === 3 ? null : new THREE.MeshStandardMaterial({ color: 0xa9855c, roughness: 1, side: THREE.BackSide })));
  rg.groups = rg.groups.filter(g => g.materialIndex !== 3); room.position.set(i * SP, 1.15 + .001, -.66); scene.add(room);
  const rf = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.12), floorMat); rf.rotation.x = -Math.PI / 2; rf.position.set(i * SP, 0, -.66); rf.receiveShadow = true; scene.add(rf);
  doors[i] = { group: d, pivot: d.userData.pivot, hw: d.userData.hw, open: 0, target: 0, want: 0, press: 0, pressT: 0, at: 0, hinge: cfg.hinge || 'L' };
}
buildWall(); EXH.forEach(addDoor);
const bulb = new THREE.PointLight(0xffc88a, 0, 5, 1.4); bulb.position.set(0, 1.3, -.8); scene.add(bulb);
const spot = new THREE.SpotLight(0xfff0d8, 17, 9, .36, .75, 1.1); spot.position.set(0, 3.9, 1.6); scene.add(spot, spot.target);
// открыть/закрыть: сначала нажимается ручка, потом идёт полотно
function setOpen(d, v) { if (v === d.want) return; d.want = v; d.pressT = performance.now(); d.at = d.pressT + (d.hw.pull ? 0 : 260); dirty = 3; }

/* ---------- управление ---------- */
let cur = 0, camX = 0, camXT = 0, mx = 0, my = 0, smx = 0, smy = 0, forced = false;
const cap = document.getElementById('d3cap'), nameEl = document.getElementById('d3name'), descEl = document.getElementById('d3desc'), cnt = document.getElementById('d3count');
function caption() { const L = DV.lang, e = EXH[cur]; nameEl.textContent = (e[L] || e.ru)[0]; descEl.textContent = (e[L] || e.ru)[1]; cnt.textContent = `${cur + 1} / ${EXH.length}`; }
function go(i) {
  cur = (i + EXH.length) % EXH.length; camXT = cur * SP; forced = false; obText();
  doors.forEach(d => setOpen(d, 0));
  cap.classList.remove('in'); void cap.offsetWidth; caption(); cap.classList.add('in');
  clearTimeout(go.t); go.t = setTimeout(() => setOpen(doors[cur], RM ? .35 : .55), RM ? 0 : 700);
}
document.getElementById('d3prev').onclick = () => go(cur - 1);
document.getElementById('d3next').onclick = () => go(cur + 1);
const ob = document.getElementById('d3open');
const obText = () => { ob.textContent = DV.L()[forced ? 'close3d' : 'open3d']; };
ob.onclick = () => { forced = !forced; setOpen(doors[cur], forced ? 1.45 : .55); obText(); };
document.getElementById('d3try').onclick = () => DV.apply(EXH[cur]);
host.tabIndex = 0;
host.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
let sx = null;
host.addEventListener('pointerdown', e => { sx = e.clientX; });
host.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1)); else { const r = host.getBoundingClientRect(); if (Math.abs(e.clientX - r.left - r.width / 2) < r.width * .2) document.getElementById('d3open').click(); } });
addEventListener('pointermove', e => { if (!visible) return; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
DV.onLang.push(caption, obText);

function resize() {
  const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false);
  cam.aspect = w / h; cam.fov = w / h < .8 ? 46 : 34; cam.updateProjectionMatrix(); dirty = 3;
}
new ResizeObserver(resize).observe(host); resize();

let visible = true, last = performance.now(), t0 = last;
new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);
function frame(now) {
  requestAnimationFrame(frame);
  if (!visible || document.hidden) { last = now; return; }
  const dt = Math.min((now - last) / 1000, .05); last = now;
  const intro = Math.min((now - t0) / 2400, 1), ease = 1 - Math.pow(1 - intro, 3);
  let moving = intro < 1 || dirty > 0;
  const k = 1 - Math.exp(-dt * 4); // плавное, не зависящее от частоты кадров сглаживание
  if (Math.abs(camXT - camX) > 1e-4) { camX += (camXT - camX) * k; moving = true; } else camX = camXT;
  const ks = 1 - Math.exp(-dt * 2.5);
  if (Math.abs(mx - smx) + Math.abs(my - smy) > 1e-4) { smx += (mx - smx) * ks; smy += (my - smy) * ks; moving = true; }
  let shadows = false;
  doors.forEach(d => {
    // ручка: нажата с момента команды и пока полотно трогается с места
    const held = now < d.at + 220 || (d.want < d.open && d.open < .06 && d.open > .002);
    const pt = held ? 1 : 0;
    if (Math.abs(pt - d.press) > 1e-3) { d.press += (pt - d.press) * (1 - Math.exp(-dt * (pt ? 16 : 9))); shadows = moving = true; } else d.press = pt;
    for (const l of d.hw.levers) { if (l.userData.knob) l.rotation.z = -d.press * 1.1 * d.hw.side; else l.rotation.z = d.press * .5 * d.hw.side; }
    d.hw.latch.position.x = d.hw.latch.userData.x0 - d.hw.latch.userData.side * .011 * d.press;
    const tgt = now >= d.at ? d.want : d.open;
    if (Math.abs(tgt - d.open) > 1e-4) {
      // мягкий разгон и торможение полотна
      d.vel = (d.vel || 0) + ((tgt - d.open) * 9 - (d.vel || 0) * 5.2) * dt; d.open += d.vel * dt; shadows = moving = true;
      d.pivot.rotation.y = d.open * (d.hinge === 'L' ? 1 : -1) * .9;
    } else if (d.vel) { d.vel = 0; d.open = tgt; d.pivot.rotation.y = d.open * (d.hinge === 'L' ? 1 : -1) * .9; shadows = moving = true; }
  });
  const bt = Math.min(1, Math.max(0, doors[cur].open)) * 4; bulb.position.x = cur * SP;
  if (Math.abs(bt - bulb.intensity) > .01) { bulb.intensity += (bt - bulb.intensity) * (1 - Math.exp(-dt * 3)); moving = true; } else bulb.intensity = bt;
  if (!moving) return;
  dirty = Math.max(0, dirty - 1);
  const narrow = cam.aspect < .8, dist = (narrow ? 5.3 : 5.2) + (RM ? 0 : (1 - ease) * 1.6);
  cam.position.set(camX + smx * .25 + (narrow ? 0 : -.75), 1.3 - smy * .12, dist);
  cam.lookAt(camX + (narrow ? 0 : -.75) + smx * .08, narrow ? .82 : 1.0, 0);
  spot.position.x = camX; spot.target.position.set(camX, .9, 0);
  if (shadows || dirty) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, cam);
}
host.classList.add('ready'); caption(); requestAnimationFrame(frame);
setTimeout(() => go(0), RM ? 0 : 900);
