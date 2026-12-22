// Palm Hills One, concept 2: the masterplan as a carved model. Data: explore/ (tools/web_site.py). Model space = metres, Z up.
// The world group turns Z up into three's Y up. Renders only when something changes.
import * as THREE from 'three';
import { OrbitControls } from './vendor/three/OrbitControls.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const Q = new URLSearchParams(location.search), shot = Q.get('shot'); if (shot !== null) document.body.classList.add('shot');
const still = shot !== null || matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 900px)').matches || matchMedia('(pointer: coarse)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = k => k * k * (3 - 2 * k), rad = Math.PI / 180;
const canvas = $('#c'), load = $('.load'), fail = t => { load.classList.add('bad'); $('p', load).textContent = t; };

const TYPES = [
  ['Single Storey Villa A', 7, 1500, 673], ['Single Storey Villa B', 6, 900, 403], ['Single Storey Villa C', 5, 703, 308], ['Single Storey Villa D', 4, 451, 195],
  ['Villa 1', 5, 1100, 746], ['Villa 2', 5, 700, 518], ['Villa 3', 4, 500, 385], ['Twin House 1', 3, 430, 340], ['Twin House 2', 3, 370, 358], ['Town House', 3, 350, 358], ['Special Design', 0, 0, 0]];
const LINE = ['One level around a patio, with a full basement below.', 'One level around a patio, with a full basement below.', 'One level with a garden terrace and a basement.', 'The compact single storey home, with a basement.',
  'Two levels above a basement, the largest of the villas.', 'Two levels above a basement.', 'Two levels above a basement, on a smaller garden.', 'Two homes side by side, two levels above a basement.', 'Two homes side by side, with a penthouse level.', 'A row of homes, each with a penthouse level.', 'A long, low house near the top of The Hill, drawn for its own plot.'];

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { fail('This browser cannot show 3D. The presentation and gallery still work.'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.6 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setClearAlpha(0);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 4, 9000), world = new THREE.Group(); world.rotation.x = -Math.PI / 2; scene.add(world); world.updateMatrixWorld();
const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = !still; ctl.dampingFactor = .07; ctl.minDistance = 45; ctl.maxDistance = 3200; ctl.maxPolarAngle = 1.46; ctl.screenSpacePanning = false; ctl.zoomToCursor = true;
const V = (x, y, z) => new THREE.Vector3(x, z, -y);                     // model -> three
let dirty = 3; const wake = (n = 2) => { dirty = Math.max(dirty, n); };
ctl.addEventListener('change', () => wake());

// ---------- light: the real sun over the site on 21 March ----------
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#cfe0ea', '#3a3a28', 1); scene.add(sun, sun.target, hemi);
sun.castShadow = true; sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .5;
const U = { uNight: { value: 0 }, uContour: { value: 0 }, uFocus: { value: 0 } };
const DAY = { rise: 5 * 60 + 59, set: 18 * 60 + 6 }, T0 = DAY.rise - 70, T1 = DAY.set + 95;
const KEY = [ // sun height, sun colour, power, sky fill, fill power, exposure, page back, page glow
  [-12, '#9db4ee', 1.5, '#5870b0', 1.5, 1.0, '#070B12', '#1b2840'], [-4, '#d8aebd', 1.5, '#8d8ec4', 2.2, 1.05, '#0b1018', '#453d58'], [2, '#ffa468', 4.2, '#c9b8c4', 2.4, 1.05, '#0f1512', '#6b5040'],
  [9, '#ffc288', 5.6, '#d6dada', 2.3, 1.05, '#0d1712', '#5b5138'], [28, '#ffe6c2', 5.6, '#dbe8ec', 2.3, 1.0, '#0f1d17', '#3f5a48'], [62, '#fff3de', 5.2, '#e0edf2', 2.4, .95, '#11211a', '#456653']];
let tNow = .76, shadowBox = 0; const col = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t), sunDir = new THREE.Vector3();
function setTime(t) {
  tNow = clamp(t); const m = lerp(T0, T1, tNow), noon = (DAY.rise + DAY.set) / 2, H = (m - noon) / 4 * rad, lat = 30.021 * rad;
  const alt = Math.asin(Math.cos(lat) * Math.cos(H)) / rad, e = -Math.sin(H), n = -Math.sin(lat) * Math.cos(H), up = Math.sin(alt * rad);   // equinox: declination 0
  let i = 0; while (i < KEY.length - 2 && alt > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], k = clamp((alt - a[0]) / (b[0] - a[0]));
  sun.color = col(a[1], b[1], k); sun.intensity = lerp(a[2], b[2], k); hemi.color = col(a[3], b[3], k); hemi.intensity = lerp(a[4], b[4], k); renderer.toneMappingExposure = lerp(a[5], b[5], k);
  // east and north of the site in model axes (the masterplan is turned about 38 degrees)
  let x = e * .79 + n * .613, y = -e * .608 + n * .789, z = up;
  if (alt < 3) { const q = clamp((3 - alt) / 9); x = lerp(x, -.45, q); y = lerp(y, .35, q); z = lerp(Math.max(z, .06), .8, q); }              // after sunset: soft moonlight
  sunDir.copy(V(x, y, Math.max(z, .09))).normalize(); U.uNight.value = clamp((6 - alt) / 10);
  document.body.style.setProperty('--b1', '#' + col(a[6], b[6], k).getHexString()); document.body.style.setProperty('--b2', '#' + col(a[7], b[7], k).getHexString());
  $('.clock').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
  $('.when').textContent = m < DAY.rise - 8 ? 'Before sunrise' : m < DAY.rise + 60 ? 'Dawn' : m < 12 * 60 ? 'Morning' : m < DAY.set - 85 ? 'Afternoon' : m < DAY.set ? 'Golden hour' : m < DAY.set + 35 ? 'Dusk' : 'Night';
  $('.hour input').value = tNow * 1000; shadowBox = 0; wake();
}
function fitShadow() {                                                   // the shadow window follows the view, so close views stay crisp
  const d = cam.position.distanceTo(ctl.target), r = clamp(d * .62, 90, 1050), key = `${Math.round(Math.log2(r) * 5)}|${Math.round(ctl.target.x / r * 5)}|${Math.round(ctl.target.z / r * 5)}`;
  if (key === shadowBox) return; shadowBox = key; const c = r > 800 ? V(0, 0, 60) : ctl.target, s = sun.shadow.camera;
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(sunDir, 2200); s.left = s.bottom = -r; s.right = s.top = r; s.near = 200; s.far = 4400; s.updateProjectionMatrix(); sun.target.updateMatrixWorld();
  sun.shadow.normalBias = r / 900; renderer.shadowMap.needsUpdate = true;
}

