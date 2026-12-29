import { rng } from './core.js';
import { house, roofSurf } from './hanok.js';
import {
  HAMLET, TEMPLE, FARM, PADDY, PEAK, excluded, terrainY,
  pine, persimmon, blossomTree, mapleTree, shrub, rock, stoneLantern, jar,
} from './world.js';

// Eastern hamlet: 16 hanoks on a grid, each with two rooms.
const KINDS = ['hall', 'bedroom', 'storage', 'study', 'kitchen', 'hall'];
export function hamlet(b) {
  b.zone = 'compound';
  let n = 0;
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 4; i++) {
      const x = 86 + i * 34, z = 40 + j * 30;
      const w = 8 + ((i + j) % 2) * 2;
      const k1 = KINDS[(i + j) % KINDS.length], k2 = KINDS[(i * 2 + j + 1) % KINDS.length];
      house(b, {
        x, z, yaw: 0, w, d: 6, eave: 2.7, ridge: 4.6, over: 1.8, veranda: 1.6,
        px: [-w / 2, w / 2, 0], parts: [0], rooms: [{ name: 'Room', furn: k1 }, { name: 'Hall', furn: k2 }],
        group: 'Hamlet house ' + (++n),
      });
    }
  }
  // lanes: lanterns and jars between the houses
  for (const [x, z] of [[103, 56], [137, 86], [171, 116], [103, 116], [171, 56]]) {
    stoneLantern(b, x, z);
    b.solid(x, z, 0.3, 0.3);
  }
  for (const [x, z] of [[100, 73], [134, 103], [168, 73]]) {
    jar(b, x, terrainY(x, z), z, 1.0, 0x5a4030);
    b.solid(x, z, 0.4, 0.4);
  }
}

// Temple on the foot of the mountain: a prayer hall, a stone stupa and a stone path up to the shrine.
export function temple(b) {
  b.zone = 'compound';
  const cx = -200, cz = -184;
  b.box('stone', 24, 0.8, 18, cx, 0.4, cz);
  house(b, {
    x: cx, z: cz, yaw: 0, w: 14, d: 8, eave: 3.4, ridge: 6.0, over: 2.2, veranda: 2.5,
    px: [-7, 7, 0], parts: [0],
    rooms: [{ name: 'Prayer hall', furn: 'hall' }, { name: 'Monk room', furn: 'study' }],
    group: 'Temple',
  });
  // stone stupa in the front yard
  const sx = cx + 12, sz = cz - 7;
  b.cyl('stone', 1.5, 1.7, 0.5, sx, 0.25, sz, { seg: 12 });
  b.cyl('stone', 1.0, 1.2, 0.9, sx, 0.95, sz, { seg: 12 });
  b.cyl('stone', 0.7, 0.9, 0.7, sx, 1.75, sz, { seg: 12 });
  b.cone('tile', 0.9, 0.8, sx, 2.5, sz, { seg: 12 });
  b.solid(sx, sz, 1.5, 1.5);
  b.spot('Temple hall', 'Temple', cx, cz + 16, 0);
  // stone path up the hill to the shrine
  const steps = 22;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const x = cx + (PEAK.x - cx) * t + Math.sin(i * 1.7) * 1.2;
    const z = cz + (PEAK.z - cz) * t;
    b.box('stone', 1.8, 0.25, 1.1, x, terrainY(x, z) + 0.12, z, { ry: i * 0.3 });
  }
}

// Mountain shrine on the flat crown of the hill.
export function shrine(b) {
  b.zone = 'compound';
  b.push(PEAK.x, PEAK.h, PEAK.z, 0);
  b.box('stone', 6.4, 0.6, 6.4, 0, 0.3, 0);
  for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) b.box('lacq', 0.35, 2.8, 0.35, x, 2.0, z);
  b.box('plaster', 4.0, 0.3, 0.3, 0, 2.5, -2.2);
  roofSurf(b, { w: 5.8, zc: 0, hd: 2.9, eave: 4.4, ridge: 5.7, over: 0.9, lift: 0.4, mat: 'tile' });
  b.floorRect(0, 0, 2.6, 2.6, PEAK.h + 0.62);
  b.solid(0, 0, 3.2, 3.2);
  stoneLantern(b, 3.8, 3.8);
  b.spot('Mountain shrine', 'Mountain', 0, 4.5, 0);
  b.pop();
}

// Rice paddies: rows of flooded plots with rice plants, and a small farmhouse.
export function paddies(b) {
  b.zone = 'nature';
  const x0 = PADDY.x0 + 5, z0 = PADDY.z0 + 8;
  for (let zi = 0; zi < 6; zi++) {
    for (let xi = 0; xi < 9; xi++) {
      const x = x0 + xi * 10.5, z = z0 + zi * 14;
      b.plane('stone', 9.4, 10.5, x, 0.23, z, { rx: -Math.PI / 2, col: 0x5f8f8c });
      for (let i = 0; i < 6; i++) {
        for (let k = 0; k < 6; k++) {
          const px = x - 3.7 + i * 1.5, pz = z - 4.4 + k * 1.75;
          b.cone('straw', 0.12, 0.55, px, 0.45, pz, { seg: 4, col: 0x9fae52 });
        }
      }
    }
  }
  house(b, {
    x: FARM.x0 + 18, z: 15, yaw: 0, w: 8, d: 6, eave: 2.6, ridge: 4.2, over: 1.6, veranda: 1.4,
    px: [-4, 4, 0], parts: [0], rooms: [{ name: 'Storage', furn: 'storage' }, { name: 'Kitchen', furn: 'kitchen' }],
    group: 'Farmhouse',
  });
  b.spot('Rice fields', 'Rice fields', -150, 60, 0);
  b.spot('Farmhouse', 'Rice fields', -150, 12, Math.PI);
}

// Scattered trees and rocks across the wider valley and hills.
export function scatter(b) {
  b.zone = 'nature';
  const r = rng(404);
  const kinds = [pine, pine, persimmon, blossomTree, mapleTree, shrub, shrub, rock];
  let placed = 0;
  for (let i = 0; placed < 150 && i < 2000; i++) {
    const a = r() * 6.283, d = 110 + Math.sqrt(r()) * 150;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x) > 270 || Math.abs(z) > 270) continue;
    if (excluded(x, z)) continue;
    const k = kinds[Math.floor(r() * kinds.length)];
    if (k === rock) rock(b, x, z, 0.8 + r() * 1.2, 900 + i);
    else k(b, x, z, 0.9 + r() * 0.4, 1000 + i);
    placed++;
  }
  return placed;
}

// Spots for the Places menu.
export const DISTRICT_SPOTS = [
  { name: 'Hamlet lane', group: 'Hamlet', x: 103, z: 76, yaw: Math.PI / 2 },
  { name: 'Hamlet house 1', group: 'Hamlet', x: 86, z: 52, yaw: Math.PI },
  { name: 'Hamlet house 16', group: 'Hamlet', x: 188, z: 142, yaw: Math.PI },
  { name: 'Temple gate', group: 'Temple', x: -200, z: -158, yaw: 0 },
  { name: 'Mountain path', group: 'Mountain', x: -207, z: -226, yaw: -Math.PI / 4 },
  { name: 'Mountain shrine', group: 'Mountain', x: -215, z: -256, yaw: 0 },
  { name: 'Rice field edge', group: 'Rice fields', x: -150, z: 28, yaw: Math.PI },
];
