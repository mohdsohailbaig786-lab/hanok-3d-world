import * as THREE from 'three';
import { Reflector } from '/tmp/h4build/node_modules/three/examples/jsm/objects/Reflector.js';
import { Builder, initTextures, MAT, setEmissive, rng, fbm, clamp, TX, resolveSolids, gridGeo } from './core.js';
import {
  circles, POND, WATER_Y, instanced, terrainY, excluded, buildGround, pine, persimmon, blossomTree,
  mapleTree, willow, shrub, rock, bambooGrove, meadow, pondDetail, bridge, pavilion,
} from './world.js';
import { buildCompound } from './hanok.js';
import { buildMarket } from './market.js';
import { hamlet, temple, shrine, paddies, scatter, DISTRICT_SPOTS } from './districts.js';

const $ = (id) => document.getElementById(id);
const canvas = $('c');
const stage = $('stage');

function showNoGL() {
  $('loading').hidden = true;
  $('nogl').hidden = false;
  canvas.hidden = true;
}

const gl2 = (() => { try { return canvas.getContext('webgl2', { antialias: true }); } catch (e) { return null; } })();
if (!gl2) {
  showNoGL();
} else {
  setTimeout(() => init(gl2), 60);
}

function init(gl) {
  initTextures();
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcfdde3, 140, 430);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  camera.rotation.order = 'YXZ';

  // colour grading: the scene renders into a float target, then a grade pass writes the screen
  let rt = null;
  const gradeU = {
    tScene: { value: null }, uExp: { value: 1 }, uCon: { value: 1 }, uSat: { value: 1 }, uVig: { value: 0.12 },
    uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) },
  };
  const gradeMat = new THREE.ShaderMaterial({
    uniforms: gradeU, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tScene; uniform float uExp; uniform float uCon; uniform float uSat; uniform float uVig;
      uniform vec3 uLift; uniform vec3 uGain; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main(){
        vec3 c = texture2D(tScene, vUv).rgb * uExp;
        c = aces(c);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, uSat);
        c = (c - 0.5) * uCon + 0.5;
        c = clamp(c * uGain + uLift, 0.0, 1.0);
        vec2 q = vUv - 0.5;
        c *= 1.0 - uVig * dot(q, q) * 2.0;
        gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
      }`,
  });
  const gradeScene = new THREE.Scene();
  gradeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gradeMat));
  const gradeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function makeTarget(samples) {
    if (rt) rt.dispose();
    rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples });
    gradeU.tScene.value = rt.texture;
  }
  makeTarget(4);

  // ---------- world ----------
  const b = new Builder();
  buildGround(b);
  b.zone = 'pond';
  pondDetail(b);
  bridge(b);
  pavilion(b);
  b.zone = 'nature';
  // trees and stones sit on the local ground height
  const at = (x, z, fn, ...args) => {
    if (excluded(x, z) || Math.hypot(x, z) > 115) return;
    fn(b, x, z, ...args);
  };
  const pines = [[-95, -40], [-100, -80], [-75, -98], [-30, -105], [0, -100], [55, -95], [100, -50], [100, -10], [96, 30], [-100, 10], [-80, -5], [-60, 40]];
  pines.forEach(([x, z], i) => at(x, z, pine, 1.0 + (i % 3) * 0.15, 100 + i));
  const pers = [[-75, -45], [-12, -40], [-95, -82], [12, -96], [-88, 10]];
  pers.forEach(([x, z], i) => at(x, z, persimmon, 1.0, 200 + i));
  const blos = [[-5, -46], [-90, -34], [70, -80], [90, -50], [-95, -60], [30, 18]];
  blos.forEach(([x, z], i) => at(x, z, blossomTree, 1.0, 300 + i));
  const maples = [[30, -100], [-20, -108], [105, -20], [-102, -12], [60, -62]];
  maples.forEach(([x, z], i) => at(x, z, mapleTree, 1.0, 400 + i));
  at(14, -30, willow, 1.1, 501);
  at(66, -20, willow, 1.0, 502);
  at(70, -44, willow, 1.0, 503);
  const rr = rng(77);
  for (let i = 0; i < 70; i++) {
    const x = (rr() - 0.5) * 240, z = (rr() - 0.5) * 240;
    if (Math.hypot(x, z) < 22) continue;
    at(x, z, shrub, 0.8 + rr() * 0.8, 600 + i);
  }
  const rocks = [[-70, -20, 1.2], [-36, -40, 0.8], [8, -10, 1.0], [56, 12, 1.3], [-100, -4, 1.4], [100, -45, 1.0], [-26, 24, 0.9]];
  rocks.forEach(([x, z, s], i) => at(x, z, rock, s, 700 + i));
  bambooGrove(-140, -110, 40, 8, 11);
  bambooGrove(124, -124, 30, 7, 12);
  meadow(5200, 5);
  // wider valley: hamlet, temple, mountain shrine, rice paddies and scattered trees
  b.zone = 'compound';
  hamlet(b);
  temple(b);
  shrine(b);
  paddies(b);
  scatter(b);
  for (let i = 0; i < 4; i++) {
    const r = rng(60 + i);
    for (let k = 0; k < 40; k++) {
      const x = -230 + r() * 180, z = 40 + r() * 100;
      if (excluded(x, z)) continue;
      if (x > -220 && x < -90 && z > 30 && z < 130) continue;
      if (Math.hypot(x, z) < 110) continue;
      rock(b, x, z, 0.6 + r() * 0.8, 1300 + i * 50 + k);
    }
  }

  b.zone = 'compound';
  buildCompound(b);
  buildMarket(b);
  // extra jump spots
  b.spots.push({ name: 'Courtyard', group: 'Yard', x: -36, z: -72, yaw: 0 });
  b.spots.push({ name: 'Lotus pond and pavilion', group: 'Pond', x: 40, z: -68, yaw: Math.PI });
  b.spots.push({ name: 'Market street', group: 'Market street', x: -10, z: 60, yaw: 0 });
  b.spots.push({ name: 'Pond view from the willows', group: 'Pond', x: 6, z: -28, yaw: -Math.PI / 2 });
  for (const s of DISTRICT_SPOTS) b.spots.push(s);
  b.finalize(scene);
  for (const im of instanced) scene.add(im);
  const ROOMS = b.rooms, FLOORS = b.floors, SOLIDS = b.solids, LANTERNS = b.lanterns, SPOTS = b.spots;

  MAT('tile').side = THREE.DoubleSide;
  scene.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = 0.6; });

  // water
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2b5b5e, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.88, envMapIntensity: 1.2 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(POND.r, 48), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(POND.x, WATER_Y, POND.z);
  water.receiveShadow = true;
  scene.add(water);
  // planar reflection: the village and sky are mirrored in the pond
  const reflector = new Reflector(new THREE.CircleGeometry(POND.r, 48), {
    textureWidth: 768, textureHeight: 768, clipBias: 0.003, multisample: 0,
    shader: {
      name: 'pondWater',
      uniforms: {
        color: { value: new THREE.Color(0x2b5b5e) }, tDiffuse: { value: null }, textureMatrix: { value: null }, mixK: { value: 0.62 },
      },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; void main(){ vUv = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 color; uniform sampler2D tDiffuse; uniform float mixK; varying vec4 vUv; void main(){ vec4 r = texture2DProj(tDiffuse, vUv); gl_FragColor = vec4(mix(color, r.rgb, mixK), 1.0); }',
    },
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(POND.x, WATER_Y + 0.01, POND.z);
  reflector.visible = false;
  scene.add(reflector);

  // ---------- sky, mountains, clouds ----------
  const skyU = {
    top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
    sunCol: { value: new THREE.Color() }, stars: { value: 0 }, sunK: { value: 1 },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p; gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float stars; uniform float sunK; varying vec3 vDir;
      float hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vDir);
        float t = clamp(d.y * 1.6, 0.0, 1.0);
        vec3 c = mix(hor, top, pow(t, 0.6));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        c += sunCol * (pow(s, 600.0) * 2.0 + pow(s, 8.0) * 0.15) * sunK;
        if (stars > 0.0 && d.y > 0.0) {
          float r = hh(floor(d * 220.0));
          c += vec3(step(0.996, r) * smoothstep(0.0, 0.25, d.y) * stars);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false;
  scene.add(sky);

  const mtnFar = new THREE.MeshBasicMaterial({ color: 0x7d9a88, side: THREE.DoubleSide, fog: true });
  const mtnNear = new THREE.MeshBasicMaterial({ color: 0x8aa496, side: THREE.DoubleSide, fog: true });
  function ring(R, base, amp, seed, mat) {
    const N = 96, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; pos.push(Math.cos(a) * R, -6, Math.sin(a) * R); }
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, cx = Math.cos(a), sz = Math.sin(a);
      const h = base + amp * Math.pow(fbm(cx * 1.6 + seed, sz * 1.6 - seed, 4), 1.4);
      pos.push(cx * R, h, sz * R);
    }
    for (let i = 0; i < N; i++) {
      const a0 = i, a1 = i + 1, t0 = N + 1 + i, t1 = N + 2 + i;
      idx.push(a0, t0, a1, a1, t0, t1);
    }
    const m = new THREE.Mesh(gridGeo(pos, idx), mat);
    m.frustumCulled = false;
    scene.add(m);
  }
  ring(330, 14, 110, 3.1, mtnFar);
  ring(285, 6, 58, -2.4, mtnNear);

  const clouds = [];
  const cr = rng(9);
  for (let i = 0; i < 14; i++) {
    const mat = new THREE.SpriteMaterial({ map: TX.cloud, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
    const s = new THREE.Sprite(mat);
    const a = cr() * 6.283, d = 200 + cr() * 120;
    s.position.set(Math.cos(a) * d, 90 + cr() * 50, Math.sin(a) * d);
    s.scale.set(90 + cr() * 70, 36 + cr() * 20, 1);
    scene.add(s);
    clouds.push(s);
  }

  // ---------- petals and fireflies ----------
  const PET = 500;
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xf4bfcc, roughness: 0.6, side: THREE.DoubleSide });
  const petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.14, 0.1), petalMat, PET);
  petals.frustumCulled = false;
  petals.castShadow = false;
  const pd = new Float32Array(PET * 4);
  const pr = rng(21);
  for (let i = 0; i < PET; i++) { pd[i * 4] = pr() * 60; pd[i * 4 + 1] = pr() * 60; pd[i * 4 + 2] = pr() * 12; pd[i * 4 + 3] = pr() * 6.28; }
  scene.add(petals);
  const dummy = new THREE.Object3D();

  const FLY = 90;
  const flyPos = new Float32Array(FLY * 3);
  const fr = rng(31);
  for (let i = 0; i < FLY; i++) { flyPos[i * 3] = fr() * 70; flyPos[i * 3 + 1] = 0.6 + fr() * 3; flyPos[i * 3 + 2] = fr() * 70; }
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  const flyMat = new THREE.PointsMaterial({ color: 0xe8ff8a, size: 0.3, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const flies = new THREE.Points(flyGeo, flyMat);
  flies.frustumCulled = false;
  scene.add(flies);

  const water2 = water; // keep reference for clarity

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xbfd8ea, 0x6b5a40, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const pool = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.PointLight(0xffb36a, 0, 14, 2);
    scene.add(p);
    pool.push(p);
  }

  // ---------- time of day ----------
  const PRESETS = {
    day: { sun: [0.45, 0.8, 0.35], sunI: 2.6, sunCol: 0xfff1dc, hemiI: 1.0, hemiSky: 0xbfd8ea, hemiGnd: 0x6b5a40, top: 0x5b8fc4, hor: 0xd9e6ee, fog: 0xcfdde3, mtn: 0x7d9a88, exp: 1.0, lan: 0, stars: 0, sunK: 1 },
    golden: { sun: [-0.75, 0.28, 0.45], sunI: 2.4, sunCol: 0xffb070, hemiI: 0.9, hemiSky: 0xf0c8a0, hemiGnd: 0x5a4030, top: 0x4a6c9a, hor: 0xf2a870, fog: 0xe6b08a, mtn: 0x8a7560, exp: 1.05, lan: 0.35, stars: 0, sunK: 1 },
    night: { sun: [-0.35, 0.55, -0.6], sunI: 0.35, sunCol: 0x9fb8ff, hemiI: 0.32, hemiSky: 0x2a3c66, hemiGnd: 0x1a1a20, top: 0x050a1a, hor: 0x17243a, fog: 0x14203a, mtn: 0x1a2430, exp: 0.95, lan: 1, stars: 1, sunK: 0.25 },
  };
  const C = (v) => new THREE.Color(v);
  const S = {
    sun: new THREE.Vector3(0.45, 0.8, 0.35), sunCol: C(0xfff1dc), sunI: 2.6, hemiSky: C(0xbfd8ea), hemiGnd: C(0x6b5a40), hemiI: 1,
    top: C(0x5b8fc4), hor: C(0xd9e6ee), fog: C(0xcfdde3), mtn: C(0x7d9a88), exp: 1, lan: 0, stars: 0, sunK: 1,
  };
  let TG = null; // target
  let mode = 'day';
  let envDirty = true, envSetAt = 0;
  function setPreset(name) {
    const p = PRESETS[name];
    mode = name;
    TG = {
      sun: new THREE.Vector3(...p.sun).normalize(), sunCol: C(p.sunCol), sunI: p.sunI, hemiSky: C(p.hemiSky), hemiGnd: C(p.hemiGnd), hemiI: p.hemiI,
      top: C(p.top), hor: C(p.hor), fog: C(p.fog), mtn: C(p.mtn), exp: p.exp, lan: p.lan, stars: p.stars, sunK: p.sunK,
    };
    envDirty = true;
    envSetAt = performance.now();
    document.querySelectorAll('[data-tod]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.tod === name)));
  }
  setPreset('day');
  for (const k of ['sun', 'sunCol', 'hemiSky', 'hemiGnd', 'top', 'hor', 'fog', 'mtn']) {
    if (S[k].isVector3) S[k].copy(TG.sun); else S[k].copy(TG[k]);
  }
  S.sunI = TG.sunI; S.hemiI = TG.hemiI; S.exp = TG.exp; S.lan = TG.lan; S.stars = TG.stars; S.sunK = TG.sunK;

  // environment map from the sky, used for reflections and bounce light
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), sky.material));
  let envRT = null;
  function refreshEnv() {
    const rt = pmrem.fromScene(envScene, 0, 1, 1000);
    if (envRT) envRT.dispose();
    envRT = rt;
    scene.environment = rt.texture;
  }
  refreshEnv();
  envDirty = false;

  // ---------- player and camera ----------
  const P = { x: -33, y: 0, z: -30, yaw: 0, pitch: -0.1 };
  const O = { theta: 0.7, phi: 1.0, r: 110, tx: -5, tz: -30, idle: 0 };
  let viewMode = 'walk';
  const keys = new Set();
  const joy = { x: 0, y: 0 };
  const BOUND = 430;

  function floorAt(x, z) {
    let f = terrainY(x, z);
    for (const r of FLOORS) {
      const dx = x - r.x, dz = z - r.z, c = Math.cos(r.yaw), s = Math.sin(r.yaw);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) <= r.hx && Math.abs(lz) <= r.hz && r.y > f) f = r.y;
    }
    return f;
  }
  function roomAt(x, z) {
    for (const r of ROOMS) {
      const dx = x - r.x, dz = z - r.z, c = Math.cos(r.yaw), s = Math.sin(r.yaw);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) <= r.hx && Math.abs(lz) <= r.hz) return r;
    }
    return null;
  }
  function moveWalk(dt) {
    let fwd = 0, str = 0, turn = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) str += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) str -= 1;
    if (keys.has('KeyQ')) turn += 1;
    if (keys.has('KeyE')) turn -= 1;
    fwd -= joy.y; str += joy.x;
    P.yaw += turn * 1.6 * dt;
    const mag = Math.hypot(fwd, str);
    if (mag > 0.01) {
      const k = Math.min(1, mag) / mag;
      const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
      const sp = 3.4 * dt;
      const nx = P.x + (fx * fwd + rx * str) * k * sp;
      const nz = P.z + (fz * fwd + rz * str) * k * sp;
      let [x2, z2] = resolveSolids(SOLIDS, nx, nz, 0.35);
      for (let it = 0; it < 2; it++) {
        for (const c of circles) {
          if (c.pond && P.y > 0.2) continue;
          const dx = x2 - c.x, dz = z2 - c.z, d = Math.hypot(dx, dz), min = c.r + 0.35;
          if (d < min && d > 1e-4) { x2 = c.x + (dx / d) * min; z2 = c.z + (dz / d) * min; }
        }
      }
      P.x = clamp(x2, -BOUND, BOUND);
      P.z = clamp(z2, -BOUND, BOUND);
    }
    const target = floorAt(P.x, P.z);
    P.y += (target - P.y) * Math.min(1, dt * 10);
  }

  function setView(v) {
    viewMode = v;
    if (v === 'orbit') { O.tx = P.x; O.tz = P.z; O.r = 150; O.idle = 0; }
    $('btnWalk').setAttribute('aria-pressed', String(v === 'walk'));
    $('btnOver').setAttribute('aria-pressed', String(v === 'orbit'));
    $('joy').hidden = v !== 'walk';
    $('hint').textContent = v === 'walk'
      ? 'Walk with W A S D or the stick. Drag to look. Walk through a door to go inside.'
      : 'Drag to turn the view. Scroll to zoom. Tap Walk to go into the village.';
  }
  $('btnWalk').addEventListener('click', () => setView('walk'));
  $('btnOver').addEventListener('click', () => setView('orbit'));
  setView('walk');

  // ---------- input ----------
  window.addEventListener('keydown', (e) => { keys.add(e.code); });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });
  window.addEventListener('blur', () => keys.clear());

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
    O.idle = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (viewMode === 'walk') {
      P.yaw -= dx * 0.005;
      P.pitch = clamp(P.pitch - dy * 0.004, -1.2, 0.9);
    } else {
      O.theta -= dx * 0.006;
      O.phi = clamp(O.phi - dy * 0.004, 0.2, 1.45);
      O.idle = 0;
    }
  });
  const endDrag = () => { drag = null; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => {
    if (viewMode !== 'orbit') return;
    e.preventDefault();
    O.r = clamp(O.r * (1 + e.deltaY * 0.0012), 60, 380);
    O.idle = 0;
  }, { passive: false });

  // on-screen joystick
  const joyBase = $('joy'), knob = $('knob');
  let joyId = null;
  const joyMove = (e) => {
    const r = joyBase.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = r.width * 0.36, d = Math.hypot(dx, dy);
    if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.x = dx / max; joy.y = dy / max;
  };
  joyBase.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joyBase.setPointerCapture(e.pointerId); joyMove(e); });
  joyBase.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
  const joyEnd = (e) => { if (e.pointerId !== joyId) return; joyId = null; joy.x = 0; joy.y = 0; knob.style.transform = 'translate(0px, 0px)'; };
  joyBase.addEventListener('pointerup', joyEnd);
  joyBase.addEventListener('pointercancel', joyEnd);

  // ---------- places menu ----------
  const groups = new Map();
  for (const s of SPOTS) {
    if (!groups.has(s.group)) groups.set(s.group, []);
    groups.get(s.group).push(s);
  }
  const list = $('placeList');
  for (const [g, items] of groups) {
    const h = document.createElement('div');
    h.className = 'pgroup';
    h.textContent = g;
    list.appendChild(h);
    for (const s of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pbtn';
      btn.textContent = s.name;
      btn.addEventListener('click', () => {
        P.x = s.x; P.z = s.z; P.yaw = s.yaw; P.pitch = -0.1;
        P.y = floorAt(s.x, s.z);
        setView('walk');
        $('places').hidden = true;
        $('btnPlaces').setAttribute('aria-expanded', 'false');
      });
      list.appendChild(btn);
    }
  }
  $('btnPlaces').addEventListener('click', () => {
    const open = $('places').hidden;
    $('places').hidden = !open;
    $('btnPlaces').setAttribute('aria-expanded', String(open));
  });
  $('placesClose').addEventListener('click', () => { $('places').hidden = true; $('btnPlaces').setAttribute('aria-expanded', 'false'); });

  // ---------- time buttons ----------
  document.querySelectorAll('[data-tod]').forEach((el) => el.addEventListener('click', () => setPreset(el.dataset.tod)));

  // ---------- quality ----------
  const RAIN = 1200;
  const QUAL = {
    low: { pr: 1, shadow: 1024, petals: 120, flies: 30, rain: 300, refl: false, msaa: 0 },
    medium: { pr: 1.5, shadow: 1024, petals: 300, flies: 60, rain: 700, refl: true, msaa: 0 },
    high: { pr: 2, shadow: 2048, petals: PET, flies: FLY, rain: RAIN, refl: true, msaa: 4 },
  };
  const DOWN = { high: 'medium', medium: 'low' };
  const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 700;
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  let quality = mobile ? 'low' : (weak ? 'medium' : 'high');
  let autoDone = quality === 'low';
  function setQuality(q) {
    quality = q;
    const Qs = QUAL[q];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Qs.pr));
    if (sun.shadow.mapSize.x !== Qs.shadow) {
      sun.shadow.mapSize.set(Qs.shadow, Qs.shadow);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    reflector.visible = Qs.refl;
    water.visible = !Qs.refl;
    makeTarget(Qs.msaa);
    document.querySelectorAll('[data-q]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.q === q)));
    resize();
  }
  document.querySelectorAll('[data-q]').forEach((el) => el.addEventListener('click', () => { autoDone = true; setQuality(el.dataset.q); }));
  setQuality(quality);

  // ---------- colour grading ----------
  const GRADES = {
    natural: { exp: 1.0, con: 1.0, sat: 1.0, lift: [0, 0, 0], gain: [1, 1, 1], vig: 0.12 },
    warm: { exp: 1.04, con: 1.08, sat: 0.92, lift: [0.025, 0.012, -0.01], gain: [1.05, 1.0, 0.9], vig: 0.3 },
    moon: { exp: 0.96, con: 1.06, sat: 0.78, lift: [-0.004, 0.008, 0.03], gain: [0.9, 0.98, 1.12], vig: 0.36 },
    drama: { exp: 1.0, con: 1.28, sat: 1.12, lift: [0, 0, 0], gain: [1.02, 0.97, 0.92], vig: 0.5 },
  };
  let grade = 'natural';
  function setGrade(name) {
    grade = name;
    const g = GRADES[name];
    gradeU.uCon.value = g.con; gradeU.uSat.value = g.sat; gradeU.uVig.value = g.vig;
    gradeU.uLift.value.set(...g.lift); gradeU.uGain.value.set(...g.gain);
    document.querySelectorAll('[data-grade]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.grade === name)));
  }
  document.querySelectorAll('[data-grade]').forEach((el) => el.addEventListener('click', () => setGrade(el.dataset.grade)));
  setGrade('natural');

  // ---------- rain (toggle) ----------
  const rainBase = new Float32Array(RAIN * 3);
  const rainR = rng(55);
  for (let i = 0; i < RAIN; i++) { rainBase[i * 3] = rainR() * 60; rainBase[i * 3 + 1] = rainR() * 24; rainBase[i * 3 + 2] = rainR() * 60; }
  const rainPos = new Float32Array(RAIN * 6);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xcfdde8, transparent: true, opacity: 0.38, depthWrite: false }));
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  let rainOn = false, rainK = 0;
  $('btnRain').addEventListener('click', () => {
    rainOn = !rainOn;
    $('btnRain').textContent = 'Rain: ' + (rainOn ? 'on' : 'off');
    $('btnRain').setAttribute('aria-pressed', String(rainOn));
  });

  // ---------- sound (created on first tap, off by default) ----------
  let actx = null, master = null, soundOn = false;
  function cricket() {
    const t = actx.currentTime;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine';
    o.frequency.value = 4000 + Math.random() * 600;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.02, t + 0.005);
    g.gain.linearRampToValueAtTime(0, t + 0.06);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.07);
  }
  function ensureAudio() {
    if (actx) return;
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain();
    master.gain.value = 0;
    master.connect(actx.destination);
    const buf = actx.createBuffer(1, actx.sampleRate * 3, actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const wsrc = actx.createBufferSource();
    wsrc.buffer = buf; wsrc.loop = true;
    const bp = actx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 0.6;
    const wg = actx.createGain();
    wg.gain.value = 0.18;
    wsrc.connect(bp).connect(wg).connect(master);
    wsrc.start();
    const lfo = actx.createOscillator(), lg = actx.createGain();
    lfo.frequency.value = 0.08; lg.gain.value = 0.08;
    lfo.connect(lg).connect(wg.gain);
    lfo.start();
    const wsrc2 = actx.createBufferSource();
    wsrc2.buffer = buf; wsrc2.loop = true;
    const lp = actx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900;
    const wg2 = actx.createGain();
    wg2.gain.value = 0.05;
    wsrc2.connect(lp).connect(wg2).connect(master);
    wsrc2.start();
    setInterval(() => {
      if (!soundOn || S.stars < 0.5) return;
      if (Math.random() < 0.55) cricket();
    }, 420);
  }
  $('btnSound').addEventListener('click', () => {
    ensureAudio();
    soundOn = !soundOn;
    if (actx.state === 'suspended') actx.resume();
    master.gain.setTargetAtTime(soundOn ? 0.5 : 0, actx.currentTime, 0.25);
    $('btnSound').textContent = 'Sound: ' + (soundOn ? 'on' : 'off');
    $('btnSound').setAttribute('aria-pressed', String(soundOn));
  });

  // ---------- intro ----------
  $('introGo').addEventListener('click', () => { $('intro').hidden = true; });

  // ---------- sizing ----------
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    const pr = renderer.getPixelRatio();
    rt.setSize(Math.max(1, Math.floor(w * pr)), Math.max(1, Math.floor(h * pr)));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  // ---------- frame loop ----------
  const cen = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const sunDir = new THREE.Vector3();
  const tmpC = new THREE.Color();
  const tmpG = new THREE.Color();
  let last = performance.now(), T = 0;
  let fpsN = 0, fpsStart = 0;
  let overviewIdle = 0;

  function update(now, dt) {
    T += dt;
    // time of day easing
    const k = 1 - Math.exp(-dt * 2.2);
    S.sun.lerp(TG.sun, k);
    S.sunCol.lerp(TG.sunCol, k);
    S.hemiSky.lerp(TG.hemiSky, k);
    S.hemiGnd.lerp(TG.hemiGnd, k);
    S.top.lerp(TG.top, k);
    S.hor.lerp(TG.hor, k);
    S.fog.lerp(TG.fog, k);
    S.mtn.lerp(TG.mtn, k);
    S.sunI += (TG.sunI - S.sunI) * k;
    S.hemiI += (TG.hemiI - S.hemiI) * k;
    S.exp += (TG.exp - S.exp) * k;
    S.lan += (TG.lan - S.lan) * k;
    S.stars += (TG.stars - S.stars) * k;
    S.sunK += (TG.sunK - S.sunK) * k;
    if (envDirty && now - envSetAt > 1400) { refreshEnv(); envDirty = false; }

    if (viewMode === 'walk') {
      moveWalk(dt);
      cen.set(P.x, P.y, P.z);
    } else {
      overviewIdle += dt;
      if (overviewIdle > 3 && drag === null) O.theta += dt * 0.05;
      cen.set(O.tx, 0, O.tz);
    }

    // lights
    sunDir.copy(S.sun).normalize();
    sun.color.copy(S.sunCol);
    sun.intensity = S.sunI;
    sun.position.copy(cen).addScaledVector(sunDir, 70);
    sun.target.position.copy(cen);
    sun.target.updateMatrixWorld();
    hemi.color.copy(S.hemiSky);
    hemi.groundColor.copy(S.hemiGnd);
    hemi.intensity = S.hemiI;
    rainK += ((rainOn ? 1 : 0) - rainK) * k;
    scene.fog.color.copy(S.fog).lerp(tmpG.set(0x8c979c), 0.5 * rainK);
    scene.fog.near = 140 - 90 * rainK;
    scene.fog.far = 430 - 260 * rainK;
    gradeU.uExp.value = S.exp * GRADES[grade].exp;
    gradeU.uCon.value = GRADES[grade].con;
    reflector.material.uniforms.color.value.copy(tmpC.set(0x2b5b5e).lerp(S.hor, 0.04));
    skyU.top.value.copy(S.top);
    skyU.hor.value.copy(S.hor);
    skyU.sunDir.value.copy(sunDir);
    skyU.sunCol.value.copy(S.sunCol);
    skyU.stars.value = S.stars;
    skyU.sunK.value = S.sunK;
    sky.position.copy(camera.position);
    mtnFar.color.copy(S.mtn);
    mtnNear.color.copy(S.mtn).multiplyScalar(1.15);
    setEmissive('paper', S.lan * 0.9);
    setEmissive('hanji', 0.04 + S.lan * 0.7);
    flyMat.opacity = S.lan * 0.85;

    // lamp in the room the player stands in, nearest lanterns at night
    const room = viewMode === 'walk' ? roomAt(P.x, P.z) : null;
    const lamp = pool[0];
    if (room) {
      lamp.position.set(room.lamp[0], room.lamp[1], room.lamp[2]);
      lamp.color.setHex(0xffc27a);
      lamp.intensity = 1.6;
    } else {
      lamp.intensity = 0;
    }
    if (S.lan > 0.05) {
      const near = [];
      for (const l of LANTERNS) {
        const d = (l.x - cen.x) ** 2 + (l.z - cen.z) ** 2;
        if (d < 22 * 22) near.push([d, l]);
      }
      near.sort((p, q) => p[0] - q[0]);
      for (let i = 1; i < 3; i++) {
        const p = pool[i];
        if (near[i - 1]) {
          const l = near[i - 1][1];
          p.position.set(l.x, l.y, l.z);
          p.intensity = 2.2 * S.lan;
        } else p.intensity = 0;
      }
    } else {
      pool[1].intensity = 0;
      pool[2].intensity = 0;
    }

    // camera
    if (viewMode === 'walk') {
      camPos.set(P.x, P.y + 1.6, P.z);
      camera.position.copy(camPos);
      camera.rotation.set(P.pitch, P.yaw, 0);
    } else {
      const sp = Math.sin(O.phi), cp = Math.cos(O.phi);
      camera.position.set(O.tx + O.r * sp * Math.sin(O.theta), O.r * cp + 2, O.tz + O.r * sp * Math.cos(O.theta));
      camera.lookAt(O.tx, 2, O.tz);
    }

    // clouds drift
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.position.x += dt * 0.6;
      if (c.position.x > 420) c.position.x -= 840;
      c.material.color.copy(S.hor).lerp(new THREE.Color(0xffffff), 0.5);
      c.material.opacity = 0.55 - S.stars * 0.3;
    }

    // petals falling around the viewer
    const Qs = QUAL[quality];
    petals.count = Qs.petals;
    const m = (a, n) => ((a % n) + n) % n;
    for (let i = 0; i < Qs.petals; i++) {
      const ph = pd[i * 4 + 3];
      const x = cen.x - 30 + m(pd[i * 4] + T * 0.35 + Math.sin(T * 0.7 + ph) * 1.2, 60);
      const z = cen.z - 30 + m(pd[i * 4 + 1] + T * 0.2 + Math.cos(T * 0.5 + ph) * 1.2, 60);
      const y = 0.2 + m(pd[i * 4 + 2] - T * 0.7, 12);
      dummy.position.set(x, y, z);
      dummy.rotation.set(T * 0.8 + ph, T * 0.5 + ph, ph);
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;

    // rain streaks around the viewer
    rain.visible = rainK > 0.02;
    if (rain.visible) {
      const n = Qs.rain;
      rainGeo.setDrawRange(0, n * 2);
      for (let i = 0; i < n; i++) {
        const x = cen.x - 30 + m(rainBase[i * 3], 60);
        const z = cen.z - 30 + m(rainBase[i * 3 + 2], 60);
        const y = m(rainBase[i * 3 + 1] - T * 22, 24);
        rainPos[i * 6] = x; rainPos[i * 6 + 1] = y; rainPos[i * 6 + 2] = z;
        rainPos[i * 6 + 3] = x - 0.08; rainPos[i * 6 + 4] = y - 0.7; rainPos[i * 6 + 5] = z;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // fireflies (only visible at night)
    flies.visible = S.lan > 0.05;
    flyGeo.setDrawRange(0, Qs.flies);
    if (flies.visible) {
      for (let i = 0; i < FLY; i++) {
        const ph = i * 1.7;
        flyPos[i * 3] = cen.x - 30 + m(i * 7.3 + Math.sin(T * 0.3 + ph) * 3 + T * 0.1, 60);
        flyPos[i * 3 + 1] = 0.8 + 2.2 * (0.5 + 0.5 * Math.sin(T * 0.6 + ph));
        flyPos[i * 3 + 2] = cen.z - 30 + m(i * 5.1 + Math.cos(T * 0.25 + ph) * 3 + T * 0.08, 60);
      }
      flyGeo.attributes.position.needsUpdate = true;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(now, dt);
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(gradeScene, gradeCam);
    // automatic quality check: step down one level if the frame rate is low
    if (!autoDone) {
      if (!fpsStart) fpsStart = now;
      fpsN++;
      if (now - fpsStart > 5000) {
        const fps = fpsN / ((now - fpsStart) / 1000);
        if (fps < 26 && DOWN[quality]) { setQuality(DOWN[quality]); fpsStart = 0; fpsN = 0; } else autoDone = true;
      }
    }
  }
  requestAnimationFrame((t0) => {
    last = t0;
    frame(t0);
    $('loading').hidden = true;
  });

}