// ---------- materials ----------
const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1)*.28+vn(p*4.7)*.15+vn(p*11.)*.07;}`;
function ground(color, { cut, ...opt } = {}, body = '') {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .95, metalness: 0, side: THREE.DoubleSide, flatShading: true, ...opt });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform float uContour,uNight;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${body}
      if(uContour>.01${cut ? '&&false' : ''}){float z=vP.z/5.;float w=fwidth(z);float l=1.-smoothstep(w*.8,w*1.9,abs(fract(z+.5)-.5));float t=clamp((vP.z-32.)/64.,0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05,.11,.09),vec3(.62,.42,.22),t),uContour*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.82,.5),l*uContour*.75);}`); };
  m.customProgramCacheKey = () => color + body + cut; return m;
}
const MOSS = 'float n=fb(vP.xy*.09),n2=fb(vP.xy*.9);diffuseColor.rgb*=.62+.62*n+.34*(n2-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.19,.05),smoothstep(.5,.8,fb(vP.xy*.021+7.))*.5);';
const STONE = 'float n=fb(vP.xy*1.3+vP.z*1.7);diffuseColor.rgb*=.84+.3*n;';
const M = { under: ground('#4a6a2a', {}, MOSS), grass: ground('#557a30', {}, MOSS), road: ground('#6d6250', { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, STONE), walk: ground('#cdbb9d', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, STONE),
  path: ground('#c49a63', { roughness: .55, metalness: .25, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }, STONE), wall: ground('#dccbb0', {}, STONE) };
const strata = ground('#e6d7be', { cut: 1 }, `float w=sin(vP.x*.011+vP.y*.007)*2.6+sin(vP.y*.019-vP.x*.013)*1.5;float d=vD;float z=(vP.z-w)/19.;float band=mod(floor(z),4.);float f=fract(z);
  vec3 a=vec3(.80,.69,.53),b=vec3(.52,.33,.16),c=vec3(.71,.56,.37),e=vec3(.36,.22,.11);vec3 k=band<1.?a:band<2.?b:band<3.?c:e;diffuseColor.rgb=k*(.72+.5*fb(vec2(vP.x+vP.y,vP.z*1.6)*.5));
  float l=smoothstep(.04,.022,min(f,1.-f));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.66,.30),l);`.replace('float d=vD;', ''));

const HC = ['#e9dcc6', '#6b4529', '#1b2622', '#2b2a27'].map(c => new THREE.Color(c));
const home = new THREE.MeshStandardMaterial({ roughness: .82, side: THREE.DoubleSide, flatShading: true });
home.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uC: { value: HC } });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float role;attribute vec2 aSt;varying float vR;varying vec2 vS;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=role;vS=aSt;vP=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;varying vec2 vS;varying vec3 vP;uniform vec3 uC[4];uniform float uNight,uFocus,uContour;' + NOISE)
    .replace('#include <color_fragment>', `int r=int(vR+.5);diffuseColor.rgb=r==0?uC[0]*(.9+.16*fb(vP.xy*1.7+vP.z*2.)):r==1?uC[1]:r==2?uC[2]:uC[3];
      float on=vS.x;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.38,.34),uFocus*(1.-on));if(r==0)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.74,.40),uFocus*on*.55);`)
    .replace('#include <emissivemap_fragment>', `if(r==2){float lit=step(.16,fract(vS.y*7.3+floor(vP.x*.35)*.37+floor(vP.z*.4)*.61));totalEmissiveRadiance+=vec3(1.,.42,.11)*uNight*(.12+lit)*1.5*(1.-uFocus*(1.-on)*.75);}
      if(r==0)totalEmissiveRadiance+=vec3(1.,.55,.22)*(uNight*.13+uFocus*on*(.10+.25*uNight))*(1.-uFocus*(1.-on));`); };

