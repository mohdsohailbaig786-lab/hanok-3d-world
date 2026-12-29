import { jar } from './world.js';
import { roofSurf } from './hanok.js';

const bowlPts = [[0.001, 0], [0.13, 0.02], [0.17, 0.11], [0.15, 0.14], [0.11, 0.12], [0.001, 0.1]];
const SHELF1 = 1.25, SHELF2 = 2.0;

// Open-fronted shop. Local frame: front faces +z, counter near the front.
function shopFrame(b, o) {
  const { w, d, roofMat = 'tile', signCol, awnCol, name } = o;
  const hw = w / 2, hd = d / 2;
  b.box('stone', w + 0.4, 0.5, d + 0.4, 0, 0.25, 0);
  b.floorRect(0, 0, hw - 0.3, hd - 0.3, 0.5);
  // back and side walls, open front
  b.box('plaster', w, 2.3, 0.2, 0, 1.65, -hd + 0.1);
  b.solid(0, -hd + 0.1, hw, 0.1);
  for (const sx of [-1, 1]) {
    b.box('plaster', 0.2, 2.3, d, sx * (hw - 0.1), 1.65, 0);
    b.solid(sx * (hw - 0.1), 0, 0.1, hd);
  }
  // lacquered corner posts and beams
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.cyl('lacq', 0.09, 0.09, 2.4, sx * (hw - 0.15), 1.7, sz * (hd - 0.15), { seg: 8 });
  }
  b.box('wood', w + 0.3, 0.22, 0.22, 0, 2.95, hd - 0.1);
  b.box('wood', w + 0.3, 0.22, 0.22, 0, 2.95, -hd + 0.1);
  roofSurf(b, { w, zc: 0, hd, eave: 3.25, ridge: 4.3, over: 0.9, lift: 0.4, mat: roofMat });
  // shelves on the back wall
  for (const y of [SHELF1, SHELF2]) b.box('wood', w - 0.6, 0.08, 0.5, 0, y, -hd + 0.35);
  // counter
  b.box('lacq', w - 1.4, 0.9, 0.6, 0, 0.95, hd - 1.3);
  b.solid(0, hd - 1.3, (w - 1.4) / 2, 0.3);
  // awning and signboard with a symbol disc (no text)
  b.box('cloth', w + 0.3, 0.05, 1.2, 0, 2.98, hd + 0.55, { rx: -0.28, col: awnCol });
  b.box('wood', 2.0, 0.7, 0.08, 0, 2.4, hd + 0.06);
  b.cyl('paint', 0.22, 0.22, 0.05, 0, 2.4, hd + 0.12, { rx: Math.PI / 2, col: signCol, seg: 16 });
  b.box('paint', 1.5, 0.06, 0.03, 0, 2.12, hd + 0.12, { col: 0x3d7a5b });
  b.lantern(-hw + 0.5, 2.5, hd + 0.4, 'paper');
  b.lantern(hw - 0.5, 2.5, hd + 0.4, 'paper');
  b.room({ name, lx: 0, lz: 0, hx: hw - 0.2, hz: hd - 0.2, lamp: [0, 2.3, 0], floorY: 0.5, group: 'Market street' });
  b.spot(name, 'Market street', 0, hd + 0.9, 0);
}

function onggi(b, hw, hd) {
  const cols = [0x5a4030, 0x6b4a33, 0x3f3328];
  for (let i = 0; i < 5; i++) jar(b, -1.8 + i * 0.9, SHELF1 + 0.04, -hd + 0.35, 0.55 + (i % 2) * 0.12, cols[i % 3]);
  for (let i = 0; i < 4; i++) jar(b, -1.5 + i * 1.0, SHELF2 + 0.04, -hd + 0.35, 0.42, cols[(i + 1) % 3]);
  jar(b, -hw + 0.7, 0.5, 0.2, 1.3, 0x5a4030);
  jar(b, hw - 0.7, 0.5, -0.4, 1.1, 0x6b4a33);
  for (let i = 0; i < 3; i++) b.lathe('onggi', bowlPts, -0.6 + i * 0.6, 1.4, hd - 1.2, { seg: 12 });
}

