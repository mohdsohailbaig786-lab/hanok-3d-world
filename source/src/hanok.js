import * as THREE from 'three';
import { gridGeo } from './core.js';
import { well, stoneLantern, jar } from './world.js';

export const FY = 0.52; // interior floor top

// Curved Korean roof: ridge along x at local z = zc, eave lines at zc +/- hd,
// eaves overhang by `over` and lift at the corners.
export function roofSurf(b, o) {
  const { w, zc = 0, hd, eave, ridge, over, lift = 0, mat = 'tile' } = o;
  const hw = w / 2 + 0.45;
  const NX = 12;
  const us = [-(hd + over), -(hd + 0.7 * over), -(hd + 0.35 * over), -hd, -hd * 0.5, 0, hd * 0.5, hd, hd + 0.35 * over, hd + 0.7 * over, hd + over];
  const pos = [], idx = [];
  for (let i = 0; i < us.length; i++) {
    const u = us[i], au = Math.abs(u);
    for (let j = 0; j < NX; j++) {
      const x = -hw + (2 * hw) * j / (NX - 1);
      let y;
      if (au <= hd) y = ridge - (ridge - eave) * Math.pow(au / hd, 1.1);
      else {
        const e = (au - hd) / Math.max(over, 0.001);
        y = eave - 0.12 * e + lift * Math.pow(Math.abs(x) / hw, 4) * (0.3 + 0.7 * e);
      }
      pos.push(x, y, zc + u);
    }
  }
  for (let i = 0; i < us.length - 1; i++) {
    for (let j = 0; j < NX - 1; j++) {
      const a = i * NX + j, bb = a + 1, c = a + NX, d = c + 1;
      idx.push(a, c, bb, bb, c, d);
    }
  }
  b.put(mat, gridGeo(pos, idx));
  // ridge cap
  b.box(mat, w + 0.6, 0.22, 0.34, 0, ridge + 0.12, zc);
  // gable triangles at both ends
  for (const sx of [-w / 2, w / 2]) {
    const g = gridGeo([sx, eave, zc - hd, sx, eave, zc + hd, sx, ridge, zc], [0, 1, 2, 0, 2, 1]);
    b.put('plaster', g);
  }
}

// One wall run. axis 'x': runs along x at z = f. axis 'z': runs along z at x = f.
function wall(b, o) {
  const { axis, f, a0, a1, y0, y1, t, open = [], DOOR_TOP } = o;
  const place = (key, s0, s1, lo, hi, th = t, dz = 0) => {
    if (s1 - s0 < 0.005 || hi - lo < 0.005) return;
    const m = (s0 + s1) / 2, L = s1 - s0, yc = (lo + hi) / 2, h = hi - lo;
    if (axis === 'x') b.box(key, L, h, th, m, yc, f + dz);
    else b.box(key, th, h, L, f + dz, yc, m);
  };
  const solidRun = (s0, s1) => {
    if (s1 - s0 < 0.01) return;
    const m = (s0 + s1) / 2, hl = (s1 - s0) / 2;
    if (axis === 'x') b.solid(m, f, hl, t / 2); else b.solid(f, m, t / 2, hl);
  };
  let cur = a0;
  for (const op of open.slice().sort((p, q) => p.a - q.a)) {
    place('plaster', cur, op.a, y0, y1);
    solidRun(cur, op.a);
    if (op.kind === 'door') {
      place('plaster', op.a, op.b, DOOR_TOP, y1);
      // door posts
      for (const s of [op.a + 0.07, op.b - 0.07]) place('lacq', s - 0.07, s + 0.07, y0, DOOR_TOP, t + 0.03);
      // paper door leaf slid aside over the outer 30 per cent of the opening
      place('hanji', op.a + 0.14, op.a + 0.3 * (op.b - op.a), y0 + 0.02, DOOR_TOP - 0.03, 0.05);
    } else {
      place('plaster', op.a, op.b, y0, 1.0);
      place('wood', op.a - 0.05, op.b + 0.05, 1.0, 1.06, t + 0.06);
      place('hanji', op.a, op.b, 1.06, 2.2, 0.05);
      place('plaster', op.a, op.b, 2.2, y1);
      solidRun(op.a, op.b);
    }
    cur = op.b;
  }
  place('plaster', cur, a1, y0, y1);
  solidRun(cur, a1);
}