// ---------- load ----------
const base = 'explore/', bar = $('.load b'); let got = 0;
const grab = async (f, t) => { const r = await fetch(base + f + '?v=20261222b'); if (!r.ok) throw new Error(f + ' ' + r.status); const d = await r[t](); bar.style.width = ++got * 25 + '%'; return d; };
let D, site, hb, tb;
try { [D, site, hb, tb] = await Promise.all([grab('site.json', 'json'), grab('site.bin', 'arrayBuffer'), grab('homes.bin', 'arrayBuffer'), grab('trees.bin', 'arrayBuffer')]); }
catch (e) { fail('The model did not load. Check your connection and reload the page.'); throw e; }

const layerGeo = n => { const { p, i } = D.layers[n], g = new THREE.BufferGeometry(), a = new Int16Array(site, p[0], p[1] * 3), f = new Float32Array(a.length); for (let k = 0; k < a.length; k++) f[k] = a[k] * D.q;
  g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(site, i[0], i[1]), 1)); return g; };
for (const n in D.layers) { const m = new THREE.Mesh(layerGeo(n), M[n]); m.receiveShadow = true; m.castShadow = n === 'wall'; world.add(m); }
// the cut hill and its plinth
const ZB = -14; {
  const E = D.edge, p = [], ix = []; E.forEach(([x, y, z], i) => { p.push(x, y, z + .15, x, y, ZB); const a = i * 2, b = (i + 1) % E.length * 2; ix.push(a, a + 1, b, b, a + 1, b + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, strata); m.receiveShadow = true; m.castShadow = true; world.add(m);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(1340, 1470, 60), new THREE.MeshStandardMaterial({ color: '#1D3229', roughness: .7 })); pl.position.set(0, 0, ZB - 30); pl.receiveShadow = true; world.add(pl);
}
// water
const water = new THREE.MeshStandardMaterial({ color: '#1f5a5c', roughness: .16, metalness: .35, emissive: '#0c3a3c', emissiveIntensity: .35, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
for (const l of D.lakes) { const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(l.p.map(q => new THREE.Vector2(...q)))), water); m.position.z = l.z + .55; m.receiveShadow = true; world.add(m); }
// trees: a trunk and three crowns
const join = l => { const p = [], n = [], c = []; for (const [g, k] of l) { const q = g.index ? g.toNonIndexed() : g; p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) c.push(...k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
let trees, treeM = [], treeP = [], hidden = [];
{ const t = new Int16Array(tb), n = t.length / 4, c = new THREE.Color(), blob = (r, x, y, z, d) => { const g = new THREE.IcosahedronGeometry(r, d); g.scale(1, 1, .82); g.translate(x, y, z); return g; };
  const trunk = new THREE.CylinderGeometry(.07, .12, 1.1, 5, 1, true); trunk.rotateX(Math.PI / 2); trunk.translate(0, 0, .5);
  const g = join([[blob(.72, 0, 0, 1.45, 1), [1, 1, 1]], [blob(.5, .5, .2, 1.15, 1), [.82, .86, .8]], [blob(.46, -.4, -.35, 1.2, 1), [.9, .92, .86]], [trunk, [.9, .5, .4]]]);
  trees = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true }), phone ? Math.floor(n * .6) : n);
  for (let i = 0; i < trees.count; i++) { const s = Math.sin(i * 12.9898) * 43758.5, q = s - Math.floor(s), r = t[i * 4 + 3] / 100 * .4, m = new THREE.Matrix4().makeRotationZ(q * 6.28).scale(new THREE.Vector3(r, r, r * (.9 + q * .5))).setPosition(t[i * 4] * D.q, t[i * 4 + 1] * D.q, t[i * 4 + 2] * D.q); treeM.push(m); treeP.push(V(t[i * 4] * D.q, t[i * 4 + 1] * D.q, t[i * 4 + 2] * D.q + 4)); trees.setMatrixAt(i, m); trees.setColorAt(i, c.setHSL(.2 + q * .07, .36 + q * .12, .2 + q * .1)); }
  trees.castShadow = trees.receiveShadow = true; world.add(trees); }
