import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, statSync } from 'node:fs';

const root = '/workspace/agent/hanok-world-4';
const esbuild = '/tmp/h4build/node_modules/.bin/esbuild';
const out = execFileSync(esbuild, [
  `${root}/src/app.js`,
  '--bundle', '--minify', '--format=iife', '--target=es2019',
  '--alias:three=/tmp/h4build/node_modules/three/build/three.module.js',
  '--log-level=warning',
], { cwd: '/tmp/h4build', maxBuffer: 64 * 1024 * 1024 }).toString();

const html = readFileSync(`${root}/src/index.html`, 'utf8');
if (!html.includes('/*__JS__*/')) throw new Error('placeholder missing');
const js = out.replace(/<\/script/gi, '<\\/script');
const page = html.replace('/*__JS__*/', () => js);
writeFileSync(`${root}/hanok-3d-world.html`, page);
const checks = {
  scriptEnd: /<\/script/i.test(js),
  dataUri: page.includes('data:image'),
  external: /https?:\/\/(?!www\.w3\.org)/.test(page),
};
console.log(JSON.stringify({ bytes: statSync(`${root}/hanok-3d-world.html`).size, ...checks }));