export function house(b, H) {
  const { w, d, eave, ridge, over, veranda: vr = 0 } = H;
  const hw = w / 2, hd = d / 2;
  const TOP = eave - 0.12, DOOR_TOP = 2.45;
  b.zone = 'compound';
  b.push(H.x, 0, H.z, H.yaw);
  // stone podium with a maru veranda and the ondol floor
  b.box('stone', w + 0.8, 0.5, d + vr + 0.8, 0, 0.25, vr / 2);
  b.floorRect(0, vr / 2, hw, hd + vr / 2, FY);
  b.box('ondol', w - 0.6, 0.04, d - 0.6, 0, 0.5, 0);
  if (vr > 0) b.box('wood', w + 0.3, 0.04, vr, 0, 0.5, hd + vr / 2);
  // roof over the whole depth, ridge centred on the body plus veranda
  roofSurf(b, { w, zc: vr / 2, hd: hd + vr / 2, eave, ridge, over, lift: 0.7, mat: H.roofMat || 'tile' });
  // ceiling and ceiling beams
  b.box('lacq', w - 0.6, 0.06, d - 0.6, 0, eave - 0.2, 0);
  for (let k = 0; k < 3; k++) {
    const z = -hd * 0.6 + k * hd * 0.6;
    b.box('wood', w - 0.6, 0.16, 0.16, 0, eave - 0.3, z);
  }
  // rooms split by partitions
  const edges = [-hw, ...H.parts, hw];
  const rooms = H.rooms;
  for (const pz of H.parts) {
    wall(b, { axis: 'z', f: pz, a0: -hd, a1: hd, y0: 0.5, y1: TOP, t: 0.16, DOOR_TOP, open: [{ a: -0.6, b: 0.6, kind: 'door' }] });
  }
  // outer walls
  const frontOpen = [], backOpen = [];
  for (let i = 0; i < rooms.length; i++) {
    const c = (edges[i] + edges[i + 1]) / 2;
    frontOpen.push({ a: c - 0.95, b: c + 0.95, kind: 'door' });
    backOpen.push({ a: c - 0.6, b: c + 0.6, kind: 'win' });
  }
  wall(b, { axis: 'x', f: hd, a0: -hw, a1: hw, y0: 0.5, y1: TOP, t: 0.3, DOOR_TOP, open: frontOpen });
  wall(b, { axis: 'x', f: -hd, a0: -hw, a1: hw, y0: 0.5, y1: TOP, t: 0.3, DOOR_TOP, open: backOpen });
  wall(b, { axis: 'z', f: -hw, a0: -hd, a1: hd, y0: 0.5, y1: TOP, t: 0.3, DOOR_TOP, open: [{ a: -0.6, b: 0.6, kind: 'win' }] });
  wall(b, { axis: 'z', f: hw, a0: -hd, a1: hd, y0: 0.5, y1: TOP, t: 0.3, DOOR_TOP, open: [{ a: -0.6, b: 0.6, kind: 'win' }] });
  // veranda pillars at the front edge
  if (vr > 0) {
    const zF = hd + vr - 0.15;
    for (const x of H.px) {
      b.cyl('lacq', 0.14, 0.14, eave - 0.6, x, 0.5 + (eave - 0.6) / 2, zF, { seg: 10 });
      b.solid(x, zF, 0.14, 0.14);
    }
  }
  if (H.chimney) {
    const [cx, cz] = H.chimney;
    b.box('stone', 1.0, 3.0, 1.0, cx, 1.5, cz);
    b.box('tile', 1.3, 0.2, 1.3, cx, 3.1, cz);
  }
  // rooms: collision-free volumes for the lamp and the Places menu
  for (let i = 0; i < rooms.length; i++) {
    const e0 = edges[i], e1 = edges[i + 1], cx = (e0 + e1) / 2;
    const hx = (e1 - e0) / 2 - 0.2;
    b.room({ name: rooms[i].name, lx: cx, lz: 0, hx, hz: hd - 0.2, lamp: [cx, 1.9, 0], floorY: FY, group: H.group || 'house' });
    furnish(b, rooms[i].furn, cx, hx, hd - 0.2);
    b.spot(rooms[i].name, H.group || 'house', cx, hd - 1.8, 0);
  }
  b.pop();
}