function riceCake(b, hw, hd) {
  b.box('wood', 2.2, 0.06, 0.9, -0.2, 1.43, hd - 1.2);
  const pal = [0xe9b8b0, 0xa8c88a, 0xf2e6c8];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    b.cyl('porcelain', 0.13, 0.13, 0.07, -1.0 + c * 0.55, 1.5, hd - 1.5 + r * 0.3, { col: pal[(r + c) % 3], seg: 14 });
  }
  b.cyl('wood', 0.36, 0.36, 0.34, 1.2, SHELF1 + 0.2, -hd + 0.35, { open: true, seg: 14 });
  b.cyl('wood', 0.38, 0.38, 0.04, 1.2, SHELF1 + 0.38, -hd + 0.35, { seg: 14 });
  for (let i = 0; i < 4; i++) b.cyl('porcelain', 0.12, 0.12, 0.06, -1.5 + i * 0.5, SHELF2 + 0.1, -hd + 0.35, { col: pal[i % 3], seg: 14 });
  b.sph('straw', 0.25, -hw + 0.8, 0.6, 0.5, { sy: 0.5 });
}

function hatShop(b, hw, hd) {
  for (let i = 0; i < 4; i++) {
    const x = -1.6 + i * 0.9;
    b.cyl('black', 0.42, 0.42, 0.03, x, SHELF1 + 0.02, -hd + 0.4, { seg: 16 });
    b.cyl('black', 0.2, 0.22, 0.2, x, SHELF1 + 0.14, -hd + 0.4, { seg: 14 });
  }
  for (let i = 0; i < 4; i++) {
    const x = -1.4 + i * 0.9;
    b.cyl('straw', 0.42, 0.42, 0.03, x, SHELF2 + 0.02, -hd + 0.4, { seg: 16 });
    b.cyl('straw', 0.2, 0.22, 0.2, x, SHELF2 + 0.14, -hd + 0.4, { seg: 14 });
  }
  for (let i = 0; i < 3; i++) b.cyl('straw', 0.3, 0.26, 0.36, -hw + 0.9 + i * 0.7, 0.68, 0.4, { open: true, seg: 12 });
  for (let i = 0; i < 2; i++) b.cyl('straw', 0.13, 0.13, 1.5, hw - 0.7, 0.66 + i * 0.26, -0.4 + i * 0.3, { rz: Math.PI / 2, seg: 10 });
  b.cyl('straw', 0.14, 0.14, 1.5, 0.8, 1.45, hd - 1.2, { rz: Math.PI / 2, seg: 10 });
}

function herbal(b, hw, hd) {
  const dz = -hd + 0.3;
  for (const y of [1.0, 1.5, 2.0]) for (let c = 0; c < 6; c++) {
    const x = -1.8 + c * 0.72;
    b.box('wood', 0.6, 0.38, 0.08, x, y, dz);
    b.sph('brass', 0.035, x, y, dz + 0.06, { seg: 6 });
  }
  // brass scale on the counter
  b.cyl('brass', 0.03, 0.03, 0.55, 1.2, 1.7, hd - 1.2, { seg: 6 });
  b.lathe('brass', [[0.001, 0], [0.2, 0.02], [0.22, 0.08], [0.14, 0.1], [0.001, 0.1]], 1.2, 1.7, hd - 1.2, { seg: 12 });
  // herb bundles and a mortar
  for (let i = 0; i < 3; i++) b.cyl('leaf', 0.1, 0.1, 0.6, -1.3 + i * 0.35, 1.7, hd - 1.2, { rz: 0.15, seg: 8 });
  b.lathe('porcelain', [[0.001, 0], [0.18, 0.02], [0.2, 0.16], [0.16, 0.2], [0.001, 0.2]], -1.9, 1.4, hd - 1.2, { seg: 12, col: 0x8a5a3a });
  jar(b, hw - 0.7, 0.5, -0.5, 0.9, 0x4a3a2a);
  jar(b, hw - 0.7, 0.5, 0.5, 0.8, 0x4a3a2a);
}

