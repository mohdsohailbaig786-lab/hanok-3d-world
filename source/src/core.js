import * as THREE from 'three';

// ---------- small math and noise ----------
export function rng(seed) {
  let s = ((seed * 2654435761) >>> 0) || 0x9e3779b9;
  return function () {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
function hash2(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); n += a; f *= 2.03; a *= 0.5; }
  return s / n;
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------- procedural canvas textures ----------
export const TX = {};
function ctex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}
function drawWood(g, w, h) {
  const r = rng(11);
  g.fillStyle = '#b68656'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const y0 = r() * h, amp = 1.5 + r() * 5, fr = 1 + Math.floor(r() * 3), ph = r() * 6.283;
    const dark = r() < 0.72;
    g.strokeStyle = dark ? `rgba(90,50,24,${0.06 + r() * 0.14})` : `rgba(235,200,150,${0.05 + r() * 0.1})`;
    g.lineWidth = 0.7 + r() * 1.8;
    g.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const y = y0 + Math.sin(x / w * 6.283 * fr + ph) * amp + Math.sin(x * 0.11 + ph * 2) * 0.8;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let k = 0; k < 5; k++) {
    const x = r() * w, y = r() * h;
    g.fillStyle = 'rgba(70,38,18,0.28)';
    g.beginPath(); g.ellipse(x, y, 4 + r() * 6, 2 + r() * 2.5, 0, 0, 6.283); g.fill();
  }
}
function drawTile(g, w, h) {
  const r = rng(5);
  g.fillStyle = '#4f5a60'; g.fillRect(0, 0, w, h);
  const rowH = 32, colW = 32;
  for (let row = 0; row < h / rowH; row++) {
    for (let col = -1; col < w / colW + 1; col++) {
      const off = (row % 2) * colW / 2;
      const x = col * colW + off, y = row * rowH;
      const t = 0.85 + r() * 0.3;
      const grd = g.createLinearGradient(0, y, 0, y + rowH);
      grd.addColorStop(0, `rgb(${150 * t | 0},${158 * t | 0},${162 * t | 0})`);
      grd.addColorStop(0.55, `rgb(${118 * t | 0},${126 * t | 0},${131 * t | 0})`);
      grd.addColorStop(1, `rgb(${62 * t | 0},${68 * t | 0},${74 * t | 0})`);
      g.fillStyle = grd; g.fillRect(x + 1, y, colW - 2, rowH);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 4, y + 2, colW * 0.25, rowH - 6);
      g.fillStyle = 'rgba(15,20,24,0.45)'; g.fillRect(x, y + rowH - 3, colW, 3);
    }
  }
}
function drawStone(g, w, h) {
  const r = rng(21);
  g.fillStyle = '#8f8b84'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const x = r() * w, y = r() * h, s = 1 + r() * 3;
    g.fillStyle = r() < 0.5 ? `rgba(230,225,215,${r() * 0.25})` : `rgba(40,36,32,${r() * 0.3})`;
    g.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 30; i++) {
    g.strokeStyle = `rgba(30,28,25,${0.15 + r() * 0.2})`; g.lineWidth = 0.8;
    g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 20; y += (r() - 0.5) * 20; g.lineTo(x, y); }
    g.stroke();
  }
}
function drawPlaster(g, w, h) {
  const r = rng(31);
  g.fillStyle = '#e9e1cc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,255,250,${r() * 0.35})` : `rgba(120,100,70,${r() * 0.08})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 14; i++) {
    g.strokeStyle = 'rgba(130,110,80,0.06)'; g.lineWidth = 6 + r() * 10;
    g.beginPath(); g.moveTo(r() * w, r() * h); g.bezierCurveTo(r() * w, r() * h, r() * w, r() * h, r() * w, r() * h); g.stroke();
  }
}
function drawPaperFloor(g, w, h) {
  const r = rng(41);
  g.fillStyle = '#e4c47c'; g.fillRect(0, 0, w, h);
  const cell = 64;
  for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
    const t = r();
    g.fillStyle = t < 0.5 ? `rgba(255,236,170,${0.1 + t * 0.2})` : `rgba(170,120,50,${0.04 + (1 - t) * 0.06})`;
    g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    g.strokeStyle = 'rgba(120,80,30,0.25)'; g.lineWidth = 1.2; g.strokeRect(x, y, cell, cell);
  }
  for (let i = 0; i < 500; i++) {
    g.strokeStyle = `rgba(255,240,200,${r() * 0.18})`; g.lineWidth = 0.6;
    const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 18, y + (r() - 0.5) * 4); g.stroke();
  }
}
function drawLattice(g, w, h) {
  g.fillStyle = '#f1e8d2'; g.fillRect(0, 0, w, h);
  const cell = 64;
  g.strokeStyle = '#5b3a22';
  g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.lineWidth = 4;
  for (let x = cell / 2; x < w; x += cell) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = cell / 2; y < h; y += cell) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.lineWidth = 2.2;
  for (let cx = 0; cx < w; cx += cell) for (let cy = 0; cy < h; cy += cell) {
    g.beginPath(); g.moveTo(cx + 8, cy + 8); g.lineTo(cx + cell - 8, cy + cell - 8);
    g.moveTo(cx + cell - 8, cy + 8); g.lineTo(cx + 8, cy + cell - 8); g.stroke();
    g.strokeStyle = 'rgba(91,58,34,0.6)'; g.lineWidth = 1.2;
    g.strokeRect(cx + 20, cy + 20, cell - 40, cell - 40);
    g.strokeStyle = '#5b3a22'; g.lineWidth = 2.2;
  }
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(255,252,240,${Math.random() * 0.25})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}
function drawBark(g, w, h) {
  const r = rng(51);
  g.fillStyle = '#5a4331'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = r() < 0.5 ? `rgba(30,20,12,${0.2 + r() * 0.3})` : `rgba(140,110,80,${0.1 + r() * 0.2})`;
    g.lineWidth = 1 + r() * 3;
    const x = r() * w; g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= h; y += 8) g.lineTo(x + Math.sin(y * 0.05 + i) * 2, y);
    g.stroke();
  }
}
function drawStraw(g, w, h) {
  const r = rng(61);
  g.fillStyle = '#c7a25c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${120 + r() * 60 | 0},${90 + r() * 50 | 0},40,${0.25 + r() * 0.3})`; g.lineWidth = 1.5;
    const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y + 14 * (r() < 0.5 ? 1 : -1)); g.stroke();
  }
}
function drawCloth(g, w, h) {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(0, y, w, 1); }
  for (let x = 0; x < w; x += 2) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, 0, 1, h); }
}
function drawScroll(g, w, h) {
  const r = rng(71);
  g.fillStyle = '#eee3c6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = `rgba(20,16,14,${0.55 + r() * 0.35})`; g.lineCap = 'round';
    g.lineWidth = 5 + r() * 12;
    let x = w * (0.15 + r() * 0.7), y = h * (0.1 + r() * 0.2);
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      g.bezierCurveTo(x + (r() - 0.5) * 160, y + 60 + r() * 80, x + (r() - 0.5) * 160, y + 120 + r() * 80, x + (r() - 0.5) * 120, y + 60 + r() * 150);
      x += (r() - 0.5) * 60; y += 120 + r() * 60;
    }
    g.stroke();
  }
  g.fillStyle = 'rgba(176,44,32,0.85)'; g.fillRect(w * 0.7, h * 0.82, 26, 26);
}
function drawLandscape(g, w, h) {
  const r = rng(77);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#e6e1cb'); gr.addColorStop(1, '#f4ecd6');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const layers = [['#bfc8ba', 0.46, 0.10, 3], ['#93a596', 0.6, 0.13, 7], ['#60786a', 0.74, 0.16, 11], ['#324a3b', 0.88, 0.2, 17]];
  for (const [col, base, amp, seed] of layers) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) {
      const y = h * base - fbm(x / w * 2.2 + seed, seed * 0.7, 4) * h * amp * 2.2;
      g.lineTo(x, y);
    }
    g.lineTo(w, h); g.closePath(); g.fill();
    const m = g.createLinearGradient(0, h * base - 34, 0, h * base + 34);
    m.addColorStop(0, 'rgba(240,236,222,0)'); m.addColorStop(0.5, 'rgba(240,236,222,0.6)'); m.addColorStop(1, 'rgba(240,236,222,0)');
    g.fillStyle = m; g.fillRect(0, h * base - 34, w, 68);
  }
  for (let i = 0; i < 22; i++) {
    const x = r() * w, y = h * (0.84 + r() * 0.1), s = 26 + r() * 46;
    g.fillStyle = '#1f3028';
    g.beginPath(); g.moveTo(x, y - s); g.lineTo(x - s * 0.22, y); g.lineTo(x + s * 0.22, y); g.fill();
    g.fillRect(x - 1.5, y, 3, 8);
  }
  g.strokeStyle = 'rgba(30,28,24,0.5)'; g.lineWidth = 2;
  g.strokeRect(10, 10, w - 20, h - 20);
}
function drawGlow(g, w, h) {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
function drawCloud(g, w, h) {
  const r = rng(91);
  for (let i = 0; i < 14; i++) {
    const x = w * (0.2 + r() * 0.6), y = h * (0.45 + r() * 0.2), rad = h * (0.22 + r() * 0.2);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

export function initTextures() {
  TX.wood = ctex(256, 256, drawWood);
  TX.tile = ctex(256, 256, drawTile);
  TX.stone = ctex(256, 256, drawStone);
  TX.plaster = ctex(256, 256, drawPlaster);
  TX.paperFloor = ctex(256, 256, drawPaperFloor);
  TX.lattice = ctex(256, 256, drawLattice);
  TX.bark = ctex(128, 128, drawBark);
  TX.straw = ctex(128, 128, drawStraw);
  TX.cloth = ctex(128, 128, drawCloth, true);
  TX.scroll = ctex(256, 512, drawScroll, true);
  TX.landscape = ctex(512, 768, drawLandscape, true);
  TX.glow = ctex(64, 64, drawGlow, true);
  TX.cloud = ctex(256, 128, drawCloud, true);
  TX.lattice.repeat.set(1, 1);
}

// ---------- materials ----------
const MATS = {};
export const TINT = { white: 0xffffff };
function mkMat(key) {
  const S = THREE.MeshStandardMaterial, P = THREE.MeshPhysicalMaterial, B = THREE.MeshBasicMaterial;
  const DS = THREE.DoubleSide;
  switch (key) {
    case 'wood': return new S({ map: TX.wood, roughness: 0.66, vertexColors: true });
    case 'lacq': return new P({ map: TX.wood, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.18, vertexColors: true });
    case 'tile': return new S({ map: TX.tile, bumpMap: TX.tile, bumpScale: 1.4, roughness: 0.55, metalness: 0.03, vertexColors: true, side: DS });
    case 'stone': return new S({ map: TX.stone, roughness: 0.9, vertexColors: true });
    case 'plaster': return new S({ map: TX.plaster, roughness: 0.96, vertexColors: true });
    case 'hanji': return new S({ map: TX.lattice, emissiveMap: TX.lattice, emissive: 0xffb466, emissiveIntensity: 0.2, roughness: 0.92, vertexColors: true, side: DS });
    case 'paper': return new S({ color: 0xfff0d6, emissive: 0xffa04a, emissiveIntensity: 0.3, roughness: 0.9, vertexColors: true, side: DS });
    case 'ondol': return new P({ map: TX.paperFloor, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.35, vertexColors: true });
    case 'brass': return new S({ color: 0xd8ad58, metalness: 1, roughness: 0.3, vertexColors: true });
    case 'iron': return new S({ color: 0x3b3f44, metalness: 0.85, roughness: 0.42, vertexColors: true });
    case 'silver': return new S({ color: 0xe6ecef, metalness: 1, roughness: 0.05, vertexColors: true });
    case 'onggi': return new P({ roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.18, vertexColors: true });
    case 'celadon': return new P({ roughness: 0.16, clearcoat: 0.7, clearcoatRoughness: 0.08, vertexColors: true });
    case 'porcelain': return new P({ roughness: 0.28, clearcoat: 0.5, clearcoatRoughness: 0.1, vertexColors: true });
    case 'cloth': return new S({ map: TX.cloth, roughness: 0.95, vertexColors: true, side: DS });
    case 'straw': return new S({ map: TX.straw, roughness: 0.95, vertexColors: true, side: DS });
    case 'leaf': return new S({ roughness: 0.7, vertexColors: true, side: DS });
    case 'bark': return new S({ map: TX.bark, roughness: 0.9, vertexColors: true });
    case 'bamboo': return new S({ roughness: 0.5, vertexColors: true });
    case 'black': return new P({ color: 0x1c1b1a, roughness: 0.6, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x555555), vertexColors: true });
    case 'fruit': return new P({ roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2, vertexColors: true });
    case 'petal': return new S({ roughness: 0.6, vertexColors: true, side: DS });
    case 'paint': return new S({ roughness: 0.5, vertexColors: true });
    case 'fire': return new B({ color: 0xff8a2a, vertexColors: true });
    case 'screenArt': return new S({ map: TX.landscape, roughness: 0.85, vertexColors: true, side: DS });
    case 'scrollArt': return new S({ map: TX.scroll, roughness: 0.9, vertexColors: true, side: DS });
    case 'grass': return new S({ roughness: 0.85, vertexColors: true, side: DS });
    case 'flower': return new S({ roughness: 0.6, vertexColors: true });
    default: return new S({ roughness: 0.8, vertexColors: true });
  }
}
export function MAT(key) {
  if (!MATS[key]) MATS[key] = mkMat(key);
  return MATS[key];
}
// uv tiles per metre, used when projecting world uvs
const UVS = { wood: 0.9, lacq: 0.9, tile: 0.7, stone: 0.6, plaster: 0.35, hanji: 0.9, paper: 1, ondol: 0.5, cloth: 1.2, straw: 1.2, bark: 1.5, screenArt: 0.24, scrollArt: 0.8, paint: 1, paper2: 1 };
const NOSHADOW = new Set(['petal', 'flower', 'grass', 'leaf']);

export function setEmissive(key, v) { if (MATS[key]) MATS[key].emissiveIntensity = v; }
export function getMat(key) { return MAT(key); }

// ---------- geometry helpers ----------
const WHITE = new THREE.Color(1, 1, 1);
export function xf(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  return m;
}
// low-frequency hand-made wobble on a local geometry
export function wobble(geo, amp, seed = 0) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = (vnoise(x * 2.7 + seed, y * 2.3 + z * 1.7 + seed * 0.37) - 0.5) * 2 * amp;
    const r = Math.hypot(x, z) || 1;
    const ky = (vnoise(y * 3.1 + seed, x * 2.9 + 7) - 0.5) * amp * 0.6;
    p.setXYZ(i, x + (x / r) * k, y + ky, z + (z / r) * k);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}
export function gridGeo(positions, indices) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// ---------- batching builder ----------
export class Builder {
  constructor() {
    this.zone = 'misc';
    this.cur = { m: new THREE.Matrix4(), yaw: 0 };
    this.stack = [];
    this.buckets = new Map();
    this.solids = [];
    this.floors = [];
    this.rooms = [];
    this.lanterns = [];
    this.spots = [];
    this.meshes = [];
    this.tris = 0;
  }
  push(x, y, z, yaw = 0) {
    this.stack.push(this.cur);
    const m = new THREE.Matrix4().makeRotationY(yaw);
    m.setPosition(x, y, z);
    const mm = new THREE.Matrix4().multiplyMatrices(this.cur.m, m);
    this.cur = { m: mm, yaw: this.cur.yaw + yaw };
  }
  pop() { this.cur = this.stack.pop(); }
  W(lx, ly, lz) { return new THREE.Vector3(lx, ly, lz).applyMatrix4(this.cur.m); }
  put(key, geo, lm, col) {
    if (lm) geo.applyMatrix4(lm);
    geo.applyMatrix4(this.cur.m);
    if (!geo.index) {
      // make indexed so merge is simple
      const n0 = geo.attributes.position.count;
      const idx = []; for (let i = 0; i < n0; i++) idx.push(i);
      geo.setIndex(idx);
    }
    const pos = geo.attributes.position, n = pos.count;
    if (!geo.attributes.color) {
      const c = col !== undefined ? new THREE.Color(col) : WHITE;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    } else if (col !== undefined) {
      const c = new THREE.Color(col), ca = geo.attributes.color;
      for (let i = 0; i < n; i++) ca.setXYZ(i, ca.getX(i) * c.r, ca.getY(i) * c.g, ca.getZ(i) * c.b);
    }
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const nrm = geo.attributes.normal, col2 = geo.attributes.color, idx = geo.index;
    const bkey = this.zone + '|' + key;
    let bk = this.buckets.get(bkey);
    if (!bk) { bk = { p: [], n: [], c: [], i: [], count: 0, key }; this.buckets.set(bkey, bk); }
    const base = bk.count;
    for (let i = 0; i < n; i++) {
      bk.p.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      bk.n.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      bk.c.push(col2.getX(i), col2.getY(i), col2.getZ(i));
    }
    for (let i = 0; i < idx.count; i++) bk.i.push(idx.getX(i) + base);
    bk.count += n;
    this.tris += idx.count / 3;
    geo.dispose();
  }
  box(key, w, h, d, x, y, z, o = {}) { this.put(key, new THREE.BoxGeometry(w, h, d), xf(x, y, z, o.rx, o.ry, o.rz), o.col); }
  cyl(key, rt, rb, h, x, y, z, o = {}) {
    let g = new THREE.CylinderGeometry(rt, rb, h, o.seg || 12, 1, !!o.open);
    if (o.wob) wobble(g, o.wob, o.seed || 0);
    this.put(key, g, xf(x, y, z, o.rx, o.ry, o.rz, o.sx, o.sy, o.sz), o.col);
  }
  lathe(key, pts, x, y, z, o = {}) {
    const P = pts.map(p => new THREE.Vector2(p[0], p[1]));
    let g = new THREE.LatheGeometry(P, o.seg || 14);
    if (o.wob) wobble(g, o.wob, o.seed || 0);
    this.put(key, g, xf(x, y, z, o.rx, o.ry, o.rz, o.sx, o.sy, o.sz), o.col);
  }
  sph(key, r, x, y, z, o = {}) {
    const s = o.seg || 10;
    this.put(key, new THREE.SphereGeometry(r, s, Math.max(4, s * 0.7 | 0)), xf(x, y, z, 0, o.ry || 0, 0, o.sx || 1, o.sy || 1, o.sz || 1), o.col);
  }
  tor(key, R, tube, x, y, z, o = {}) {
    this.put(key, new THREE.TorusGeometry(R, tube, 5, o.seg || 14, o.arc || Math.PI * 2), xf(x, y, z, o.rx, o.ry, o.rz), o.col);
  }
  cone(key, r, h, x, y, z, o = {}) { this.put(key, new THREE.ConeGeometry(r, h, o.seg || 10), xf(x, y, z, o.rx, o.ry, o.rz, o.sx, o.sy, o.sz), o.col); }
  plane(key, w, h, x, y, z, o = {}) { this.put(key, new THREE.PlaneGeometry(w, h), xf(x, y, z, o.rx, o.ry, o.rz), o.col); }
  geo(key, g, x, y, z, o = {}) { this.put(key, g, xf(x, y, z, o.rx, o.ry, o.rz, o.sx, o.sy, o.sz), o.col); }

  // collision box in the current frame, centre at local (lx,lz)
  solid(lx, lz, hx, hz) {
    const p = this.W(lx, 0, lz);
    this.solids.push({ x: p.x, z: p.z, hx, hz, yaw: this.cur.yaw });
  }
  floorRect(lx, lz, hx, hz, y) {
    const p = this.W(lx, 0, lz);
    this.floors.push({ x: p.x, z: p.z, hx, hz, yaw: this.cur.yaw, y });
  }
  room(o) {
    const c = this.W(o.lx, 0, o.lz);
    const L = this.W(o.lamp[0], o.lamp[1], o.lamp[2]);
    const r = { name: o.name, x: c.x, z: c.z, hx: o.hx, hz: o.hz, yaw: this.cur.yaw, lamp: [L.x, L.y, L.z], floorY: o.floorY, group: o.group || 'house' };
    this.rooms.push(r);
    return r;
  }
  spot(name, group, lx, lz, lyaw) {
    const p = this.W(lx, 0, lz);
    this.spots.push({ name, group, x: p.x, z: p.z, yaw: this.cur.yaw + lyaw });
  }
  lantern(lx, ly, lz, kind = 'paper') {
    const p = this.W(lx, ly, lz);
    this.lanterns.push({ x: p.x, y: p.y, z: p.z, kind });
  }

  finalize(root) {
    for (const [bkey, bk] of this.buckets) {
      const key = bkey.slice(bkey.indexOf('|') + 1);
      const n = bk.count;
      const P = new Float32Array(bk.p), N = new Float32Array(bk.n), C = new Float32Array(bk.c);
      const UV = new Float32Array(n * 2);
      const s = UVS[key] || 0.6;
      for (let i = 0; i < n; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        const nx = Math.abs(N[i * 3]), ny = Math.abs(N[i * 3 + 1]), nz = Math.abs(N[i * 3 + 2]);
        let u, v;
        if (ny >= nx && ny >= nz) { u = x; v = z; } else if (nx >= nz) { u = z; v = y; } else { u = x; v = y; }
        UV[i * 2] = u * s; UV[i * 2 + 1] = v * s;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
      g.setIndex(new THREE.Uint32BufferAttribute(bk.i, 1));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, MAT(key));
      mesh.name = key;
      mesh.castShadow = !NOSHADOW.has(key);
      mesh.receiveShadow = true;
      mesh.userData.zone = bkey.slice(0, bkey.indexOf('|'));
      root.add(mesh);
      this.meshes.push(mesh);
    }
    this.buckets.clear();
  }
}

// ---------- collision ----------
export function resolveSolids(solids, x, z, r) {
  for (let it = 0; it < 2; it++) {
    for (const s of solids) {
      const dx = x - s.x, dz = z - s.z;
      if (dx * dx + dz * dz > (s.hx + s.hz + r) * (s.hx + s.hz + r)) continue;
      const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
      let lx = dx * c - dz * sn, lz = dx * sn + dz * c;
      const qx = clamp(lx, -s.hx, s.hx), qz = clamp(lz, -s.hz, s.hz);
      let ex = lx - qx, ez = lz - qz;
      const d2 = ex * ex + ez * ez;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2), push = (r - d) / d;
        lx += ex * push; lz += ez * push;
      } else {
        // inside: push out through nearest face
        const px = s.hx - Math.abs(lx), pz = s.hz - Math.abs(lz);
        if (px < pz) lx = (lx >= 0 ? 1 : -1) * (s.hx + r); else lz = (lz >= 0 ? 1 : -1) * (s.hz + r);
      }
      x = s.x + lx * c + lz * sn;
      z = s.z - lx * sn + lz * c;
    }
  }
  return [x, z];
}
