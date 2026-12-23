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
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
catch (e) { fail('This browser cannot show 3D. The presentation and gallery still work.'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.6 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; 
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 4, 42000), world = new THREE.Group(); world.rotation.x = -Math.PI / 2; scene.add(world); world.updateMatrixWorld();
const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = !still; ctl.dampingFactor = .07; ctl.minDistance = 22; ctl.maxDistance = 3400; ctl.maxPolarAngle = 1.5; ctl.screenSpacePanning = false; ctl.zoomToCursor = true;
const V = (x, y, z) => new THREE.Vector3(x, z, -y);                     // model -> three
let dirty = 3; const wake = (n = 2) => { dirty = Math.max(dirty, n); };
ctl.addEventListener('change', () => wake());

// ---------- light: the real sun over the site on 21 March ----------
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#cfe0ea', '#7a6a50', 1); scene.add(sun, sun.target, hemi);
sun.castShadow = true; sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .5;
const U = { uNight: { value: 0 }, uContour: { value: 0 }, uFocus: { value: 0 }, uTime: { value: 0 }, uRise: { value: 999 }, uHaze: { value: 1 / 6000 }, uEye: { value: cam.position }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uHor: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() } };
const DAY = { rise: 5 * 60 + 59, set: 18 * 60 + 6 }, T0 = DAY.rise - 70, T1 = DAY.set + 95;
const KEY = [ // sun height, sun colour, power, sky fill, fill power, exposure, horizon, zenith, glow
  [-12, '#9db4ee', 1.1, '#5870b0', 1.25, 1.0, '#1c2b48', '#050a18', '#0a1020'], [-4, '#c9a6c4', 1.1, '#8d8ec4', 1.7, 1.0, '#a8705c', '#22345c', '#b8653a'], [2, '#ff9a5c', 4.0, '#c0aec6', 1.9, 1.0, '#f29a62', '#46598c', '#ff9a50'],
  [9, '#ffbe82', 5.4, '#c4cddb', 1.9, 1.0, '#f0c49a', '#5f86b0', '#ffc080'], [28, '#ffe3bd', 5.4, '#c9dcea', 1.9, .95, '#dfe3de', '#5a90bf', '#ffe6bf'], [62, '#fff2dc', 5.0, '#d2e4f0', 2.0, .9, '#dce7ea', '#4a86ba', '#fff0d8']];
let tNow = .76, shadowBox = 0; const col = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t), sunDir = new THREE.Vector3();
function setTime(t) {
  tNow = clamp(t); const m = lerp(T0, T1, tNow), noon = (DAY.rise + DAY.set) / 2, H = (m - noon) / 4 * rad, lat = 30.021 * rad;
  const alt = Math.asin(Math.cos(lat) * Math.cos(H)) / rad, e = -Math.sin(H), n = -Math.sin(lat) * Math.cos(H), up = Math.sin(alt * rad);   // equinox: declination 0
  let i = 0; while (i < KEY.length - 2 && alt > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], k = clamp((alt - a[0]) / (b[0] - a[0]));
  sun.color = col(a[1], b[1], k); sun.intensity = lerp(a[2], b[2], k); hemi.color = col(a[3], b[3], k); hemi.intensity = lerp(a[4], b[4], k); renderer.toneMappingExposure = lerp(a[5], b[5], k);
  // east and north of the site in model axes (the masterplan is turned about 38 degrees)
  let x = e * .79 + n * .613, y = -e * .608 + n * .789, z = up;
  if (alt < 3) { const q = clamp((3 - alt) / 9); x = lerp(x, -.45, q); y = lerp(y, .35, q); z = lerp(Math.max(z, .06), .8, q); }              // after sunset: soft moonlight
  sunDir.copy(V(x, y, Math.max(z, .09))).normalize(); U.uNight.value = clamp((6 - alt) / 10); U.uSunD.value.copy(V(e * .79 + n * .613, -e * .608 + n * .789, up)).normalize(); U.uHor.value.copy(col(a[6], b[6], k)); U.uZen.value.copy(col(a[7], b[7], k)); U.uSunC.value.copy(col(a[8], b[8], k)).multiplyScalar(alt < -4 ? .25 : 1); U.uHaze.value = 1 / lerp(4600, 7500, clamp(alt / 40));
  $('.clock').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
  $('.when').textContent = m < DAY.rise - 8 ? 'Before sunrise' : m < DAY.rise + 60 ? 'Dawn' : m < 12 * 60 ? 'Morning' : m < DAY.set - 85 ? 'Afternoon' : m < DAY.set ? 'Golden hour' : m < DAY.set + 35 ? 'Dusk' : 'Night';
  $('.hour input').value = tNow * 1000; shadowBox = 0; wake();
}
function fitShadow() {                                                   // the shadow window follows the view, so close views stay crisp
  const d = cam.position.distanceTo(ctl.target), r = clamp(W ? 75 : d * .62, 60, 1050), key = `${Math.round(Math.log2(r) * 5)}|${Math.round(ctl.target.x / r * 5)}|${Math.round(ctl.target.z / r * 5)}`;
  if (key === shadowBox) return; shadowBox = key; const c = r > 800 ? V(0, 0, 60) : ctl.target, s = sun.shadow.camera;
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(sunDir, 2200); s.left = s.bottom = -r; s.right = s.top = r; s.near = 200; s.far = 4400; s.updateProjectionMatrix(); sun.target.updateMatrixWorld();
  sun.shadow.normalBias = r / 900; renderer.shadowMap.needsUpdate = true;
}