// trees that stand between the camera and the chosen home step aside
const none = new THREE.Matrix4().makeScale(0, 0, 0);
function clearView(p, t) { for (const i of hidden) trees.setMatrixAt(i, treeM[i]); hidden = []; if (p) { const l = new THREE.Line3(p, t), q = new THREE.Vector3(); treeP.forEach((v, i) => { if (i < trees.count) { l.closestPointToPoint(v, true, q); const k = q.distanceTo(t) / p.distanceTo(t); if (q.distanceTo(v) < 14 - 7 * k) { hidden.push(i); trees.setMatrixAt(i, none); } } }); } trees.instanceMatrix.needsUpdate = true; renderer.shadowMap.needsUpdate = true; wake(); }
// lamplight: a warm pool on the ground around every home
const glowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight, uFocus: U.uFocus }, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16,
  vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uNight,uFocus;void main(){float d=length(u);gl_FragColor=vec4(vec3(1.,.55,.22)*pow(max(0.,1.-d),1.7)*uNight*(.6-.4*uFocus),1.);}' });
// homes: two levels of detail per type
const homes = D.homes.map((h, i) => { const m = new THREE.Matrix4().set(h[1], h[4], h[7], h[10], h[2], h[5], h[8], h[11], h[3], h[6], h[9], h[12], 0, 0, 0, 1); return { i, t: h[0], m, p: V(h[10], h[11], h[12]), z: h[12], on: 1, r: (i * .61803) % 1 }; });
{ const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), glowM, homes.length), m = new THREE.Matrix4(); homes.forEach((h, i) => { im.setMatrixAt(i, m.makeScale(27, 27, 1).setPosition(h.p.x, -h.p.z, h.z + 3)); }); im.frustumCulled = false; world.add(im); }
const geo = (o, nv, ni) => { const a = new Int16Array(hb, o, nv * 4), f = new Float32Array(nv * 3), r = new Float32Array(nv); for (let i = 0; i < nv; i++) { f[i * 3] = a[i * 4] / 500; f[i * 3 + 1] = a[i * 4 + 1] / 500; f[i * 3 + 2] = a[i * 4 + 2] / 500; r[i] = a[i * 4 + 3]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('role', new THREE.BufferAttribute(r, 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(hb, o + nv * 8, ni), 1)); return g; };
const kinds = D.types.map((s, t) => { const list = homes.filter(h => h.t === t), mk = lv => { const g = geo(...D.models[s][lv]); g.setAttribute('aSt', new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2), 2)); const im = new THREE.InstancedMesh(g, home, list.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData.map = []; world.add(im); return im; };
  return { list, lod: [mk(0), mk(1)] }; });
