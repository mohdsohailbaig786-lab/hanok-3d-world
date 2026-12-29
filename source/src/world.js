import * as THREE from 'three';
import { fbm, rng, smooth, lerp, wobble, xf } from './core.js';

export const circles = [];
export const POND = { x: 40, z: -30, r: 22 };
export const WATER_Y = -0.35;
export const instanced = [];

// wider world: hamlet, temple, farm and rice paddies sit on flattened ground
export const HAMLET = { x0: 66, x1: 196, z0: 22, z1: 136 };
export const TEMPLE = { x0: -232, x1: -168, z0: -206, z1: -162 };
export const FARM = { x0: -168, x1: -132, z0: 4, z1: 26 };
export const PADDY = { x0: -206, x1: -96, z0: 34, z1: 124 };
export const PEAK = { x: -215, z: -262, h: 40 };

function rectDist(x, z, R) {
  const dx = Math.max(R.x0 - x, 0, x - R.x1), dz = Math.max(R.z0 - z, 0, z - R.z1);
  return Math.hypot(dx, dz);
}

export function terrainY(x, z) {
  const d = Math.hypot(x - POND.x, z - POND.z);
  const far = smooth(120, 230, Math.hypot(x, z));
  let y = far * (fbm(x * 0.006 + 3, z * 0.006 - 2, 4) - 0.35) * 26;
  y -= (1 - smooth(POND.r - 3, POND.r + 1, d)) * 1.4;
  // mountain top: a rounded hill with a flat crown for the shrine
  const dp = Math.hypot(x - PEAK.x, z - PEAK.z);
  y = lerp(y, PEAK.h, 1 - smooth(14, 60, dp));
  // flat ground under the built districts
  for (const [R, H, blend] of [[HAMLET, 0, 8], [TEMPLE, 0, 10], [FARM, 0, 8], [PADDY, 0.2, 10]]) {
    const w = 1 - smooth(0, blend, rectDist(x, z, R));
    if (w > 0) y = lerp(y, H, w);
  }
  return y;
}

export function excluded(x, z) {
  if (x > -64 && x < -2 && z > -102 && z < -50) return true; // village compound
  if (x > -46 && x < 38 && z > 36 && z < 82) return true; // market street
  if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1) return true;
  if (rectDist(x, z, HAMLET) < 2 || rectDist(x, z, TEMPLE) < 4) return true;
  if (rectDist(x, z, FARM) < 2 || rectDist(x, z, PADDY) < 2) return true;
  if (Math.hypot(x - PEAK.x, z - PEAK.z) < 16) return true;
  return false;
}

export function buildGround(b) {
  const geo = new THREE.PlaneGeometry(900, 900, 200, 200);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, n = p.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, terrainY(x, z));
    const m = fbm(x * 0.05 + 11, z * 0.05 + 4, 3);
    const dirt = smooth(0.55, 0.7, m);
    const k = 0.85 + m * 0.3;
    col[i * 3] = lerp(0.3, 0.46, dirt) * k;
    col[i * 3 + 1] = lerp(0.42, 0.38, dirt) * k;
    col[i * 3 + 2] = lerp(0.16, 0.24, dirt) * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  b.zone = 'ground';
  b.put('grass', geo);
}

function trunk(b, x, z, h, r, lean = 0) {
  const w = b.W(x, 0, z);
  circles.push({ x: w.x, z: w.z, r: r + 0.35 });
  b.cyl('bark', r * 0.65, r, h, x, h / 2, z, { seg: 7, rz: lean });
}

function canopy(b, x, z, y, rad, cols, seed, n = 9, sy = 0.8) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = r() * rad * 0.7;
    const cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d;
    const cy = y + (r() - 0.5) * rad * 0.5;
    b.sph('leaf', rad * (0.5 + r() * 0.35), cx, cy, cz, { seg: 8, col: cols[i % cols.length], sy });
  }
}

export function pine(b, x, z, s = 1, seed = 1) {
  const r = rng(seed * 97 + 3);
  const h = 4.4 * s;
  trunk(b, x, z, h, 0.2 * s, 0.12);
  for (let k = 0; k < 5; k++) {
    const y = h * (0.55 + k * 0.1);
    b.cone('leaf', (2.6 - k * 0.42) * s, 1.0 * s, x + (r() - 0.5) * 0.8 * s, y, z + (r() - 0.5) * 0.8 * s, { seg: 9, col: 0x2e4d2e });
  }
}

export function persimmon(b, x, z, s = 1, seed = 2) {
  const r = rng(seed);
  trunk(b, x, z, 2.8 * s, 0.17 * s, 0.05);
  canopy(b, x, z, 3.4 * s, 2.0 * s, [0x5e7d3a, 0x6f8c40, 0x4f6e33], seed, 8, 0.85);
  for (let i = 0; i < 22; i++) {
    const a = r() * 6.283, d = r() * 1.8 * s;
    b.sph('fruit', 0.1 * s, x + Math.cos(a) * d, 3.2 * s + (r() - 0.5) * 1.4 * s, z + Math.sin(a) * d, { seg: 6, col: 0xe0622a });
  }
}