// ---------- sky, haze and shared shader parts ----------
const SKY = `uniform vec3 uHor,uZen,uSunD,uSunC,uEye;uniform float uHaze,uNight,uContour,uFocus,uTime;
vec3 skyCol(vec3 d,float disc){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.2));float s=max(dot(d,uSunD),0.);return c+uSunC*((pow(s,2200.)*9.+pow(s,260.)*.5)*disc+pow(s,18.)*.16+pow(s,4.)*.07);}
vec3 haze(vec3 c,vec3 w){vec3 v=w-uEye;float d=length(v);vec3 k=v/d;return mix(skyCol(normalize(vec3(k.x,max(k.y,.015),k.z)),0.),c,exp(-pow(d*uHaze/(1.+uEye.y/260.),1.25)));}`;
const NOISE = `float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1)*.28+vn(p*4.7)*.15+vn(p*11.)*.07;}
float joint(vec2 p,vec2 s,float w,float run){p/=s;p.x+=run*.5*mod(floor(p.y),2.);vec2 a=fwidth(p),d=min(fract(p),1.-fract(p))*s;vec2 q=a*s;float l=max(1.-smoothstep(w,w+q.x,d.x),1.-smoothstep(w,w+q.y,d.y));return l*(1.-smoothstep(.12,.5,max(a.x,a.y)));}
vec2 cellOf(vec2 p,vec2 s,float run){p/=s;p.x+=run*.5*mod(floor(p.y),2.);return floor(p);}`;
// every material: v = extra vertex code, c = colour, e = glow, o = last touch before the haze
function skin(m, { vh = '', v = '', fh = '', c = '', e = '', o = '', n = '', u = {} }) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vW;' + vh).replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;' + v)
      .replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvW=(modelMatrix*w).xyz;}');
    if (n) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + n);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vW;' + SKY + NOISE + fh).replace('#include <color_fragment>', '#include <color_fragment>\n' + c)
      .replace('#include <emissivemap_fragment>', e).replace('#include <opaque_fragment>', `vec3 vd=normalize(vW-uEye);${o}\noutgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => vh + v + fh + c + e + o + n; return m;
}
const LINES = `if(uContour>.01){float z=vP.z/5.;float w=fwidth(z);float l=1.-smoothstep(w*.8,w*1.9,abs(fract(z+.5)-.5));float t=clamp((vP.z-32.)/64.,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05,.11,.09),vec3(.62,.42,.22),t),uContour*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.82,.5),l*uContour*.75);}`;
const TEX = { uCtx: { value: null }, uLin: { value: null } }, FH = 'uniform sampler2D uCtx,uLin;';
const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .95, metalness: 0, side: THREE.DoubleSide, flatShading: true, ...o }), lift = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k });
const ground = (color, c, o, n) => skin(flat(color, o), { n, fh: FH, u: TEX, c: `vec4 cx=texture2D(uCtx,(vP.xy+710.)/1420.);${c}diffuseColor.rgb*=1.-.62*smoothstep(.02,.6,cx.b);${LINES}` });
const LAWN = `float n=fb(vP.xy*.07),n2=fb(vP.xy*1.3);vec3 g=mix(vec3(.105,.165,.035),vec3(.20,.255,.065),n)*(.72+.56*n2);g=mix(g,vec3(.30,.27,.12),smoothstep(.55,.85,fb(vP.xy*.023+7.))*.4);float bl=vn(vP.xy*vec2(23.,19.));g*=mix(1.,.7+.6*bl,1.-smoothstep(.02,.09,fwidth(vP.x)));
  vec2 tp=mat2(.79,.61,-.61,.79)*vP.xy;vec3 pv=vec3(.60,.50,.37)*(.88+.2*h2(cellOf(tp,vec2(.9,.6),1.)))*(.86+.24*n2);pv*=1.-.45*joint(tp,vec2(.9,.6),.008,1.);diffuseColor.rgb=mix(g,pv,smoothstep(.35,.65,cx.g+(n2-.5)*.03));`;
const UPN = 'normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.72));';
const M = { under: ground('#fff', LAWN, {}, UPN), grass: ground('#fff', LAWN, {}, UPN),
  road: ground('#fff', `float n=fb(vP.xy*.31),k=vn(vP.xy*17.);vec3 a=vec3(.062,.060,.058)*(.8+.5*n);a*=mix(1.,.72+.56*k,1.-smoothstep(.02,.1,fwidth(vP.x)));a=mix(a,a*.72,smoothstep(.55,.7,fb(vP.xy*.08+3.)));float d=texture2D(uLin,(vP.xy+710.)/1420.).r*2.-1.,w=max(fwidth(d),.03);a=mix(a,vec3(.74,.70,.60)*(.75+.3*n),smoothstep(-.03-w,-.03+w,d)*min(1.,.35/w)*.85);float isl=smoothstep(.62-w,.62+w,d);vec3 gr=vec3(.15,.21,.05)*(.7+.6*fb(vP.xy*1.3));a=mix(a,gr,isl);diffuseColor.rgb=a;`, { roughness: .82, ...lift(1) }),
  walk: ground('#fff', `float n=fb(vP.xy*.8);vec2 tp=mat2(.79,.61,-.61,.79)*vP.xy;diffuseColor.rgb=vec3(.52,.44,.33)*(.8+.3*n)*(.9+.18*h2(cellOf(tp,vec2(.6),0.)));diffuseColor.rgb*=1.-.45*joint(tp,vec2(.6),.008,0.);`, lift(2)),
  path: ground('#fff', `float n=fb(vP.xy*.6),k=vn(vP.xy*21.);diffuseColor.rgb=vec3(.52,.36,.20)*(.78+.4*n)*mix(1.,.8+.4*k,1.-smoothstep(.02,.1,fwidth(vP.x)));`, lift(3)),
  wall: ground('#fff', `vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));if(N.x+N.y*.37<0.)N=-N;bool cap=abs(N.z)>.6;vec2 q=cap?vP.xy:vec2(dot(vP.xy,normalize(vec2(-N.y,N.x)+1e-5)),vP.z);float n=fb(q*1.7);diffuseColor.rgb=vec3(.60,.50,.36)*(.78+.36*n);if(!cap){diffuseColor.rgb*=.9+.16*h2(cellOf(q,vec2(.7,.32),1.));diffuseColor.rgb*=1.-.32*joint(q,vec2(.7,.32),.009,1.);}`) };
const strata = skin(flat('#fff'), { c: `float w=sin(vP.x*.011+vP.y*.007)*2.6+sin(vP.y*.019-vP.x*.013)*1.5;float z=(vP.z-w)/19.;float band=mod(floor(z),4.),f=fract(z);
  vec3 a=vec3(.80,.69,.53),b=vec3(.52,.33,.16),c=vec3(.71,.56,.37),e=vec3(.36,.22,.11);vec3 k=band<1.?a:band<2.?b:band<3.?c:e;diffuseColor.rgb=k*(.66+.5*fb(vec2(vP.x+vP.y,vP.z*1.6)*.5))*(.9+.2*vn(vec2((vP.x-vP.y)*.05,vP.z*3.)));
  float l=smoothstep(.04,.022,min(f,1.-f));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.66,.30),l);` });
// houses: 0 stone, 1 timber, 2 window, 3 dark metal, 4 balustrade glass, 5 brick; vB = baked open sky, or height above the pane bottom
const home = skin(new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide, flatShading: true, alphaToCoverage: true }), {
  vh: 'attribute float role;attribute vec2 aSt;varying float vR,vB;varying vec2 vS;', v: 'vR=floor(role/256.);vB=role-vR*256.;vS=aSt;', fh: 'varying float vR,vB;varying vec2 vS;vec3 hN;float hF;',
  c: `int r=int(vR+.5);hN=normalize(cross(dFdx(vP),dFdy(vP)));vec2 q=vec2(dot(vP.xy,vec2(-hN.y,hN.x)),vP.z);bool top=abs(hN.z)>.6;float open=r==2?1.:pow(vB/255.,1.15);vec3 k;hF=0.;
  if(r==0||r==5){if(top){vec2 t=vP.xy;k=vec3(.66,.585,.47)*(.84+.24*fb(t*.9))*(.95+.1*h2(cellOf(t,vec2(.8),0.)));k*=1.-.35*joint(t,vec2(.8),.007,0.);}
    else{vec2 s=r==0?vec2(1.2,.6):vec2(.5,.14);k=(r==0?vec3(.735,.62,.465):vec3(.56,.42,.28))*(.86+.24*fb(q*1.4))*(.96+.08*h2(cellOf(q,s,1.)));k*=1.-(r==0?.22:.42)*joint(q,s,r==0?.006:.009,1.);k*=mix(.82,1.,smoothstep(0.,1.1,vP.z));}}
  else if(r==1){vec2 t=top?vP.xy:q;float g=vn(vec2(t.x*46.,t.y*1.6))*.6+vn(vec2(t.x*130.,t.y*4.))*.4;k=mix(vec3(.235,.112,.045),vec3(.42,.225,.10),g)*(.8+.4*h2(vec2(floor(t.x/.14),7.)));}
  else if(r==2){float fold=.5+.5*sin(q.x*26.+sin(q.x*7.)*2.);float cur=step(.52,h2(floor(vP.xy/2.7)+floor(vP.z/3.)));hF=cur*(.55+.45*fold);k=mix(vec3(.022,.03,.028),vec3(.30,.27,.22)*(.5+.5*fold),cur*.55);}
  else if(r==3)k=vec3(.045,.042,.038);else k=vec3(.35,.45,.43);
  diffuseColor.rgb=k*mix(.30,1.,open);if(r==4)diffuseColor.a=.3;
  float on=vS.x;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.38,.34),uFocus*(1.-on));if(r==0)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.5,1.12,.7),uFocus*on*.55);`,
  e: `if(r==2){float lit=step(.30,h2(floor(vP.xy/3.1)+floor(vP.z/3.)*3.+floor(vS.y*91.)));float up=vB*.04;totalEmissiveRadiance+=mix(vec3(1.,.47,.15),vec3(1.,.62,.30),hF)*uNight*(.10+lit*(.55+.5*exp(-abs(up-2.1)*.9))*(1.-hF*.45))*1.5*(1.-uFocus*(1.-on)*.75);}
  if(r==0||r==1)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.22)*(uNight*(top?.05:.5*exp(-max(vP.z,0.)*.45)+.09)+uFocus*on*(.10+.25*uNight))*(1.-uFocus*(1.-on));`,
  o: `if(r==2||r==4){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,vd)>0.)n=-n;n=normalize(n+vec3(0.,(vn(q*.9)-.5)*.03,0.));vec3 rf=reflect(vd,n);float fr=.07+.93*pow(1.-max(-dot(vd,n),0.),4.);vec3 sk=rf.y>0.?skyCol(rf,1.):uHor*.35;outgoingLight=mix(outgoingLight,sk,min(fr*1.25,.95)*(1.-uFocus*(1.-vS.x)*.6));}` });

// ---------- load ----------
const base = 'explore/', bar = $('.load b'), VER = ''; let got = 0;
const step = d => { bar.style.width = ++got / 11 * 100 + '%'; return d; };
const grab = async (f, t) => { const r = await fetch(base + f + '?v=20261223c'); if (!r.ok) throw new Error(f + ' ' + r.status); return step(await r[t]()); };
const pic = async f => createImageBitmap(await grab(f, 'blob'), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
const pixels = b => { const c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); return x.getImageData(0, 0, b.width, b.height).data; };
let D, site, hb, tb, iC, iL, iW, iP, iA, cb, CR;
try { const sm = phone ? '_s' : ''; [D, site, hb, tb, iC, iL, iW, iP, iA, cb, CR] = await Promise.all([grab('site.json', 'json'), grab('site.bin', 'arrayBuffer'), grab('homes.bin', 'arrayBuffer'), grab('plants.bin', 'arrayBuffer'), pic('ctx.webp'), pic('lines.webp'), pic('walk.png'), pic(`plants${sm}.webp`), pic(`plants_a${sm}.webp`), grab('cars.bin', 'arrayBuffer'), grab('cars.json', 'json')]); }
catch (e) { fail('The model did not load. Check your connection and reload the page.'); throw e; }
const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
for (const [k, b, f] of [['uCtx', iC, THREE.RGBAFormat], ['uLin', iL, THREE.RGBAFormat]]) { const c = document.createElement('canvas'); c.width = c.height = Math.min(b.width, phone ? 2048 : 4096); const x = c.getContext('2d'); x.translate(0, c.height); x.scale(1, -1); x.drawImage(b, 0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.flipY = false; t.format = f; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; TEX[k].value = t; }

// the sky
const skyM = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*50.,1.);}',
  fragmentShader: `varying vec3 d;${SKY}${NOISE}void main(){vec3 k=normalize(d);vec3 c=skyCol(k,1.);if(k.y>0.){vec2 p=k.xz/(k.y+.22);float w=fb(p*vec2(1.1,2.6)+4.)*.6+fb(p*3.1)*.4;c=mix(c,uHor*1.12+uSunC*.05,smoothstep(.5,.82,w)*.42*smoothstep(0.,.25,k.y)*(1.-uNight*.75));vec2 s=floor(k.xz/(k.y+.4)*260.);c+=vec3(.9,.95,1.)*step(.9965,h2(s))*h2(s+3.)*uNight*uNight*.7*smoothstep(.04,.4,k.y);}gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
{ const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyM); m.frustumCulled = false; m.renderOrder = -10; scene.add(m); }