function fabric(b, hw, hd) {
  const cols = [0x9c3a2e, 0x3b5f7e, 0xc9a46a, 0x3d7a5b, 0xe6d6b0];
  for (let i = 0; i < 5; i++) {
    b.cyl('cloth', 0.15, 0.15, 1.5, -1.6 + i * 0.8, SHELF1 + 0.15, -hd + 0.35, { rz: Math.PI / 2, col: cols[i], seg: 10 });
  }
  for (let i = 0; i < 4; i++) {
    b.cyl('cloth', 0.15, 0.15, 1.5, -1.4 + i * 0.9, SHELF2 + 0.15, -hd + 0.35, { rz: Math.PI / 2, col: cols[(i + 2) % 5], seg: 10 });
  }
  jar(b, hw - 0.7, 0.5, 0.6, 1.2, 0x2f4a7a);
  b.box('cloth', 1.1, 0.04, 0.9, -0.2, 1.43, hd - 1.2, { col: 0x3b5f7e });
  for (let i = 0; i < 3; i++) b.box('cloth', 0.6, 0.04, 0.5, -0.8 + i * 0.6, 1.46 + i * 0.03, hd - 1.2, { col: cols[i + 1] });
}

function ironBrass(b, hw, hd) {
  b.box('iron', 0.7, 0.35, 0.35, -1.2, 1.58, hd - 1.2);
  b.box('iron', 0.4, 0.2, 0.3, -1.2, 1.36, hd - 1.2);
  for (let i = 0; i < 3; i++) b.lathe('brass', bowlPts, -0.4 + i * 0.5, 1.4, hd - 1.2, { seg: 12 });
  for (let i = 0; i < 3; i++) b.sph('brass', 0.2, -1.5 + i * 0.7, SHELF2 + 0.2, -hd + 0.4, { sy: 0.8, seg: 12 });
  for (let i = 0; i < 2; i++) b.sph('iron', 0.28, hw - 1.0 + i * 0.6, 0.78, -0.6, { seg: 12 });
  b.box('iron', 0.08, 0.3, 0.08, 1.6, 1.6, hd - 1.2);
  b.box('iron', 0.08, 0.08, 0.5, 1.6, 1.75, hd - 1.2);
}

function paper(b, hw, hd) {
  b.plane('scrollArt', 1.3, 1.9, 0, 1.55, -hd + 0.22);
  for (let i = 0; i < 4; i++) b.cyl('paper', 0.08, 0.08, 1.1, -1.4 + i * 0.4, SHELF1 + 0.1, -hd + 0.4, { rz: Math.PI / 2, seg: 8 });
  for (let i = 0; i < 2; i++) {
    jar(b, -1.2 + i * 0.5, SHELF2 + 0.02, -hd + 0.4, 0.4, 0x3f3328);
    b.cyl('black', 0.02, 0.02, 0.5, -1.2 + i * 0.5, SHELF2 + 0.45, -hd + 0.4, { seg: 6 });
  }
  b.box('stone', 0.5, 0.06, 0.35, 0.4, 1.43, hd - 1.2);
  b.box('paper', 0.6, 0.12, 0.45, -0.8, 1.45, hd - 1.2);
  b.box('paper', 0.56, 0.1, 0.42, -0.8, 1.55, hd - 1.2, { col: 0xf2e6c8 });
}