export function blossomTree(b, x, z, s = 1, seed = 3) {
  trunk(b, x, z, 2.4 * s, 0.15 * s, -0.08);
  canopy(b, x, z, 3.1 * s, 2.2 * s, [0xf2b7c6, 0xffe3ea, 0xe6919f], seed, 11, 0.8);
}

export function mapleTree(b, x, z, s = 1, seed = 4) {
  trunk(b, x, z, 2.6 * s, 0.16 * s, 0.06);
  canopy(b, x, z, 3.3 * s, 2.1 * s, [0xc14a2a, 0xe0873a, 0xd9b04a], seed, 9, 0.8);
}

export function willow(b, x, z, s = 1, seed = 5) {
  const r = rng(seed);
  trunk(b, x, z, 2.2 * s, 0.18 * s, 0.1);
  b.sph('leaf', 2.1 * s, x, 3.3 * s, z, { seg: 8, col: 0x6f9a4c, sy: 0.7 });
  for (let i = 0; i < 30; i++) {
    const a = r() * 6.283, d = r() * 2.0 * s;
    const len = (1.4 + r() * 1.4) * s;
    const sx = x + Math.cos(a) * d, sz = z + Math.sin(a) * d;
    b.cyl('leaf', 0.025, 0.025, len, sx, 3.2 * s - len / 2, sz, { seg: 4, col: 0x7fa45a });
  }
}

export function shrub(b, x, z, s = 1, seed = 6) {
  canopy(b, x, z, 0.5 * s, 0.9 * s, [0x3f6237, 0x52783e, 0x6a8a4a], seed, 5, 0.7);
}

export function rock(b, x, z, s, seed) {
  const r = rng(seed);
  const g = new THREE.IcosahedronGeometry(1, 2);
  wobble(g, 0.22, seed);
  const c = new THREE.Color().setHSL(0.1, 0.05, 0.45 + r() * 0.12);
  b.put('stone', g, xf(x, s * 0.35, z, 0, r() * 6.28, 0, s, s * 0.7, s * 0.9), c.getHex());
  circles.push({ x, z, r: s * 0.75 });
}

const bambooMat = new THREE.MeshStandardMaterial({ color: 0x86a157, roughness: 0.5 });
export function bambooGrove(cx, cz, n, spread, seed) {
  const r = rng(seed);
  const g = new THREE.CylinderGeometry(0.05, 0.06, 1, 6);
  const im = new THREE.InstancedMesh(g, bambooMat, n);
  im.castShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * spread;
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    const h = 6 + r() * 5;
    p.set(x, terrainY(x, z) + h / 2, z);
    s.set(1, h, 1);
    q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.08, r() * 6.28, (r() - 0.5) * 0.08));
    m.compose(p, q, s);
    im.setMatrixAt(i, m);
  }
  im.instanceMatrix.needsUpdate = true;
  instanced.push(im);
}

// grass blades and meadow flowers as instanced meshes
export function meadow(count, seed) {
  const r = rng(seed);
  const g = new THREE.ConeGeometry(0.035, 0.42, 3);
  g.translate(0, 0.21, 0);
  const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9 }), count);
  const fg = new THREE.SphereGeometry(0.11, 5, 4);
  const fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: 0.6 }), 700);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < count; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 170;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (excluded(x, z)) { im.setMatrixAt(i, hide); } else {
      p.set(x, terrainY(x, z), z);
      const sc = 0.6 + r() * 0.9;
      s.set(sc, sc, sc);
      q.setFromEuler(new THREE.Euler(0, r() * 6.28, (r() - 0.5) * 0.4));
      m.compose(p, q, s);
      im.setMatrixAt(i, m);
    }
    c.setHSL(0.2 + r() * 0.05, 0.45 + r() * 0.2, 0.22 + r() * 0.12);
    im.setColorAt(i, c);
  }
  const palette = [0xf2d24a, 0xe9e0f5, 0xb78ad8, 0xf4f0d8, 0xf08a6a];
  for (let i = 0; i < 700; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 160;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (excluded(x, z)) { fm.setMatrixAt(i, hide); continue; }
    p.set(x, terrainY(x, z) + 0.14, z);
    s.set(1, 0.7, 1);
    m.compose(p, new THREE.Quaternion(), s);
    fm.setMatrixAt(i, m);
    fm.setColorAt(i, c.setHex(palette[i % palette.length]));
  }
  im.instanceMatrix.needsUpdate = true;
  fm.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  if (fm.instanceColor) fm.instanceColor.needsUpdate = true;
  instanced.push(im, fm);
}