const layerGeo = n => { const { p, i } = D.layers[n], g = new THREE.BufferGeometry(), a = new Int16Array(site, p[0], p[1] * 3), f = new Float32Array(a.length); for (let k = 0; k < a.length; k++) f[k] = a[k] * D.q;
  g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(site, i[0], i[1]), 1)); return g; };
for (const n in D.layers) { const m = new THREE.Mesh(layerGeo(n), M[n]); m.receiveShadow = true; m.castShadow = n === 'wall'; world.add(m); }
// the cut hill, its plinth and the open desert
const ZB = -14; {
  const E = D.edge, p = [], ix = []; E.forEach(([x, y, z], i) => { p.push(x, y, z + .15, x, y, ZB); const a = i * 2, b = (i + 1) % E.length * 2; ix.push(a, a + 1, b, b, a + 1, b + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, strata); m.receiveShadow = true; m.castShadow = true; world.add(m);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(1340, 1470, 12), skin(flat('#24392f', { roughness: .7 }), {})); pl.position.set(0, 0, ZB - 6); pl.receiveShadow = true; world.add(pl);
  const sand = skin(new THREE.MeshStandardMaterial({ roughness: 1 }), { c: `vec2 p=vP.xy;float n=fb(p*.0016)+.35*fb(p*.011),r=.5+.5*sin(p.x*.045+p.y*.021+fb(p*.006)*16.);vec3 k=mix(vec3(.50,.36,.215),vec3(.67,.52,.345),n)*(.93+.1*r*(1.-smoothstep(1.,14.,fwidth(p.x))));vec2 b=max(abs(p)-vec2(670.,735.),0.);diffuseColor.rgb=k*(1.-.6*exp(-length(b)/70.))*(1.-.62*uNight);` });
  const s = new THREE.Mesh(new THREE.CircleGeometry(30000, 96), sand); s.position.z = ZB - 12; world.add(s);
}
// lakes and private pools
const RIP = 'vec2 wv(vec2 p){float t=uTime;vec2 e=vec2(.06,0.);float a=vn(p*1.3+t*.35)+.5*vn(p*3.1-t*.5),b=vn((p+e.xy)*1.3+t*.35)+.5*vn((p+e.xy)*3.1-t*.5),c=vn((p+e.yx)*1.3+t*.35)+.5*vn((p+e.yx)*3.1-t*.5);return vec2(b-a,c-a)/.06;}';
const MIR = (k, amt) => `{float fd=1.-smoothstep(.05,.9,fwidth(vP.x));vec2 g=wv(${k})*${amt}*(.25+.75*fd);vec3 n=normalize(vec3(-g.x,1.,g.y));vec3 rf=reflect(vd,n);rf.y=abs(rf.y);float fr=.04+.96*pow(1.-max(-dot(vd,n),0.),5.);outgoingLight=mix(outgoingLight,skyCol(rf,1.),min(fr+.06,1.)*wet);}`;
const water = skin(new THREE.MeshStandardMaterial({ roughness: .5, ...lift(5) }), { fh: FH + RIP + 'float wet;', u: TEX, c: `float e=texture2D(uCtx,(vP.xy+710.)/1420.).r*10.+(vn(vP.xy*.9)-.5)*.7;wet=smoothstep(.15,.6,e);vec3 k=mix(vec3(.12,.30,.27),vec3(.018,.085,.088),smoothstep(.4,6.,e));diffuseColor.rgb=mix(vec3(.50,.42,.29)*(.8+.4*vn(vP.xy*3.)),k,wet);`, e: 'totalEmissiveRadiance+=vec3(.0,.012,.013)*wet;', o: MIR('vP.xy*.8', '.022') });
for (const l of D.lakes) { const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(l.p.map(q => new THREE.Vector2(...q)))), water); m.position.z = l.z + .3; m.receiveShadow = true; world.add(m); }
{ const n = D.pools.length, g = new THREE.BoxGeometry(1, 1, .5), a = new Float32Array(n * 2), im = new THREE.InstancedMesh(g, skin(new THREE.MeshStandardMaterial({ roughness: .6, flatShading: true }), { vh: 'attribute vec2 aD;varying vec2 vD;varying vec3 vL;', v: 'vD=aD;vL=position;vP=vec3(position.xy*aD,position.z)+vec3(instanceMatrix[3].xy,0.);', fh: 'varying vec2 vD;varying vec3 vL;float wet;' + RIP,
    c: `vec2 p=vL.xy*vD;vec2 d=vD*.5-abs(p);float e=min(d.x,d.y);float inn=smoothstep(.5-fwidth(e),.5+fwidth(e),e);wet=inn*step(.24,vL.z);vec3 st=vec3(.70,.62,.49)*(1.-.35*joint(p,vec2(.5),.008,0.));float ca=vn(p*2.6+uTime*.4)*vn(p*3.7-uTime*.3);vec3 w=mix(vec3(.10,.46,.46),vec3(.035,.27,.32),smoothstep(-.5,.5,vL.y))*(.85+.7*smoothstep(.3,.6,ca));w*=mix(.6,1.,smoothstep(.5,.85,e));diffuseColor.rgb=mix(st,w,wet);`,
    e: 'totalEmissiveRadiance+=vec3(.03,.42,.46)*wet*(uNight*.75+.02);', o: MIR('p', '.035') }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), z = V(0, 1, 0).set(0, 0, 1);
  D.pools.forEach(([x, y, h, r, w, l], i) => { im.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, h - .13), q.setFromAxisAngle(z, r), new THREE.Vector3(w + 1, l + 1, 1))); a[i * 2] = w + 1; a[i * 2 + 1] = l + 1; }); g.setAttribute('aD', new THREE.InstancedBufferAttribute(a, 2)); im.frustumCulled = false; im.receiveShadow = true; world.add(im); }