function furnish(b, kind, cx, hx, hz) {
  const F = FY, L = cx - hx, R = cx + hx, B = -hz, Fr = hz;
  const box = (k, w, h, d, x, y, z, o) => b.box(k, w, h, d, x, y, z, o);
  const cyl = (k, r, h, x, y, z, o = {}) => b.cyl(k, r, r, h, x, y, z, Object.assign({ seg: 10 }, o));
  const table = (x, z, w, d, h) => {
    box('lacq', w, 0.07, d, x, F + h, z);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl('lacq', 0.04, h, x + dx * (w / 2 - 0.1), F + h / 2, z + dz * (d / 2 - 0.1));
    b.solid(x, z, w / 2, d / 2);
  };
  const jarS = (x, z, s, col) => { jar(b, x, F, z, s, col); b.solid(x, z, 0.3 * s + 0.05, 0.3 * s + 0.05); };
  const bowlPts = [[0.001, 0], [0.13, 0.02], [0.17, 0.11], [0.15, 0.14], [0.11, 0.12], [0.001, 0.1]];
  switch (kind) {
    case 'bedroom': {
      [0xc85a4a, 0x3b5f7e, 0xe6d6b0].forEach((c, i) => box('cloth', 1.3, 0.16, 1.0, L + 0.9, F + 0.08 + i * 0.16, B + 0.8, { col: c }));
      b.solid(L + 0.9, B + 0.8, 0.65, 0.5);
      box('lacq', 1.3, 0.75, 0.6, R - 0.9, F + 0.38, B + 0.5);
      b.solid(R - 0.9, B + 0.5, 0.65, 0.3);
      table(cx + 0.4, Fr - 1.2, 1.0, 0.6, 0.4);
      cyl('brass', 0.08, 0.22, cx + 0.4, F + 0.55, Fr - 1.2);
      b.sph('paper', 0.14, cx + 0.4, F + 0.82, Fr - 1.2, { seg: 8 });
      b.plane('screenArt', 2.2, 1.9, L + 0.12, F + 1.05, 0, { ry: Math.PI / 2 });
      b.solid(L + 0.12, 0, 0.1, 1.1);
      b.plane('scrollArt', 0.6, 1.1, R - 0.6, F + 1.7, B + 0.05);
      break;
    }
    case 'hall': {
      table(cx, 0.3, 1.5, 0.9, 0.42);
      for (let i = -1; i <= 1; i++) b.lathe('porcelain', bowlPts, cx + i * 0.45, F + 0.46, 0.3, { seg: 12 });
      cyl('cloth', 0.3, 0.07, cx - 0.9, F + 0.04, Fr - 0.9, { col: 0x9c3a2e });
      cyl('cloth', 0.3, 0.07, cx + 0.9, F + 0.04, Fr - 0.9, { col: 0x9c3a2e });
      box('lacq', 2.2, 1.5, 0.5, cx, F + 0.75, B + 0.35);
      b.solid(cx, B + 0.35, 1.1, 0.25);
      b.plane('screenArt', 2.2, 1.9, R - 0.12, F + 1.05, 0, { ry: -Math.PI / 2 });
      b.solid(R - 0.12, 0, 0.1, 1.1);
      b.plane('scrollArt', 0.6, 1.1, L + 0.6, F + 1.7, B + 0.05);
      break;
    }
    case 'study': {
      table(cx - 0.6, B + 0.9, 1.3, 0.6, 0.36);
      cyl('black', 0.06, 0.2, cx - 1.2, F + 0.46, B + 0.9);
      cyl('cloth', 0.02, 0.22, cx - 1.2, F + 0.66, B + 0.9, { col: 0x6b4a33 });
      box('stone', 0.3, 0.07, 0.2, cx - 0.1, F + 0.42, B + 0.9);
      box('paper', 0.5, 0.1, 0.4, cx - 0.9, F + 0.44, B + 0.9);
      box('paper', 0.46, 0.08, 0.36, cx - 0.9, F + 0.52, B + 0.9);
      cyl('cloth', 0.3, 0.07, cx - 0.6, F + 0.04, Fr - 0.7, { col: 0x3b5f7e });
      box('wood', 1.6, 0.06, 0.3, L + 0.9, F + 1.2, B + 0.15);
      for (let i = 0; i < 5; i++) box('paper', 0.12, 0.3, 0.22, L + 0.4 + i * 0.22, F + 1.36, B + 0.15, { col: i % 2 ? 0xa8674a : 0x3e5a3f });
      b.plane('screenArt', 2.2, 1.9, R - 0.12, F + 1.05, 0, { ry: -Math.PI / 2 });
      b.solid(R - 0.12, 0, 0.1, 1.1);
      b.plane('scrollArt', 0.6, 1.1, R - 0.6, F + 1.7, B + 0.05);
      break;
    }
    case 'kitchen': {
      box('stone', 1.8, 0.6, 1.0, cx - 0.4, F + 0.3, B + 0.7);
      b.solid(cx - 0.4, B + 0.7, 0.9, 0.5);
      cyl('iron', 0.36, 0.34, cx - 0.4, F + 0.77, B + 0.7);
      box('wood', 2.6, 0.07, 0.35, cx + 0.4, F + 1.4, B + 0.2);
      for (let i = 0; i < 4; i++) b.lathe('celadon', bowlPts, cx - 0.2 + i * 0.5, F + 1.45, B + 0.2, { seg: 12 });
      jarS(R - 0.7, Fr - 0.8, 1.1, 0x6b4a33);
      jarS(R - 1.4, Fr - 0.8, 0.85, 0x5a4030);
      cyl('straw', 0.3, 0.2, L + 0.8, F + 0.1, Fr - 0.9, { open: true });
      break;
    }
    case 'storage': {
      box('wood', 0.4, 0.06, 2.6, L + 0.25, F + 1.2, 0);
      box('wood', 0.4, 0.06, 2.6, L + 0.25, F + 0.6, 0);
      for (const z of [-0.9, 0, 0.9]) jar(b, L + 0.25, F + 1.23, z, 0.7, 0x5a4030);
      for (const z of [-0.9, 0.9]) jar(b, L + 0.25, F + 0.63, z, 0.7, 0x6b4a33);
      jarS(R - 0.7, Fr - 0.9, 1.2, 0x5a4030);
      jarS(R - 0.7, Fr - 1.9, 1.0, 0x6b4a33);
      cyl('straw', 0.35, 0.3, cx + 0.7, F + 0.15, Fr - 0.8, { open: true });
      b.sph('cloth', 0.35, cx - 0.6, F + 0.2, Fr - 0.9, { sy: 0.7, col: 0xd9c48a });
      b.sph('cloth', 0.35, cx - 1.3, F + 0.2, Fr - 0.9, { sy: 0.7, col: 0xd9c48a });
      break;
    }
    default: break;
  }
}