export function pondDetail(b) {
  const r = rng(7);
  circles.push({ x: POND.x, z: POND.z, r: POND.r + 0.2, pond: true });
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (POND.r - 3.5);
    const x = POND.x + Math.cos(a) * d, z = POND.z + Math.sin(a) * d;
    b.cyl('leaf', 0.85, 0.85, 0.03, x, WATER_Y + 0.03, z, { seg: 10, col: 0x3f7a3a });
    if (r() < 0.35) b.sph('petal', 0.14, x, WATER_Y + 0.2, z, { seg: 6, col: 0xf2a3b8 });
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 6.283;
    if (Math.abs(Math.sin(a)) < 0.2) continue; // keep the bridge ends clear
    rock(b, POND.x + Math.cos(a) * (POND.r + 0.4), POND.z + Math.sin(a) * (POND.r + 0.4), 0.9 + r() * 0.5, i + 30);
  }
}

export function bridge(b) {
  const z = POND.z;
  b.zone = 'pond';
  b.box('stone', 2.4, 0.3, 2.6, 17, 0.15, z);
  b.box('stone', 2.4, 0.3, 2.6, 63, 0.15, z);
  b.box('wood', 44, 0.14, 2.6, 40, 0.55, z);
  for (const dz of [-1.25, 1.25]) {
    b.box('lacq', 44, 0.06, 0.06, 40, 1.2, z + dz);
    for (let x = 19; x <= 61; x += 4) b.cyl('lacq', 0.05, 0.05, 0.7, x, 0.9, z + dz, { seg: 6 });
  }
  b.floorRect(17, z, 1.2, 1.3, 0.3);
  b.floorRect(63, z, 1.2, 1.3, 0.3);
  b.floorRect(40, z, 22, 1.3, 0.62);
}

export function pavilion(b) {
  b.zone = 'pond';
  b.push(40, 0, -60, 0);
  b.box('stone', 7, 0.5, 7, 0, 0.25, 0);
  b.floorRect(0, 0, 3.5, 3.5, 0.5);
  b.box('lacq', 6.2, 0.05, 6.2, 0, 0.53, 0);
  for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6], [0, -2.6], [0, 2.6], [-2.6, 0], [2.6, 0]]) {
    b.cyl('lacq', 0.18, 0.2, 2.9, x, 0.5 + 1.45, z, { seg: 10 });
  }
  b.box('paint', 6.0, 0.28, 6.0, 0, 3.45, 0, { col: 0x3d7a5b });
  b.box('paint', 5.2, 0.16, 5.2, 0, 3.7, 0, { col: 0xb3402c });
  b.cone('tile', 5.4, 1.9, 0, 4.7, 0, { seg: 4, ry: Math.PI / 4 });
  b.sph('brass', 0.18, 0, 5.75, 0);
  b.pop();
}

export function stoneLantern(b, x, z) {
  b.push(x, 0, z, 0);
  b.box('stone', 0.6, 0.25, 0.6, 0, 0.12, 0);
  b.box('stone', 0.25, 0.9, 0.25, 0, 0.7, 0);
  b.box('stone', 0.7, 0.14, 0.7, 0, 1.2, 0);
  b.box('paper', 0.42, 0.38, 0.42, 0, 1.5, 0);
  b.cone('tile', 0.5, 0.35, 0, 1.8, 0, { seg: 4, ry: Math.PI / 4 });
  b.lantern(0, 1.5, 0, 'stone');
  b.solid(0, 0, 0.3, 0.3);
  b.pop();
}

export function well(b, x, z) {
  b.push(x, 0, z, 0);
  b.cyl('stone', 0.7, 0.7, 0.8, 0, 0.4, 0, { seg: 14 });
  b.cyl('black', 0.55, 0.55, 0.02, 0, 0.78, 0, { seg: 14 });
  for (const sx of [-0.8, 0.8]) b.box('lacq', 0.12, 1.9, 0.12, sx, 1.4, 0);
  b.cyl('lacq', 0.08, 0.08, 1.7, 0, 1.9, 0, { rz: Math.PI / 2, seg: 8 });
  b.cyl('brass', 0.14, 0.12, 0.25, 0.6, 1.0, 0.3, { seg: 8 });
  b.solid(0, 0, 0.75, 0.75);
  b.pop();
}

export function jar(b, x, y, z, s = 1, col = 0x5a4030) {
  const pts = [[0.001, 0], [0.25, 0.02], [0.32, 0.25], [0.34, 0.55], [0.28, 0.78], [0.2, 0.86], [0.23, 0.9], [0.25, 0.94], [0.2, 0.98], [0.001, 0.98]];
  b.lathe('onggi', pts, x, y, z, { seg: 14, sx: s, sy: s, sz: s, col });
}