// ---------- planting: every plant is one flat picture that turns to the viewer (side, 45 degree and top view, blended by the viewing angle) ----------
const CELL = [9.6, 7.2, 9.4, 9.2, 9.4, 8.8, 8.8, 1.75, 2.7, 1.05, 1.35, 1.6]; let PLa, plantHide = [], treeP = [];
{ const c = iP.width / 6, px = pixels(iP), al = pixels(iA), W = iP.width, N = 36, d = new Uint8Array(c * c * 4 * N);
  for (let k = 0; k < N; k++) { const X = k % 6 * c, Y = (k / 6 | 0) * c; for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) { const s = ((Y + c - 1 - y) * W + X + x) * 4, o = ((k * c + y) * c + x) * 4; d[o] = px[s]; d[o + 1] = px[s + 1]; d[o + 2] = px[s + 2]; d[o + 3] = al[s]; } }
  const tx = new THREE.DataArrayTexture(d, c, c, N); tx.colorSpace = THREE.SRGBColorSpace; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = true; tx.anisotropy = 2; tx.needsUpdate = true;
  const t = new Int16Array(tb), all = t.length / 4 | 0, pick = phone ? Math.floor(D.nTrees + (all - D.nTrees) * .45) : all, ip = new Float32Array(pick * 3), ia = new Float32Array(pick * 4), ih = new Float32Array(pick);
  for (let i = 0; i < pick; i++) { const x = t[i * 4] * D.q, y = t[i * 4 + 1] * D.q, z = t[i * 4 + 2] * D.q, k = t[i * 4 + 3] & 31, s = (t[i * 4 + 3] >> 5) / 20 * CELL[k], q = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1; ip.set([x, z - .06, -y], i * 3); ia.set([k, s, q, 1], i * 4); ih[i] = D.plants[k][1]; if (i < D.nTrees) treeP.push(new THREE.Vector3(x, z + 4, -y)); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(ip, 3)); g.setAttribute('iA', PLa = new THREE.InstancedBufferAttribute(ia, 4)); g.setAttribute('iH', new THREE.InstancedBufferAttribute(ih, 1)); g.instanceCount = pick;
  const PU = { uPl: { value: tx }, uFar: { value: phone ? 380 : 900 } };
  const VH = 'attribute vec3 iP;attribute vec4 iA;attribute float iH;uniform vec3 uEye;uniform float uFar,uRise;varying vec4 vT;varying vec3 vK,vRt,vUp,vBk;varying float vQ;';
  const body = sh => `vec3 vp0;float S=iA.y*iA.w;{float ds=distance(uEye,iP);if(iA.x>6.5)S*=1.-smoothstep(.72,1.,ds/uFar);S*=smoothstep(0.,14.,uRise-iP.y+8.);vec3 C=iP+vec3(0.,iH*S*.5,0.);
    vec3 B=${sh ? 'normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]))' : 'normalize(uEye-C)'};vec3 R=abs(B.y)>.9995?vec3(1.,0.,0.):normalize(vec3(B.z,0.,-B.x));vec3 T=cross(B,R);float el=max(asin(clamp(B.y,-1.,1.)),0.),ce=cos(el);
    float q=min(el/.7854,1.999),lo=floor(q);vK=vec3(iA.x*3.+lo,iA.x*3.+lo+1.,smoothstep(.32,.68,q-lo));vec2 p=position.xy;float mi=iA.z>.5?-1.:1.;
    float s0=lo<.5?.5*iH*(1.-ce):.5*iH*(.7071-ce),s1=lo<.5?.5*iH*(.7071-ce):.22*iH*ce;vec2 a=vec2(p.x*mi,p.y-s0),b=vec2(p.x*mi,p.y-s1);
    if(lo>.5){float an=atan(B.x,B.z)*mi+iA.z*40.;b=mat2(cos(an),sin(an),-sin(an),cos(an))*b;}vT=vec4(a,b)+.5;
    transformed=C+(R*p.x+T*p.y)*S${sh ? '-B*S*.32' : ''};vRt=R;vUp=T;vBk=B;vQ=iA.z;}`;
  const FHP = 'uniform highp sampler2DArray uPl;uniform float uCell;varying vec4 vT;varying vec3 vK;vec4 plant(){vec2 g=fwidth(vT.xy)*uCell;float mip=max(0.,log2(max(max(g.x,g.y),1.)));vec4 c=mix(texture(uPl,vec3(vT.xy,vK.x)),texture(uPl,vec3(vT.zw,vK.y)),vK.z);c.a*=1.+mip*.22;return c;}'; PU.uCell = { value: c };
  const mat = skin(new THREE.MeshStandardMaterial({ roughness: 1, alphaToCoverage: true }), { vh: VH, v: body(false), fh: FHP + 'varying vec3 vRt,vUp,vBk;varying float vQ;', u: PU,
    c: `vec4 pc=plant();float af=clamp((pc.a-.5)/max(fwidth(pc.a),.0001)+.5,0.,1.);if(af<.02)discard;vec2 pu=vT.xy-.5;diffuseColor=vec4(mix(vec3(dot(pc.rgb,vec3(.3,.6,.1))),pc.rgb,.86)*(.82+.32*fract(vQ*7.3))*mix(vec3(1.06,1.,.86),vec3(.95,1.02,1.),fract(vQ*3.7))*mix(.62,1.12,smoothstep(-.45,.3,pu.y)),af);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.4,.44,.4),uFocus*.8);if(uContour>.01)diffuseColor.rgb*=1.-.45*uContour;`,
    o: 'float bk=pow(max(dot(vd,uSunD),0.),3.);outgoingLight+=diffuseColor.rgb*uSunC*bk*.2;' });
  const o0 = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { o0(s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec2 nq=(vT.xy-.5)*2.;vec3 normal=normalize((viewMatrix*vec4(normalize(vRt*nq.x*.9+vUp*nq.y*.9+vBk*.75+vec3(0.,.35,0.)),0.)).xyz);vec3 nonPerturbedNormal=normal;');
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{float k=min(S*.24,-mvPosition.z*.3);vec4 z=projectionMatrix*(mvPosition+vec4(0.,0.,k,0.));gl_Position.z=z.z/z.w*gl_Position.w;}'); };
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dep.onBeforeCompile = s => { Object.assign(s.uniforms, U, PU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VH).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body(true)); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FHP).replace('#include <map_fragment>', 'if(plant().a<.45)discard;'); };
  const m = new THREE.Mesh(g, mat); m.customDepthMaterial = dep; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); }
// trees that stand between the camera and the chosen home step aside
function clearView(p, t) { for (const i of plantHide) PLa.setW(i, 1); plantHide = []; if (p) { const l = new THREE.Line3(p, t), q = new THREE.Vector3(); treeP.forEach((v, i) => { l.closestPointToPoint(v, true, q); const k = q.distanceTo(t) / p.distanceTo(t); if (q.distanceTo(v) < 13 - 7 * k) { plantHide.push(i); PLa.setW(i, 0); } }); } PLa.needsUpdate = true; renderer.shadowMap.needsUpdate = true; wake(); }
// lamplight: a warm pool on the ground around every home
const glowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight, uFocus: U.uFocus, uEye: U.uEye }, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16,
  vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv*2.-1.;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 w;uniform vec3 uEye;uniform float uNight,uFocus;void main(){float d=length(u);gl_FragColor=vec4(vec3(1.,.55,.22)*pow(max(0.,1.-d),1.7)*uNight*(.6-.4*uFocus)*smoothstep(.04,.25,(uEye.y-w.y)/distance(uEye,w)),1.);}' });
const homes = D.homes.map((h, i) => { const m = new THREE.Matrix4().set(h[1], h[4], h[7], h[10], h[2], h[5], h[8], h[11], h[3], h[6], h[9], h[12], 0, 0, 0, 1); return { i, t: h[0], m, p: V(h[10], h[11], h[12]), z: h[12], on: 1, r: (i * .61803) % 1 }; });
{ const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), glowM, homes.length), m = new THREE.Matrix4(); homes.forEach((h, i) => { im.setMatrixAt(i, m.makeScale(27, 27, 1).setPosition(h.p.x, -h.p.z, h.z + 3)); }); im.frustumCulled = false; world.add(im); }
const geo = (o, nv, ni) => { const a = new Int16Array(hb, o, nv * 4), f = new Float32Array(nv * 3), r = new Float32Array(nv); for (let i = 0; i < nv; i++) { f[i * 3] = a[i * 4] / 500; f[i * 3 + 1] = a[i * 4 + 1] / 500; f[i * 3 + 2] = a[i * 4 + 2] / 500; r[i] = a[i * 4 + 3]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('role', new THREE.BufferAttribute(r, 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(hb, o + nv * 8, ni), 1)); return g; };
// homes: three levels of detail per type
const kinds = D.types.map((s, t) => { const list = homes.filter(h => h.t === t), mk = lv => { const g = geo(...D.models[s][lv]); g.setAttribute('aSt', new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2), 2)); const im = new THREE.InstancedMesh(g, home, list.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData.map = []; world.add(im); return im; };
  return { list, lod: [mk(0), mk(1), mk(2)] }; });