const tmp = new THREE.Matrix4(), sc = new THREE.Vector3(); let rise = still ? 999 : 0, lodKey = '';
function placeHomes(force) {
  const c = cam.position, key = `${Math.round(c.x / 25)},${Math.round(c.y / 25)},${Math.round(c.z / 25)}`; if (!force && key === lodKey) return; lodKey = key; const near = phone ? 150 : 330;
  for (const k of kinds) { const n = [0, 0]; k.lod.forEach(m => { m.userData.map.length = 0; });
    for (const h of k.list) { const s = clamp((rise - h.z + 28) / 14); if (s <= 0) continue; const L = h.p.distanceTo(c) < near ? 0 : 1, m = k.lod[L], i = n[L]++; tmp.copy(h.m); if (s < 1) tmp.scale(sc.set(1, 1, Math.max(ease(s), .01))); m.setMatrixAt(i, tmp); m.geometry.attributes.aSt.setXY(i, h.on, h.r); m.userData.map[i] = h; }
    k.lod.forEach((m, L) => { m.count = n[L]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aSt.needsUpdate = true; m.boundingSphere = null; }); }
  renderer.shadowMap.needsUpdate = true; wake();
}

// ---------- camera ----------
let fly = 0; const flyTo = (p, t, ms = 2400) => { cancelAnimationFrame(fly); fly = 0; if (still) { cam.position.copy(p); ctl.target.copy(t); ctl.update(); wake(); return; }
  const p0 = cam.position.clone(), t0 = ctl.target.clone(), s = performance.now(), d = p0.distanceTo(p), hop = Math.min(160, d * .12); ctl.enabled = false;
  const f = n => { const k = clamp((n - s) / ms), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; cam.position.lerpVectors(p0, p, e); cam.position.y += Math.sin(Math.PI * e) * hop; ctl.target.lerpVectors(t0, t, e); cam.lookAt(ctl.target); wake(); if (k < 1) fly = requestAnimationFrame(f); else { fly = 0; ctl.enabled = true; ctl.update(); } }; fly = requestAnimationFrame(f); };
const mean = l => l.reduce((a, h) => a.add(h.p), new THREE.Vector3()).divideScalar(l.length);
const from = (t, az, el, d) => new THREE.Vector3(Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), Math.cos(az * rad) * Math.cos(el * rad)).multiplyScalar(d).add(t);
const portrait = () => innerWidth < innerHeight, far = d => portrait() ? d * 1.75 : d;
const C0 = V(portrait() ? 0 : -60, 0, 40), VIEWS = [['The whole hill', () => [from(C0, 28, 36, far(2560)), C0]], ['The green heart', () => { const t = V(-150, 60, 55); return [from(t, 12, 20, far(560)), t]; }],
  ['From the top', () => { const l = homes.filter(h => h.z > 82), t = V(120, 160, 45); return [mean(l).add(new THREE.Vector3(-120, 75, 110)), t]; }], ['Special Designs', () => { const t = mean(kinds[10].list); return [from(t, -22, 30, far(430)), t]; }], ['From above', () => [V(-40, -2, far(2550)), V(-40, 0, 40)]]];
const views = $('.views'); views.innerHTML = VIEWS.map(v => `<button type="button">${v[0]}</button>`).join('');
const goView = i => { flyTo(...VIEWS[i][1]()); $$('button', views).forEach((b, k) => b.toggleAttribute('aria-current', k === i)); };
$$('button', views).forEach((b, i) => b.addEventListener('click', () => goView(i)));
ctl.addEventListener('start', () => $$('[aria-current]', views).forEach(b => b.removeAttribute('aria-current')));