function grain(b, hw, hd) {
  for (const [x, z] of [[-1.8, -0.6], [-1.0, -0.6], [-1.6, 0.3]]) {
    b.box('cloth', 0.9, 0.6, 0.5, x, 0.8, z, { col: 0xd9c48a });
    b.solid(x, z, 0.45, 0.25);
  }
  b.cyl('wood', 0.5, 0.5, 0.8, hw - 1.0, 0.9, -0.3, { open: true, seg: 14 });
  b.cyl('straw', 0.48, 0.48, 0.06, hw - 1.0, 1.32, -0.3, { seg: 14, col: 0xd9c48a });
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4, r = 0.18 + (i % 5) * 0.05;
    b.sph('fruit', 0.07, -0.6 + Math.cos(a) * r, 1.5, hd - 1.2 + Math.sin(a) * r * 0.6, { seg: 6, col: 0xc8321e });
  }
  b.box('wood', 1.6, 0.06, 0.8, 0.2, 1.42, hd - 1.2);
  for (let i = 0; i < 3; i++) jar(b, 1.2 + i * 0.35, 1.44, hd - 1.2, 0.3, 0x5a4030);
  b.solid(hw - 1.0, -0.3, 0.5, 0.5);
}

function tavern(b, hw, hd) {
  const tables = [[-2.0, 0.4], [2.0, 0.4], [-2.0, -1.2], [2.0, -1.2]];
  for (const [x, z] of tables) {
    b.box('lacq', 1.4, 0.07, 0.9, x, 0.95, z);
    b.cyl('lacq', 0.04, 0.04, 0.9, x - 0.55, 0.45, z - 0.35, { seg: 8 });
    b.cyl('lacq', 0.04, 0.04, 0.9, x + 0.55, 0.45, z + 0.35, { seg: 8 });
    b.solid(x, z, 0.7, 0.45);
    jar(b, x - 0.3, 0.99, z, 0.5, 0xd9b77a);
    b.lathe('porcelain', bowlPts, x + 0.35, 1.0, z, { seg: 12 });
    for (const sx of [-0.45, 0.45]) b.cyl('wood', 0.2, 0.2, 0.42, x + sx, 0.5 + 0.21, z + 0.7, { seg: 10 });
  }
  b.box('cloth', 1.6, 0.9, 0.03, 0, 2.2, hd - 0.1, { col: 0x9c3a2e });
  b.cyl('fire', 0.09, 0.09, 0.02, 2.6, 2.3, -hd + 0.4, { seg: 8 });
  b.box('wood', 1.2, 0.06, 0.5, 0, SHELF2, -hd + 0.35);
  for (let i = 0; i < 4; i++) jar(b, -1.6 + i * 0.5, SHELF2 + 0.04, -hd + 0.35, 0.4, 0xd9b77a);
}

const SHOPS = [
  { x: -36, z: 44, yaw: 0, kind: onggi, name: 'Onggi pottery shop', signCol: 0x9c3a2e, awnCol: 0x9b8a6a },
  { x: -24, z: 44, yaw: 0, kind: riceCake, name: 'Rice cake shop', signCol: 0xc85a4a, awnCol: 0xc9a46a },
  { x: -12, z: 44, yaw: 0, kind: hatShop, name: 'Hat and straw shop', signCol: 0x3d7a5b, awnCol: 0xb9a878 },
  { x: 0, z: 44, yaw: 0, kind: herbal, name: 'Herbal medicine shop', signCol: 0x3b5f7e, awnCol: 0x8a9a6a },
  { x: -30, z: 76, yaw: Math.PI, kind: fabric, name: 'Fabric and dye shop', signCol: 0x2f4a7a, awnCol: 0xa8a090 },
  { x: -18, z: 76, yaw: Math.PI, kind: ironBrass, name: 'Ironsmith and brass shop', signCol: 0x7a6a4a, awnCol: 0x8a8a84 },
  { x: -6, z: 76, yaw: Math.PI, kind: paper, name: 'Paper and brush shop', signCol: 0x3f3328, awnCol: 0xd9c9a4 },
  { x: 6, z: 76, yaw: Math.PI, kind: grain, name: 'Grain and spice shop', signCol: 0xc8321e, awnCol: 0xc9a46a },
];