const tmp = new THREE.Matrix4(), sc = new THREE.Vector3(); let rise = still ? 999 : 0, lodKey = '';
function placeHomes(force) {
  const c = cam.position, key = `${Math.round(c.x / 18)},${Math.round(c.y / 18)},${Math.round(c.z / 18)}`; if (!force && key === lodKey) return; lodKey = key; const N0 = phone ? 60 : 150, N1 = phone ? 190 : 460;
  for (const k of kinds) { const n = [0, 0, 0]; k.lod.forEach(m => { m.userData.map.length = 0; });
    for (const h of k.list) { const s = clamp((rise - h.z + 28) / 14); if (s <= 0) continue; const d = h.p.distanceTo(c), L = d < N0 ? 0 : d < N1 ? 1 : 2, m = k.lod[L], i = n[L]++; tmp.copy(h.m); if (s < 1) tmp.scale(sc.set(1, 1, Math.max(ease(s), .01))); m.setMatrixAt(i, tmp); m.geometry.attributes.aSt.setXY(i, h.on, h.r); m.userData.map[i] = h; }
    k.lod.forEach((m, L) => { m.count = n[L]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aSt.needsUpdate = true; m.boundingSphere = null; }); }
  renderer.shadowMap.needsUpdate = true; wake();
}

// ---------- camera ----------
let fly = 0; const setFov = f => { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } };
const flyTo = (p, t, ms = 2400, fov = 32, done) => { cancelAnimationFrame(fly); fly = 0; if (still) { cam.position.copy(p); ctl.target.copy(t); setFov(fov); if (fov === 32) ctl.update(); else cam.lookAt(t); wake(); done?.(); return; }
  const p0 = cam.position.clone(), t0 = ctl.target.clone(), f0 = cam.fov, s = performance.now(), d = p0.distanceTo(p), hop = Math.min(160, d * .12); ctl.enabled = false;
  const f = n => { const k = clamp((n - s) / ms), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; cam.position.lerpVectors(p0, p, e); cam.position.y += Math.sin(Math.PI * e) * hop; ctl.target.lerpVectors(t0, t, e); setFov(lerp(f0, fov, e)); cam.lookAt(ctl.target); wake(); if (k < 1) fly = requestAnimationFrame(f); else { fly = 0; if (fov === 32) { ctl.enabled = true; ctl.update(); } done?.(); } }; fly = requestAnimationFrame(f); };
const mean = l => l.reduce((a, h) => a.add(h.p), new THREE.Vector3()).divideScalar(l.length);
const from = (t, az, el, d) => new THREE.Vector3(Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), Math.cos(az * rad) * Math.cos(el * rad)).multiplyScalar(d).add(t);
const portrait = () => innerWidth < innerHeight, far = d => portrait() ? d * 1.75 : d;
const C0 = V(portrait() ? 0 : -60, 0, 40), VIEWS = [['The whole hill', () => [from(C0, 28, 36, far(2560)), C0]], ['The green heart', () => { const t = V(-150, 60, 55); return [from(t, 12, 20, far(560)), t]; }],
  ['From the top', () => { const l = homes.filter(h => h.z > 82), t = V(120, 160, 45); return [mean(l).add(new THREE.Vector3(-120, 75, 110)), t]; }], ['Special Designs', () => { const t = mean(kinds[10].list); return [from(t, -22, 30, far(430)), t]; }], ['From above', () => [V(-40, -2, far(2550)), V(-40, 0, 40)]]];
const views = $('.views'); views.innerHTML = VIEWS.map(v => `<button type="button">${v[0]}</button>`).join('');
const goView = i => { if (typeof W !== 'undefined') { endWalk(false); stopTour(); } flyTo(...VIEWS[i][1]()); $$('button', views).forEach((b, k) => b.toggleAttribute('aria-current', k === i)); };
$$('button', views).forEach((b, i) => b.addEventListener('click', () => goView(i)));
ctl.addEventListener('start', () => $$('[aria-current]', views).forEach(b => b.removeAttribute('aria-current')));

// ---------- find a home ----------
const typesBox = $('.types'), card = $('.card'); let curT = -1, curH = null, focus = 0, focusTo = 0;
typesBox.innerHTML = TYPES.map((t, i) => `<button type="button" data-t="${i}" aria-pressed="false"><span>${t[0]}</span><span class="num">${t[1] ? t[1] + ' bed' : 'Bespoke'}</span></button>`).join('');
function light(fn) { rise = 999; homes.forEach(h => { h.on = fn(h) ? 1 : 0; }); focusTo = homes.every(h => h.on) ? 0 : 1; placeHomes(true); wake(); }
function pickType(t) {
  if (T || document.body.classList.contains('walking')) { stopTour(); endWalk(false); }
  curT = t === curT ? -1 : t; $$('[aria-current]', views).forEach(b => b.removeAttribute('aria-current')); $$('button', typesBox).forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === curT)); close(false);
  light(h => curT < 0 || h.t === curT); if (curT < 0) return; const l = kinds[curT].list, c = mean(l), r = Math.max(...l.map(h => h.p.distanceTo(c))); flyTo(from(c, 24, 42, far(clamp(r * 2.5, 420, 2300))), c);
}
typesBox.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickType(+b.dataset.t); });
function nearView(h, close_) { const g = new THREE.Vector3(-h.m.elements[4], h.m.elements[6], h.m.elements[5]); const d = new THREE.Vector3(h.m.elements[4], 0, -h.m.elements[5]).normalize(), s = new THREE.Vector3(-d.z, 0, d.x), t = h.p.clone().add(new THREE.Vector3(0, 2, 0));
  const k = (h.t >= 9 ? 1.35 : h.t === 10 ? 1.5 : 1) * (portrait() ? 1.5 : 1); if (!portrait() && shot === null) t.addScaledVector(s, close_ ? -3 : -9); return [t.clone().addScaledVector(d, (close_ ? 50 : 104) * k).addScaledVector(s, (close_ ? 26 : 58) * k).add(new THREE.Vector3(0, (close_ ? 21 : 58) * k, 0)), t]; }
function openHome(h) {
  stopTour();   curH = h; size(); const T = TYPES[h.t], im = $('img', card); card.hidden = false; document.body.classList.add('has-card'); im.hidden = h.t === 10; if (h.t < 10) { im.src = `${base}img/${D.types[h.t]}.jpg`; im.alt = T[0] + ', render'; }
  $('h2', card).textContent = T[0]; $('.card-line', card).textContent = LINE[h.t]; const nb = homes.filter(o => o.z < h.z).length / homes.length;
  $('dl', card).innerHTML = (h.t < 10 ? `<div><dt>Bedrooms</dt><dd class="num">${T[1]}</dd></div><div><dt>Land</dt><dd class="num">${T[2].toLocaleString('en')} m²</dd></div><div><dt>Built area</dt><dd class="num">${T[3]} m²</dd></div>` : '') + `<div><dt>Higher than</dt><dd class="num">${Math.round(nb * 100)}% of homes</dd></div>`;
  $('.disc', card).textContent = h.t < 10 ? 'Areas are for one home of this type. All renders are for visual purposes and may change as per design development.' : 'Design and areas are to be confirmed. All visuals may change as per design development.';
  $('[data-near]', card).textContent = 'Come closer'; light(o => o === h); const nv = nearView(h, false); clearView(...nv); flyTo(...nv, 2000);
}
function close(reset = true) { card.hidden = true; document.body.classList.remove('has-card'); if (curH && reset) light(h => curT < 0 || h.t === curT); if (curH) clearView(); curH = null; size(); }
$('.card-x').addEventListener('click', () => close()); $('[data-near]', card).addEventListener('click', () => { light(() => true); const nv = nearView(curH, true); clearView(...nv); flyTo(...nv, 1800); });
$('[data-next]', card).addEventListener('click', () => { const l = kinds[curH.t].list; openHome(l[(l.indexOf(curH) + 1) % l.length]); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (T) stopTour(); else if (document.body.classList.contains('walking')) endWalk(); else if (curH) close(); else if (curT >= 0) pickType(curT); } });
const ray = new THREE.Raycaster(), hit = e => { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); let best = null; for (const k of kinds) for (const m of k.lod) if (m.count) for (const r of ray.intersectObject(m, false)) if (!best || r.distance < best.d) best = { d: r.distance, h: m.userData.map[r.instanceId] }; if (best) return best.h;
  let n = null, nd = e.pointerType === 'touch' ? 26 : 16; const v = new THREE.Vector3(); for (const h of homes) { v.copy(h.p); v.y += 2; v.project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x + 1) / 2 * innerWidth - e.clientX, (1 - v.y) / 2 * innerHeight - e.clientY); if (d < nd) { nd = d; n = h; } } return n; };