// ---------- find a home ----------
const typesBox = $('.types'), card = $('.card'); let curT = -1, curH = null, focus = 0, focusTo = 0;
typesBox.innerHTML = TYPES.map((t, i) => `<button type="button" data-t="${i}" aria-pressed="false"><span>${t[0]}</span><span class="num">${t[1] ? t[1] + ' bed' : 'Bespoke'}</span></button>`).join('');
function light(fn) { rise = 999; homes.forEach(h => { h.on = fn(h) ? 1 : 0; }); focusTo = homes.every(h => h.on) ? 0 : 1; placeHomes(true); wake(); }
function pickType(t) {
  curT = t === curT ? -1 : t; $$('[aria-current]', views).forEach(b => b.removeAttribute('aria-current')); $$('button', typesBox).forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === curT)); close(false);
  light(h => curT < 0 || h.t === curT); if (curT < 0) return; const l = kinds[curT].list, c = mean(l), r = Math.max(...l.map(h => h.p.distanceTo(c))); flyTo(from(c, 24, 42, far(clamp(r * 2.5, 420, 2300))), c);
}
typesBox.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickType(+b.dataset.t); });
function nearView(h, close_) { const g = new THREE.Vector3(-h.m.elements[4], h.m.elements[6], h.m.elements[5]); const d = new THREE.Vector3(h.m.elements[4], 0, -h.m.elements[5]).normalize(), s = new THREE.Vector3(-d.z, 0, d.x), t = h.p.clone().add(new THREE.Vector3(0, 2, 0));
  const k = (h.t >= 9 ? 1.35 : h.t === 10 ? 1.5 : 1) * (portrait() ? 1.5 : 1); if (!portrait() && shot === null) t.addScaledVector(s, close_ ? -3 : -9); return [t.clone().addScaledVector(d, (close_ ? 50 : 104) * k).addScaledVector(s, (close_ ? 26 : 58) * k).add(new THREE.Vector3(0, (close_ ? 21 : 58) * k, 0)), t]; }
function openHome(h) {
  curH = h; size(); const T = TYPES[h.t], im = $('img', card); card.hidden = false; document.body.classList.add('has-card'); im.hidden = h.t === 10; if (h.t < 10) { im.src = `${base}img/${D.types[h.t]}.jpg`; im.alt = T[0] + ', render'; }
  $('h2', card).textContent = T[0]; $('.card-line', card).textContent = LINE[h.t]; const nb = homes.filter(o => o.z < h.z).length / homes.length;
  $('dl', card).innerHTML = (h.t < 10 ? `<div><dt>Bedrooms</dt><dd class="num">${T[1]}</dd></div><div><dt>Land</dt><dd class="num">${T[2].toLocaleString('en')} m²</dd></div><div><dt>Built area</dt><dd class="num">${T[3]} m²</dd></div>` : '') + `<div><dt>Higher than</dt><dd class="num">${Math.round(nb * 100)}% of homes</dd></div>`;
  $('.disc', card).textContent = h.t < 10 ? 'Areas are for one home of this type. All renders are for visual purposes and may change as per design development.' : 'Design and areas are to be confirmed. All visuals may change as per design development.';
  $('[data-near]', card).textContent = 'Come closer'; light(o => o === h); const nv = nearView(h, false); clearView(...nv); flyTo(...nv, 2000);
}
function close(reset = true) { card.hidden = true; document.body.classList.remove('has-card'); if (curH && reset) light(h => curT < 0 || h.t === curT); if (curH) clearView(); curH = null; size(); }
$('.card-x').addEventListener('click', () => close()); $('[data-near]', card).addEventListener('click', () => { light(() => true); const nv = nearView(curH, true); clearView(...nv); flyTo(...nv, 1800); });
$('[data-next]', card).addEventListener('click', () => { const l = kinds[curH.t].list; openHome(l[(l.indexOf(curH) + 1) % l.length]); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (curH) close(); else if (curT >= 0) pickType(curT); } });
const ray = new THREE.Raycaster(), hit = e => { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); let best = null; for (const k of kinds) for (const m of k.lod) if (m.count) for (const r of ray.intersectObject(m, false)) if (!best || r.distance < best.d) best = { d: r.distance, h: m.userData.map[r.instanceId] }; if (best) return best.h;
  let n = null, nd = e.pointerType === 'touch' ? 26 : 16; const v = new THREE.Vector3(); for (const h of homes) { v.copy(h.p); v.y += 2; v.project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x + 1) / 2 * innerWidth - e.clientX, (1 - v.y) / 2 * innerHeight - e.clientY); if (d < nd) { nd = d; n = h; } } return n; };
let dn = null, hv = 0; canvas.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; canvas.classList.add('grab'); });
addEventListener('pointerup', () => canvas.classList.remove('grab'));
canvas.addEventListener('pointerup', e => { if (dn && !fly && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 6) { const h = hit(e); if (h) openHome(h); } dn = null; });
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || performance.now() - hv < 80) return; hv = performance.now(); canvas.classList.toggle('hit', !!hit(e)); });