function sackStack(b, x, z) {
  b.box('cloth', 0.9, 0.6, 0.5, x, 0.8, z, { col: 0xd9c48a, rz: 0.03 });
  b.box('cloth', 0.9, 0.6, 0.5, x + 0.05, 1.4, z, { col: 0xc9b47a });
  b.solid(x, z, 0.45, 0.25);
}

function street(b) {
  b.push(0, 0, 0, 0);
  // paved street
  b.box('stone', 84, 0.06, 26, -4, 0.03, 60);
  // handcart
  b.push(6, 0, 58, 0.4);
  b.box('wood', 1.6, 0.1, 2.2, 0, 0.85, 0);
  for (const sx of [-0.85, 0.85]) b.cyl('wood', 0.6, 0.6, 0.12, sx, 0.6, 0, { rz: Math.PI / 2, seg: 14 });
  b.box('wood', 0.08, 0.08, 1.8, -0.7, 1.1, 0);
  b.box('wood', 0.08, 0.08, 1.8, 0.7, 1.1, 0);
  b.cyl('straw', 0.3, 0.26, 0.36, -0.3, 1.1, -0.4, { open: true, seg: 12 });
  b.cyl('straw', 0.3, 0.26, 0.36, 0.3, 1.1, -0.4, { open: true, seg: 12 });
  jar(b, 0, 0.95, 0.5, 0.8, 0x5a4030);
  b.solid(0, 0, 0.9, 1.2);
  b.pop();
  // barrels
  for (const [x, z] of [[-40.5, 58], [-40.5, 61], [-39.8, 59.5]]) {
    b.cyl('wood', 0.38, 0.32, 0.8, x, 0.4, z, { seg: 14 });
    b.cyl('iron', 0.39, 0.39, 0.05, x, 0.22, z, { seg: 14 });
    b.cyl('iron', 0.39, 0.39, 0.05, x, 0.6, z, { seg: 14 });
    b.solid(x, z, 0.4, 0.4);
  }
  // baskets and sacks along the street
  for (const [x, z] of [[-8, 66], [-7, 67], [18, 54], [20, 55]]) b.cyl('straw', 0.3, 0.26, 0.36, x, 0.18, z, { open: true, seg: 12 });
  sackStack(b, -22, 57); sackStack(b, 26, 66); sackStack(b, 28, 66);
  // lantern poles and cross wires
  for (const x of [-40, -28, -16, -4, 8, 20, 32]) {
    b.cyl('lacq', 0.07, 0.07, 3.2, x, 1.6, 47.2, { seg: 8 });
    b.cyl('lacq', 0.07, 0.07, 3.2, x, 1.6, 72.8, { seg: 8 });
    b.box('lacq', 0.08, 0.08, 26, x, 3.2, 60);
    b.lantern(x, 2.8, 60, 'paper');
    b.solid(x, 47.2, 0.07, 0.07);
    b.solid(x, 72.8, 0.07, 0.07);
  }
  b.pop();
}

export function buildMarket(b) {
  b.zone = 'market';
  street(b);
  for (const s of SHOPS) {
    b.push(s.x, 0, s.z, s.yaw);
    shopFrame(b, { w: 6, d: 5, signCol: s.signCol, awnCol: s.awnCol, name: s.name });
    s.kind(b, 3, 2.5);
    b.pop();
  }
  // jumak tavern, larger, north row
  b.push(12, 0, 44, 0);
  shopFrame(b, { w: 8, d: 6, signCol: 0x9c3a2e, awnCol: 0x9c3a2e, name: 'Jumak tavern' });
  tavern(b, 4, 3);
  b.pop();
}