let dn = null, hv = 0; canvas.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; canvas.classList.add('grab'); });
addEventListener('pointerup', () => canvas.classList.remove('grab'));
canvas.addEventListener('pointerup', e => { if (dn && !fly && !W && !T && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 6) { const h = hit(e); if (h) openHome(h); } dn = null; });
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || W || T || performance.now() - hv < 80) return; hv = performance.now(); canvas.classList.toggle('hit', !!hit(e)); });

// ---------- time and height lines ----------
const hour = $('.hour input'), playB = $('[data-play]'), conB = $('[data-contour]'); let play = 0, conTo = 0;
const stopPlay = () => { play = 0; playB.setAttribute('aria-pressed', 'false'); playB.textContent = 'Play the day'; };
hour.addEventListener('input', () => { stopPlay(); setTime(hour.value / 1000); });
playB.addEventListener('click', () => { if (play) return stopPlay(); play = performance.now(); if (tNow > .985) tNow = 0; playB.setAttribute('aria-pressed', 'true'); playB.textContent = 'Pause'; wake(); });
conB.addEventListener('click', () => { conTo = conTo ? 0 : 1; conB.setAttribute('aria-pressed', !!conTo); if (still) U.uContour.value = conTo; wake(); });

// ---------- names on the hill ----------
const PINS = [['Commercial area', V(440, 420, 62)], ['Future development', V(-95, -500, 95)], ['Future development', V(230, -520, 85)], ['Special Designs', mean(kinds[10].list).add(new THREE.Vector3(0, 24, 0))]], pins = $('.pins');
pins.innerHTML = PINS.map(p => `<span>${p[0]}</span>`).join(''); const pe = $$('span', pins), pv = new THREE.Vector3();
function drawPins() { const d = cam.position.distanceTo(ctl.target), show = d > 700 && rise > 900 && !curH && !T && !W; PINS.forEach((p, i) => { pv.copy(p[1]).project(cam); const w = pe[i]; w.style.opacity = show && pv.z < 1 ? 1 : 0; w.style.transform = `translate(${(pv.x + 1) / 2 * innerWidth}px,${(1 - pv.y) / 2 * innerHeight}px) translate(-50%,calc(-100% - 26px))`; }); }