// ---------- time and height lines ----------
const hour = $('.hour input'), playB = $('[data-play]'), conB = $('[data-contour]'); let play = 0, conTo = 0;
const stopPlay = () => { play = 0; playB.setAttribute('aria-pressed', 'false'); playB.textContent = 'Play the day'; };
hour.addEventListener('input', () => { stopPlay(); setTime(hour.value / 1000); });
playB.addEventListener('click', () => { if (play) return stopPlay(); play = performance.now(); if (tNow > .985) tNow = 0; playB.setAttribute('aria-pressed', 'true'); playB.textContent = 'Pause'; wake(); });
conB.addEventListener('click', () => { conTo = conTo ? 0 : 1; conB.setAttribute('aria-pressed', !!conTo); if (still) U.uContour.value = conTo; wake(); });

// ---------- names on the hill ----------
const PINS = [['Commercial area', V(440, 420, 62)], ['Future development', V(-95, -500, 95)], ['Future development', V(230, -520, 85)], ['Special Designs', mean(kinds[10].list).add(new THREE.Vector3(0, 24, 0))]], pins = $('.pins');
pins.innerHTML = PINS.map(p => `<span>${p[0]}</span>`).join(''); const pe = $$('span', pins), pv = new THREE.Vector3();
function drawPins() { const d = cam.position.distanceTo(ctl.target), show = d > 700 && rise > 900 && !curH; PINS.forEach((p, i) => { pv.copy(p[1]).project(cam); const w = pe[i]; w.style.opacity = show && pv.z < 1 ? 1 : 0; w.style.transform = `translate(${(pv.x + 1) / 2 * innerWidth}px,${(1 - pv.y) / 2 * innerHeight}px) translate(-50%,calc(-100% - 26px))`; }); }

// ---------- frame ----------
function size() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight;
  if (portrait()) cam.setViewOffset(innerWidth, innerHeight, 0, curH ? innerHeight * .22 : 0, innerWidth, innerHeight); else cam.setViewOffset(innerWidth, innerHeight, shot === null ? -innerWidth * .03 : 0, innerHeight * .02, innerWidth, innerHeight); cam.updateProjectionMatrix(); wake(3); }
addEventListener('resize', size);
let last = performance.now(), slow = 0; const stat = { frames: 0, ms: 0 };
function frame(n) {
  requestAnimationFrame(frame); const real = Math.min(1, (n - last) / 1000), dt = Math.min(.05, real); last = n;
  if (dirty > 0 && document.hasFocus()) { slow = dt > .045 ? slow + 1 : Math.max(0, slow - 1); if (slow > 40 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); size(); slow = 0; } }
  if (play) { const t = tNow + dt / 16; if (t >= 1) { setTime(1); stopPlay(); } else setTime(t); }
  if (rise < 900) { rise += real * 34; if (rise > 118) rise = 999; placeHomes(true); }
  const ap = (o, k, to) => { const v = o[k].value; if (Math.abs(v - to) > .004) { o[k].value = still ? to : v + (to - v) * Math.min(1, dt * 6); wake(); } else o[k].value = to; }; ap(U, 'uFocus', focusTo); ap(U, 'uContour', conTo);
  if (!fly) ctl.update(); if (dirty <= 0) return; dirty--; ctl.target.y = clamp(ctl.target.y, 0, 130);
  placeHomes(false); fitShadow(); const t = performance.now(); renderer.render(scene, cam); drawPins(); stat.frames++; stat.ms = performance.now() - t;
}
size(); setTime(+(Q.get('t') || .76)); { const [p, t] = VIEWS[0][1](); cam.position.copy(still ? p : from(t, 78, 17, far(2900))); ctl.target.copy(t); ctl.update(); }
renderer.compile(scene, cam); load.classList.add('done'); requestAnimationFrame(frame); goView(0); if (!still) { cancelAnimationFrame(fly); flyTo(...VIEWS[0][1](), 4600); }
const want = D.types.indexOf(location.hash.slice(1)); if (want >= 0) setTimeout(() => pickType(want), still ? 0 : 4800);
if (shot !== null) { const [k, a, b] = shot.split(':'); if (k === 'home') { openHome(kinds[+a].list[+b]); $('[data-near]', card).click(); } else if (k === 'type') pickType(+a); else goView(+k); if (Q.get('lines')) conB.click(); placeHomes(true); wake(4); }
window.__ex = { homes, kinds, cam, ctl, renderer, stat, openHome, pickType, goView, setTime, hit };