// one walled hanok compound: village yard, gate, houses
export function buildCompound(b) {
  b.zone = 'compound';
  const T = 0.8;
  const cwall = (x0, z0, x1, z1) => {
    const vert = Math.abs(x1 - x0) < 0.01;
    const L = vert ? Math.abs(z1 - z0) : Math.abs(x1 - x0);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const sx = vert ? T : L, sz = vert ? L : T;
    b.box('stone', sx, 0.7, sz, mx, 0.35, mz);
    b.box('plaster', sx - 0.08, 2.1, sz - 0.08, mx, 1.75, mz);
    b.box('tile', sx + 0.3, 0.2, sz + 0.3, mx, 2.9, mz);
    b.solid(mx, mz, sx / 2, sz / 2);
  };
  cwall(-59, -99, -59, -53); // west
  cwall(-7, -99, -7, -53); // east
  cwall(-59, -99, -7, -99); // north
  cwall(-59, -53, -35.2, -53); // south, west of gate
  cwall(-30.8, -53, -7, -53); // south, east of gate
  // gate with dancheong beams
  b.box('lacq', 0.5, 3.0, 0.5, -35.4, 1.5, -53);
  b.box('lacq', 0.5, 3.0, 0.5, -30.6, 1.5, -53);
  b.box('paint', 6.0, 0.4, 0.7, -33, 3.25, -53, { col: 0xb3402c });
  b.box('paint', 6.0, 0.2, 0.75, -33, 2.9, -53, { col: 0x3d7a5b });
  b.push(-33, 0, -53, 0);
  roofSurf(b, { w: 6.2, zc: 0, hd: 1.6, eave: 3.6, ridge: 4.6, over: 1.2, lift: 0.5, mat: 'tile' });
  b.pop();
  // main houses
  house(b, { x: -33, z: -93, yaw: 0, w: 16, d: 7, eave: 2.9, ridge: 4.9, over: 2.0, veranda: 2.2, px: [-8, 8, -2.67, 2.67], parts: [-2.67, 2.67], rooms: [{ name: 'Bedroom', furn: 'bedroom' }, { name: 'Main hall', furn: 'hall' }, { name: 'Storage room', furn: 'storage' }], group: 'Main house' });
  house(b, { x: -47, z: -64, yaw: 0, w: 12, d: 6, eave: 2.8, ridge: 4.5, over: 2.0, veranda: 2.0, px: [-6, 6, 0], parts: [0], rooms: [{ name: 'Study', furn: 'study' }, { name: 'Guest hall', furn: 'hall' }], group: 'Men quarters' });
  house(b, { x: -16, z: -76, yaw: -Math.PI / 2, w: 6, d: 5, eave: 2.5, ridge: 3.9, over: 1.6, veranda: 0, px: [], parts: [], rooms: [{ name: 'Kitchen', furn: 'kitchen' }], group: 'Kitchen', chimney: [4.0, 1.2] });
  house(b, { x: -52, z: -78, yaw: Math.PI / 2, w: 5, d: 4, eave: 2.4, ridge: 3.5, over: 1.4, veranda: 0, px: [], parts: [], rooms: [{ name: 'Storage shed', furn: 'storage' }], group: 'Storage' });
  // thatched hut outside the west wall
  b.push(-76, 0, -70, 0);
  b.zone = 'compound';
  b.box('stone', 3.1, 0.4, 3.1, 0, 0.2, 0);
  b.box('plaster', 2.8, 1.8, 2.8, 0, 1.3, 0);
  roofSurf(b, { w: 3.4, zc: 0, hd: 1.6, eave: 1.9, ridge: 2.9, over: 0.5, lift: 0.2, mat: 'straw' });
  b.solid(0, 0, 1.5, 1.5);
  b.spot('Thatched hut', 'Yard', 0, 2.2, 0);
  b.pop();
  // yard
  well(b, -30, -70);
  stoneLantern(b, -38, -84);
  stoneLantern(b, -22, -56);
  b.cyl('stone', 0.6, 0.6, 0.3, -24, 0.15, -88, { seg: 14 });
  b.solid(-24, -88, 0.6, 0.6);
  for (const z of [-60, -63.5, -67, -70.5]) { jar(b, -57.0, 0, z, 1.1, 0x5a4030); b.solid(-57.0, z, 0.4, 0.4); }
  for (const [x, z] of [[-57.6, -87], [-57.2, -87], [-56.8, -87]]) {
    b.cyl('bark', 0.2, 0.2, 4.0, x, 0.2, z, { rx: Math.PI / 2, seg: 8 });
    b.cyl('bark', 0.2, 0.2, 4.0, x, 0.6, z, { rx: Math.PI / 2, seg: 8 });
  }
  b.solid(-57.2, -87, 0.5, 2.1);
  // drying rack with persimmons and chilies
  b.box('lacq', 0.12, 2.4, 0.12, -15.8, 1.2, -90);
  b.box('lacq', 0.12, 2.4, 0.12, -11.4, 1.2, -90);
  b.box('lacq', 4.6, 0.08, 0.08, -13.6, 2.3, -90);
  for (let i = 0; i < 6; i++) {
    const x = -15.2 + i * 0.7;
    b.cone('fruit', 0.05, 0.32, x, 2.1, -90, { rx: Math.PI, col: 0xc8321e });
  }
  for (let i = 0; i < 5; i++) b.sph('fruit', 0.12, -14.8 + i * 0.6, 2.1, -89.6, { seg: 6, col: 0xe0622a });
  b.solid(-15.8, -90, 0.1, 0.1);
  b.solid(-11.4, -90, 0.1, 0.1);
}