// ---------- cars: parked at the kerb, and a few that drive closed loops on the right hand side (illustrative) ----------
const PAINT = ['#e9e7e1', '#b9bcbd', '#26282a', '#0d0e10', '#5b1a1c', '#24384f', '#8a7a60'].map(c => new THREE.Color(c)), movers = []; let carIM = [], blobIM, beamIM; const parkedAt = [];
{ const carM = skin(new THREE.MeshStandardMaterial({ roughness: .42, metalness: 0, side: THREE.DoubleSide }), { vh: 'attribute float role;varying float vR;varying vec3 vN;', v: 'vR=role;vN=mat3(modelMatrix)*mat3(instanceMatrix)*normal;', fh: 'varying float vR;varying vec3 vN;',
    c: 'int r=int(vR+.5);if(r!=0)diffuseColor.rgb=r==1?vec3(.012,.016,.018):r==2?vec3(.018):r==3?vec3(.42,.42,.41):r==4?vec3(.75,.77,.78):vec3(.34,.012,.01);', e: 'if(r==4)totalEmissiveRadiance+=vec3(1.,.9,.72)*uNight*3.*vD0;if(r==5)totalEmissiveRadiance+=vec3(1.,.05,.03)*uNight*1.6*vD0;',
    o: 'if(r<2||r==4){vec3 n=normalize(vN);if(dot(n,vd)>0.)n=-n;vec3 rf=reflect(vd,n);float fr=(r==1?.10:.045)+.9*pow(1.-max(-dot(vd,n),0.),5.);vec3 sk=rf.y>0.?skyCol(rf,1.):mix(uHor*.3,vec3(.05),.5);outgoingLight=mix(outgoingLight,sk,min(fr,.9));}' });
  const mk = (s, n, moving) => { const [o, nv, ni] = CR.models[s], p = new Int16Array(cb, o, nv * 4), nn = new Int8Array(cb, o + nv * 8, nv * 4), f = new Float32Array(nv * 3), r = new Float32Array(nv), q = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { f[i * 3 + k] = p[i * 4 + k] / 500; q[i * 3 + k] = nn[i * 4 + k] / 126; r[i] = p[i * 4 + 3]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('role', new THREE.BufferAttribute(r, 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(cb, o + nv * 12, ni), 1)); g.setAttribute('aOn', new THREE.InstancedBufferAttribute(new Float32Array(n).fill(moving ? 1 : 0), 1));
    const im = new THREE.InstancedMesh(g, carM, n); im.frustumCulled = false; im.castShadow = !moving; im.receiveShadow = true; im.count = 0; world.add(im); return im; };
  const o0 = carM.onBeforeCompile; carM.onBeforeCompile = (s, r) => { o0(s, r); s.vertexShader = s.vertexShader.replace('attribute float role;', 'attribute float role,aOn;varying float vD0;').replace('vR=role;', 'vR=role;vD0=aOn;'); s.fragmentShader = s.fragmentShader.replace('varying float vR;', 'varying float vR,vD0;'); };
  const pk = CR.parked.filter((_, i) => !phone || i % 2 === 0), mv = CR.loops.flatMap(l => l.c.map(c => ({ l, c }))).filter((_, i) => !phone || i % 2 === 0), m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'ZYX');
  const soft = (vert, frag, blend) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: U, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float uNight;void main(){${frag}}` });
  const pg = (w, l, x) => new THREE.PlaneGeometry(l, w).translate(x, 0, .05); blobIM = new THREE.InstancedMesh(pg(2.7, 5.7, 0), soft('', 'vec2 d=max(abs(u)-vec2(.66,.42),0.)/vec2(.34,.58);float a=1.-smoothstep(0.,1.,length(d));gl_FragColor=vec4(0.,0.,0.,a*a*.62);', THREE.NormalBlending), pk.length + mv.length);
  beamIM = new THREE.InstancedMesh(pg(6, 13, 8.4), soft('', 'float x=u.x*.5+.5;float w=.25+.75*x;float a=smoothstep(1.,0.,abs(u.y)/w)*smoothstep(0.,.12,x)*pow(1.-x,1.4);gl_FragColor=vec4(vec3(1.,.86,.62)*a*uNight*.55,1.);', THREE.AdditiveBlending), mv.length);
  for (const b of [blobIM, beamIM]) { b.frustumCulled = false; world.add(b); }
  const P = [0, 1, 2].map(s => mk(s, pk.filter(c => c[5] === s).length, false));
  pk.forEach(([x, y, z, a, t, s, c], i) => { m.makeRotationFromEuler(e.set(0, -t, a)).setPosition(x, y, z + .02); const im = P[s]; im.setMatrixAt(im.count, m); im.setColorAt(im.count++, PAINT[c]); blobIM.setMatrixAt(i, m); parkedAt.push([x, y, Math.cos(a), Math.sin(a)]); });
  carIM = [0, 1, 2].map(s => mk(s, mv.length, true)); mv.forEach(({ l, c }, i) => { const s = i % 3; movers.push({ p: l.p, n: l.n, c, s, k: carIM[s].count, i: pk.length + i, b: i }); carIM[s].setColorAt(carIM[s].count++, PAINT[(i * 5 + 1) % 7]); }); }
// street lamps: a slim pole, a lit head, and a warm pool on the road
{ const L = phone ? CR.lamps.filter((_, i) => i % 2 === 0) : CR.lamps, pole = new THREE.CylinderGeometry(.045, .07, 5.2, 6).rotateX(Math.PI / 2).translate(0, 0, 2.6), head = new THREE.BoxGeometry(.95, .2, .07).translate(.42, 0, 5.2), pool = new THREE.PlaneGeometry(17, 21).translate(2.6, 0, .07), m = new THREE.Matrix4(), dark = skin(new THREE.MeshStandardMaterial({ color: '#1b1a18', roughness: .6 }), {}), lit = skin(new THREE.MeshStandardMaterial({ color: '#2a2825', roughness: .6 }), { e: 'totalEmissiveRadiance+=vec3(1.,.72,.40)*uNight*2.6;' }),
    warm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, vertexShader: 'varying vec2 u;varying float d;void main(){u=uv*2.-1.;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying float d;uniform float uNight,uFocus;void main(){float a=pow(max(0.,1.-length(u)),1.6);gl_FragColor=vec4(vec3(1.,.62,.30)*a*uNight*.62*(1.-.6*uFocus),1.);}' });
  for (const [g, mt, sh] of [[pole, dark, true], [head, lit, false], [pool, warm, false]]) { const im = new THREE.InstancedMesh(g, mt, L.length); L.forEach(([x, y, z, a], i) => im.setMatrixAt(i, m.makeRotationZ(a).setPosition(x, y, z))); im.frustumCulled = false; im.castShadow = sh; world.add(im); } }
const cM = new THREE.Matrix4(), cE = new THREE.Euler(0, 0, 0, 'ZYX'), cZ = new THREE.Matrix4().makeScale(0, 0, 0);
function drive(sec) {
  for (const o of movers) { const n = o.p.length / 3, at = q => { const u = ((q % 1) + 1) % 1 * n, i = Math.floor(u) % n, j = (i + 1) % n, f = u - Math.floor(u); return [0, 1, 2].map(k => lerp(o.p[i * 3 + k], o.p[j * 3 + k], f)); }, q = o.c + sec / CR.period * o.n, a = at(q + .7 / n), b = at(q - .7 / n), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, near = W && Math.hypot(W.x - x, W.y - y) < 3.2;
    o.x = x; o.y = y; cM.makeRotationFromEuler(cE.set(0, -Math.atan2(a[2] - b[2], Math.hypot(a[0] - b[0], a[1] - b[1])), Math.atan2(a[1] - b[1], a[0] - b[0]))).setPosition(x, y, (a[2] + b[2]) / 2 + .02); const M_ = near || rise < 900 ? cZ : cM; carIM[o.s].setMatrixAt(o.k, M_); blobIM.setMatrixAt(o.i, M_); beamIM.setMatrixAt(o.b, M_); }
  for (const m of [...carIM, blobIM, beamIM]) m.instanceMatrix.needsUpdate = true;
}
const carThere = (x, y) => parkedAt.some(([a, b, c, s]) => { const dx = x - a, dy = y - b; return Math.abs(dx) < 4 && Math.abs(dy) < 4 && Math.abs(dx * c + dy * s) < 2.9 && Math.abs(dx * s - dy * c) < 1.45; });

// ---------- street level: walk on the real road heights ----------
const WK = pixels(iW), [WX, WY, WS, WN, WM] = D.walk, wi = (x, y) => { const i = Math.round((x - WX) / WS), j = Math.round((y - WY) / WS); return i < 0 || j < 0 || i >= WN || j >= WM ? -1 : (j * WN + i) * 4; };
const canGo = (x, y) => { const k = wi(x, y); return k >= 0 && WK[k + 2] > 128 && !carThere(x, y); }, zAt = (i, j) => { const k = (clamp(j, 0, WM - 1) * WN + clamp(i, 0, WN - 1)) * 4; return (WK[k] * 256 + WK[k + 1]) / 100; };
const roadZ = (x, y) => { const u = (x - WX) / WS, v = (y - WY) / WS, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return lerp(lerp(zAt(i, j), zAt(i + 1, j), a), lerp(zAt(i, j + 1), zAt(i + 1, j + 1), a), b); };
const EYE = 1.68, walkB = $('[data-walk]'), wBox = $('.walkbox'), keys = {}; let W = null, look = null;
function streetNear(p) { let b = null, bd = 1e9; const x = p.x, y = -p.z; for (let r = 0; r < 160 && (!b || r * WS < Math.sqrt(bd) + 4); r += 1) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const X = x + i * WS, Y = y + j * WS, d = i * i * WS * WS + j * j * WS * WS; if (d < bd && WK[wi(X, Y) + 2] > 250 && canGo(X, Y) && canGo(X + 2, Y) && canGo(X - 2, Y) && canGo(X, Y + 2) && canGo(X, Y - 2)) { bd = d; b = [X, Y]; } } return b; }
function longWay(x, y) { let best = [0, -1]; for (let a = 0; a < 360; a += 6) { const dx = Math.sin(a * rad), dy = Math.cos(a * rad); let d = 0; while (d < 220 && canGo(x + dx * d, y + dy * d)) d += 2; const down = roadZ(x, y) - roadZ(x + dx * Math.min(d, 60), y + dy * Math.min(d, 60)); const s = d + down * 6; if (s > best[1]) best = [a, s]; } return best[0]; }
function streetView(p) { const s = streetNear(p); if (!s) return null; const a = longWay(...s), z = roadZ(...s) + EYE; return { x: s[0], y: s[1], z, yaw: a * rad, pitch: -.02 }; }
const eyeOf = w => [V(w.x, w.y, w.z), V(w.x + Math.sin(w.yaw) * Math.cos(w.pitch) * 30, w.y + Math.cos(w.yaw) * Math.cos(w.pitch) * 30, w.z + Math.sin(w.pitch) * 30)];
function startWalk() {
  if (W) return; stopTour(); const from_ = curH ? curH.p : ctl.target.clone(); close(); if (curT >= 0) pickType(curT); const w = streetView(from_); if (!w) return; rise = 999; clearView(); document.body.classList.add('walking'); wBox.hidden = false; walkB.setAttribute('aria-pressed', 'true');
  flyTo(...eyeOf(w), 3000, 62, () => { W = w; W.v = 0; ctl.enabled = false; canvas.focus({ preventScroll: true }); wake(); });
}
function endWalk(go = true) { if (!document.body.classList.contains('walking')) return; const w = W; W = null; look = null; document.body.classList.remove('walking'); wBox.hidden = true; walkB.setAttribute('aria-pressed', 'false'); size(); if (go) { const t = w ? V(w.x, w.y, w.z) : ctl.target.clone(); flyTo(from(t, 24, 34, far(420)), t, 2200, 32); } }
walkB.addEventListener('click', () => W || document.body.classList.contains('walking') ? endWalk() : startWalk()); $('[data-leave]').addEventListener('click', () => endWalk());
const KEYS = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', ArrowRight: 'r', KeyA: 'sl', KeyD: 'sr', ShiftLeft: 'run', ShiftRight: 'run' };
addEventListener('keydown', e => { if (W && KEYS[e.code] && !e.target.closest('input')) { keys[KEYS[e.code]] = 1; W.go = null; e.preventDefault(); } }); addEventListener('keyup', e => { delete keys[KEYS[e.code]]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
$$('[data-move]').forEach(b => { const k = b.dataset.move, off = () => { delete keys[k]; }; b.addEventListener('pointerdown', e => { keys[k] = 1; if (W) W.go = null; b.setPointerCapture(e.pointerId); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, off)); b.addEventListener('contextmenu', e => e.preventDefault()); });
canvas.addEventListener('pointerdown', e => { if (W && !look) look = { id: e.pointerId, x: e.clientX, y: e.clientY, a: W.yaw, p: W.pitch }; });
addEventListener('pointermove', e => { if (W && look && e.pointerId === look.id) { const k = 62 * rad / innerHeight * 1.15; W.yaw = look.a - (e.clientX - look.x) * k; W.pitch = clamp(look.p + (e.clientY - look.y) * k, -.9, .8); } });
addEventListener('pointerup', e => { if (look && e.pointerId === look.id) { if (W && Math.hypot(e.clientX - look.x, e.clientY - look.y) < 6 && e.target === canvas) { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const o = ray.ray.origin, d = ray.ray.direction; for (let s = 1; s < 120; s += .5) { const x = o.x + d.x * s, y = -(o.z + d.z * s); if (o.y + d.y * s < roadZ(x, y)) { if (canGo(x, y)) W.go = [x, y]; break; } } } look = null; } }); addEventListener('pointercancel', () => { look = null; });
function stepWalk(dt) {
  if (keys.l) W.yaw -= dt * 1.25; if (keys.r) W.yaw += dt * 1.25; let f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0), s = (keys.sr ? 1 : 0) - (keys.sl ? 1 : 0), dx = Math.sin(W.yaw) * f + Math.cos(W.yaw) * s, dy = Math.cos(W.yaw) * f - Math.sin(W.yaw) * s;
  if (W.go) { dx = W.go[0] - W.x; dy = W.go[1] - W.y; if (Math.hypot(dx, dy) < .6) W.go = null; } const n = Math.hypot(dx, dy), want = n > .01 ? (keys.run ? 9 : W.go ? Math.min(6, n * 1.6 + 1) : 4.2) : 0; W.v += (want - W.v) * Math.min(1, dt * 7);
  if (n > .01) { const m = W.v * dt / n, X = W.x + dx * m, Y = W.y + dy * m; if (canGo(X, Y)) { W.x = X; W.y = Y; } else if (canGo(X, W.y) && Math.abs(dx) > .1 * n) W.x = X; else if (canGo(W.x, Y) && Math.abs(dy) > .1 * n) W.y = Y; else W.go = null; }
  W.z += (roadZ(W.x, W.y) + EYE - W.z) * Math.min(1, dt * 8); const [p, t] = eyeOf(W); cam.position.copy(p); ctl.target.copy(t); cam.lookAt(t); wake();
}

// ---------- guided tour ----------
const tourB = $('[data-tour]'), cap = $('.caption'), street = i => { const w = streetView(kinds[4].list[i].p); return [...eyeOf(w), 60]; };
const TOUR = [ // camera, time of day, title, text, travel ms, stay ms, slow turn (degrees per second)
  [() => VIEWS[0][1](), .30, 'The whole hill', 'Eleven home types step down one hill, around a green valley.', 3600, 5200, 1.6],
  [() => VIEWS[1][1](), .42, 'The green heart', 'Paths and planting run through the middle, below the terraces.', 5200, 5200, 2],
  [() => { const h = kinds[4].list[8], t = h.p.clone().add(new THREE.Vector3(0, 3, 0)); return [nearView(h, true)[0].lerp(t, .1), t]; }, .55, 'Villa 1', 'Two levels above a basement, the largest of the villas.', 5600, 5600, 3],
  [() => street(8), .66, 'On the street', 'This is the view at eye level. You can walk here yourself.', 5200, 5200, 1.4],
  [() => VIEWS[2][1](), .80, 'From the top', 'The upper homes look over the roofs below.', 5200, 5200, .5],
  [() => VIEWS[3][1](), .885, 'Special Designs', 'Long, low houses, each drawn for its own plot.', 5200, 5000, 2],
  [() => { const [p, t] = VIEWS[0][1](); return [p.clone().sub(t).multiplyScalar(.72).add(t), t]; }, 1, 'After sunset', 'Windows, pools and gardens light up across the hill.', 6000, 6000, 1.6]];
let T = null;
function startTour() { if (document.body.classList.contains('walking')) endWalk(false); close(); if (curT >= 0) pickType(curT); stopPlay(); rise = 999; clearView(); T = { i: -1 }; tourB.setAttribute('aria-pressed', 'true'); $('span', tourB).textContent = 'Stop the tour'; document.body.classList.add('touring'); cap.hidden = false; nextStop(); }
function nextStop() {
  const s = TOUR[++T.i]; if (!s) { stopTour(); goView(0); return; } const me = T, [p, t, fov] = s[0](); T.hold = 0; T.t0 = tNow; T.t1 = s[1]; T.fly = performance.now(); T.ms = still ? 1 : s[4]; T.drift = s[6];
  cap.classList.remove('on'); setTimeout(() => { if (T === me && T.i === TOUR.indexOf(s)) { $('b', cap).textContent = s[2]; $('p', cap).textContent = s[3]; $('i', cap).style.width = (T.i + 1) / TOUR.length * 100 + '%'; cap.classList.add('on'); } }, still ? 0 : s[4] * .55);
  if (still) setTime(s[1]); flyTo(p, t, s[4], fov || 32, () => { if (T === me) T.hold = performance.now() + s[5]; });
}
function stopTour() { if (!T) return; const low = cam.fov > 40; T = null; cancelAnimationFrame(fly); fly = 0; ctl.enabled = true; tourB.setAttribute('aria-pressed', 'false'); $('span', tourB).textContent = 'Take the tour'; document.body.classList.remove('touring'); cap.hidden = true; if (low) { const t = ctl.target.clone(); flyTo(from(t, 24, 34, far(420)), t, 1800, 32); } else setFov(32); }
function stepTour(n, dt) { if (!T.hold) { if (!still) setTime(lerp(T.t0, T.t1, ease(clamp((n - T.fly) / T.ms)))); return; } if (!still) { const o = cam.position.clone().sub(ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), T.drift * rad * dt); if (cam.fov > 40) { const d = ctl.target.clone().sub(cam.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), T.drift * rad * dt); ctl.target.copy(cam.position).add(d); } else cam.position.copy(ctl.target).add(o); cam.lookAt(ctl.target); } wake(); if (n > T.hold) nextStop(); }
tourB.addEventListener('click', () => T ? stopTour() : startTour()); canvas.addEventListener('pointerdown', () => { if (T) stopTour(); }); canvas.addEventListener('wheel', () => { if (T) stopTour(); }, { passive: true });

// ---------- frame ----------
function size() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight;
  if (portrait()) cam.setViewOffset(innerWidth, innerHeight, 0, curH ? innerHeight * .22 : 0, innerWidth, innerHeight); else cam.setViewOffset(innerWidth, innerHeight, shot === null ? -innerWidth * .03 : 0, innerHeight * .02, innerWidth, innerHeight); cam.updateProjectionMatrix(); wake(3); }
addEventListener('resize', size);
let last = performance.now(), slow = 0, tick = 0; const stat = { frames: 0, ms: 0 };
function frame(n) {
  requestAnimationFrame(frame); const real = Math.min(1, (n - last) / 1000), dt = Math.min(.05, real); last = n;
  if (dirty > 0 && document.hasFocus()) { slow = dt > .045 ? slow + 1 : Math.max(0, slow - 1); if (slow > 40 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); size(); slow = 0; } }
  if (play) { const t = tNow + dt / 16; if (t >= 1) { setTime(1); stopPlay(); } else setTime(t); }
  if (rise < 900) { rise += real * 34; if (rise > 118) rise = 999; placeHomes(true); }
  const ap = (o, k, to) => { const v = o[k].value; if (Math.abs(v - to) > .004) { o[k].value = still ? to : v + (to - v) * Math.min(1, dt * 6); wake(); } else o[k].value = to; }; ap(U, 'uFocus', focusTo); ap(U, 'uContour', conTo);
  if (W) stepWalk(dt); else if (T) stepTour(n, dt); else if (!fly) ctl.update();
  if (movers.length && !still && !document.hidden) { if ((tick ^= 1) || W || T || dirty > 0) wake(1); }
  if (dirty <= 0) return; dirty--; if (!W) ctl.target.y = clamp(ctl.target.y, 0, 130);
  U.uTime.value = still ? 3 : n / 1000 % 600; U.uRise.value = rise; drive(still ? 20 : n / 1000); const nr = W || cam.fov > 40 ? .25 : clamp(cam.position.distanceTo(ctl.target) * .012, .6, 12); if (Math.abs(nr - cam.near) > cam.near * .08) { cam.near = nr; cam.updateProjectionMatrix(); }
  placeHomes(false); fitShadow(); const t = performance.now(); renderer.render(scene, cam); drawPins(); stat.frames++; stat.ms = performance.now() - t;
}
size(); setTime(+(Q.get('t') || .76)); { const [p, t] = VIEWS[0][1](); cam.position.copy(still ? p : from(t, 78, 17, far(2900))); ctl.target.copy(t); ctl.update(); }
renderer.compile(scene, cam); load.classList.add('done'); requestAnimationFrame(frame); goView(0); if (!still) { cancelAnimationFrame(fly); flyTo(...VIEWS[0][1](), 4600); }
const want = D.types.indexOf(location.hash.slice(1)); if (want >= 0) setTimeout(() => pickType(want), still ? 0 : 4800);
if (shot !== null) { const [k, a, b] = shot.split(':'); if (k === 'home') { openHome(kinds[+a].list[+b]); $('[data-near]', card).click(); } else if (k === 'type') pickType(+a); else if (k === 'street') { const w = streetView(kinds[+a].list[+b].p); flyTo(...eyeOf(w), 0, 60); } else goView(+k); if (Q.get('lines')) conB.click(); placeHomes(true); wake(4); }
window.__ex = { cars: CR, startWalk, endWalk, startTour, stopTour, TOUR, U, scene, flyTo, streetView, eyeOf, get W() { return W; }, get T() { return T; }, keys, homes, kinds, cam, ctl, renderer, stat, openHome, pickType, goView, setTime, hit };
