import * as THREE from 'three';
import { Stapel, C } from './bricks.js';
import { tween, ease, wacht } from './tween.js';
import { klank, tril } from './audio.js';

// Verdeelt een willekeurige code in groepen en regels die op het scherm passen.
export function regels(code, max) {
  let g = code.trim().split(/[-\s]+/).filter(Boolean); if (g.length === 1 && g[0].length > 6) g = g[0].match(/.{1,4}/g);
  g = g.flatMap((s) => (s.length > max ? s.match(new RegExp(`.{1,${max}}`, 'g')) : [s]));
  if (g.length > 1 && g.at(-1).length === 1 && g.at(-2).length < max) { const l = g.pop(); g[g.length - 1] += l; }
  const r = [[]]; for (const s of g) { const l = r.at(-1); if (l.length && l.join(' ').length + 1 + s.length > max) r.push([s]); else l.push(s); } return r.map((l) => l.join(' '));
}
const D = 30, vs = `attribute vec3 doel; attribute vec4 info; uniform float uT,uIn,uPx,uSpiegel,uDim,uZaai,uWater; uniform vec3 uVinger; varying float a; varying float w;
void main(){ float k=clamp((uT-info.x)/1.5,0.,1.); k=k<.5?4.*k*k*k:1.-pow(-2.*k+2.,3.)/2.; vec3 p=mix(position,doel,k*info.w);
 float drijf=(1.-k*info.w); p.x+=sin(uZaai*.5+info.y*20.)*.35*drijf+sin(k*3.1416)*sin(info.y*40.)*2.2*info.w; p.y+=cos(uZaai*.4+info.y*33.)*.3*drijf+sin(k*3.1416)*(1.+sin(info.y*70.))*1.1*info.w;
 vec2 dv=p.xy-uVinger.xy; float vf=exp(-dot(dv,dv)*.28)*uVinger.z; p.xy+=normalize(dv+.0001)*vf*.9;
 if(uSpiegel>.5){ p.y=2.*uWater-p.y; p.x+=sin(p.y*3.+uZaai*2.)*.16; }
 float tw=.62+.38*sin(uZaai*(1.2+info.y*2.5)+info.y*60.); a=smoothstep(info.y*.75,info.y*.75+.25,uIn)*mix(tw,mix(1.,tw,.25),k*info.w)*mix(1.,uDim,info.w)+vf*.6; a*=mix(1.,.3,uSpiegel); w=info.y;
 vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=info.z*uPx*(1.+.5*vf); }`;
const fs = `varying float a; varying float w; void main(){ float r=length(gl_PointCoord-.5)*2.; float g=pow(max(0.,1.-r),2.6)*.75+smoothstep(.34,.12,r); vec3 c=mix(vec3(.30,.95,.80),vec3(.28,.78,1.),fract(w*7.)); c=mix(c,vec3(.93,1.,.97),smoothstep(.3,.0,r)*.75); gl_FragColor=vec4(c*g*a,1.); }`;

export class Grot {
  constructor({ camera, lys, licht }) {
    this.camera = camera; this.lys = lys; this.licht = licht; this.root = new THREE.Group(); this.root.visible = false; this.t = 0; this.muur = null;
    this.gloed = new THREE.PointLight(0x4ff0d8, 0, 90, 1.1); this.gloed.position.set(0, 6, -20); this.root.add(this.gloed);
    this.warm = new THREE.PointLight(0xffc070, 0, 40, 1.3); this.root.add(this.warm);
    this.u = { uT: { value: 0 }, uIn: { value: 0 }, uPx: { value: 1 }, uSpiegel: { value: 0 }, uDim: { value: 1 }, uZaai: { value: 0 }, uWater: { value: -5 }, uVinger: { value: new THREE.Vector3(0, 0, 0) } };
  }
  maat() { const c = this.camera; this.h = 2 * D * Math.tan(THREE.MathUtils.degToRad(c.fov / 2)); this.b = this.h * c.aspect; this.perPx = this.h / innerHeight; }
  bouwMuur() {
    this.muur?.removeFromParent(); this.steen?.removeFromParent(); this.maat(); const { h, b } = this; const st = new Stapel({ seg: 7, schaduw: false }); let z = 11; const r = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    const g = (y) => [0x171d2b, 0x1d2536, 0x222b3d, 0x141925][Math.floor(r() * 4)] + 0 * y;
    for (let laag = 0; laag < 4; laag++) { const f = 1 + laag * 0.24, zz = -laag * 7 - 2; const B = b * f, HH = h * f; const s = 1.6 + laag * 0.6;
      for (let x = -B / 2 - s; x < B / 2 + s; x += s) { const rand = Math.abs(x) / (B / 2); const n = Math.round((HH * (0.035 + 0.13 * rand ** 3) + r() * r() * HH * 0.085) / s); for (let i = -1; i < n; i++) { const punt = i === n - 1, q = st.zet(x, HH / 2 - i * s + (punt ? s : 0), zz + r(), s, s, s, g(), punt ? 'kegel' : 'tegel'); if (punt) q.quat.set(1, 0, 0, 0); } }
      for (const kant of [-1, 1]) for (let y = -HH / 2; y < HH / 2; y += s) { const n = Math.round((B * (0.02 + 0.05 * Math.abs(Math.sin(y * 0.5 + laag))) + r() * s) / s); for (let i = 0; i < n; i++) st.zet(kant * (B / 2 - i * s), y, zz + r(), s, s, s, g(), 'tegel'); } }
    // een steen per vorm: maten zijn per laag gelijk, dus weinig tekenopdrachten
    this.muur = st.bouw(); this.root.add(this.muur);
    const staand = b < h; this.waterY = -h * (staand ? (h / b > 1.95 ? 0.4 : 0.42) : 0.36); this.u.uWater.value = this.waterY + 0.4;
    const s2 = new Stapel({ seg: 9, schaduw: false }); const lb = Math.min(b * (h / b > 1.95 ? 0.56 : 0.45), h * (staand ? 0.42 : 0.36)); const laag2 = innerHeight < 480; this.lysX = laag2 ? -b * 0.36 : 0; this.lysSchaal = (laag2 ? b * 0.2 : lb) / 13;
    for (let i = -4; i <= 4; i++) for (let j = -1; j <= 1; j++) s2.zet(i * 2, -0.4 - Math.abs(i) * 0.05, j * 2, 2, 2, 0.4, [0x3b4356, 0x30384a, 0x465066][Math.floor(r() * 3)]);
    this.steen = s2.bouw(); this.steen.scale.setScalar(this.lysSchaal); this.steen.position.set(this.lysX, this.waterY, 2); this.root.add(this.steen);
  }
  // Legt de glimwormen precies onder de echte tekst in de pagina.
  zaai(tekens, zuiden) {
    this.maat(); const n = this.licht ? 2600 : 4600, extra = this.licht ? 420 : 800; const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; const x = c.getContext('2d', { willReadFrequently: true });
    const per = []; for (const t of tekens) { x.clearRect(0, 0, c.width, c.height); x.font = t.font; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.fillText(t.teken, t.x, t.y); const x0 = Math.max(0, Math.floor(t.x - 2)), y0 = Math.max(0, Math.floor(t.y - t.px * 1.1)), w = Math.ceil(t.b + 4), h = Math.ceil(t.px * 1.4); const d = x.getImageData(x0, y0, Math.max(1, w), Math.max(1, h)).data; const p = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 120) p.push([x0 + i, y0 + j]); per.push(p); }
    const tot = per.reduce((s, p) => s + p.length, 0) || 1; const pos = [], doel = [], info = [];
    const W = (px, py) => [(px - innerWidth / 2) * this.perPx, -(py - innerHeight / 2) * this.perPx, 0];
    const plafond = () => { const q = Math.random(); return [(Math.random() - 0.5) * this.b * 1.05, this.h * (0.5 - q * q * 0.66), -Math.random() * 5]; };
    this.start = []; per.forEach((p, i) => { const del = (i / Math.max(1, per.length)) * 4.2; this.start.push(del); const m = Math.max(24, Math.round((p.length / tot) * n)); if (!p.length) return; for (let k = 0; k < m; k++) { const [a, b2] = p[Math.floor(((k + Math.random()) / m) * p.length)]; pos.push(...plafond()); const q = W(a + Math.random() - 0.5, b2 + Math.random() - 0.5); q[2] = 0; doel.push(...q); info.push(del + Math.random() * 0.35, Math.random(), 0, 1); } });
    const px = tekens[0]?.px || 30; const groot = Math.max(3.2, Math.min(9, px * 0.17)); for (let i = 2; i < info.length; i += 4) info[i] = groot * (0.7 + Math.random() * 0.6);
    for (const [zx, zy, g] of zuiden) { pos.push(...plafond()); doel.push(...W(zx, zy)); info.push(6.2 + Math.random(), 0.2 + Math.random() * 0.2, g, 1); }
    for (let i = 0; i < extra; i++) { const p = plafond(); pos.push(...p); doel.push(...p); info.push(0, Math.random(), 2.5 + Math.random() ** 3 * 11, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('doel', new THREE.Float32BufferAttribute(doel, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 4));
    this.punten?.removeFromParent(); this.spiegel?.removeFromParent(); this.draad?.removeFromParent();
    const maak = (sp) => { const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...this.u, uSpiegel: { value: sp } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }); const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = sp ? 1 : 5; return o; };
    this.punten = maak(0); this.spiegel = maak(1); this.root.add(this.punten, this.spiegel);
    // zijden draadjes van de glimwormen
    const dp = [], dc = []; for (let i = 0; i < (this.licht ? 70 : 150); i++) { const [a, b2, c2] = plafond(); if (b2 < this.h * 0.22) continue; const l = 0.6 + Math.random() * 2.4; dp.push(a, b2, c2, a, b2 - l, c2); dc.push(0.10, 0.34, 0.32, 0, 0.02, 0.03); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dg.setAttribute('color', new THREE.Float32BufferAttribute(dc, 3)); this.draadMat ??= new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); this.draad = new THREE.LineSegments(dg, this.draadMat); this.root.add(this.draad);
  }
  zetLys() { const l = this.lys; this.root.add(l.root); l.root.scale.setScalar(this.lysSchaal); l.root.rotation.set(0, -0.32, 0); l.root.position.set(this.lysX - this.lysSchaal * 0.8, this.waterY + 0.18 * this.lysSchaal, 2); this.warm.position.set(this.lysX + this.lysSchaal * 9, this.waterY + 3, 6); }
  async open(kort, tussen) {
    this.u.uT.value = -1; this.u.uIn.value = 0; this.u.uDim.value = 1; this.lamp(1);
    klank.grot(); if (!kort) { klank.druppel(); await wacht(1.1); klank.druppel(); }
    tween(kort ? 0.8 : 3, (k) => { this.u.uIn.value = k; this.gloed.intensity = 120 * k; }, ease.lin); await wacht(kort ? 0.3 : 2.4); tussen('kijk');
    if (!kort) await wacht(1.6); klank.lampUit(); this.lamp(0.0); tussen('stil'); if (!kort) await wacht(0.6);
    const D2 = kort ? 2.4 : 6.4; let vorige = -1; await tween(D2, (k) => { this.u.uT.value = k * 6.2; const i = this.start.findLastIndex((s) => s + 1.1 <= this.u.uT.value); if (i > vorige) { vorige = i; klank.worm(i, this.start.length); } }, ease.lin);
    klank.slot(); tril(30); tween(1.4, (k) => { this.gloed.intensity = 120 + 260 * Math.sin(k * Math.PI); }, ease.lin); await wacht(0.7); tussen('code');
    tween(1.4, (k) => { this.u.uDim.value = 1 - 0.62 * k; }, ease.sinus); tween(6, (k) => { this.u.uT.value = 6.2 + 3.5 * k; }, ease.lin); await wacht(0.9); klank.lampen(); tween(1.2, (k) => this.lamp(k), ease.uit); tussen('klaar');
  }
  lamp(k) { this.lys.licht(k * 0.85); this.warm.intensity = 130 * k; }
  direct() { this.u.uT.value = 12; this.u.uIn.value = 1; this.u.uDim.value = 0.38; this.gloed.intensity = 120; this.lamp(1); }
  vinger(x, y) { this.u.uVinger.value.set((x - innerWidth / 2) * this.perPx, -(y - innerHeight / 2) * this.perPx, 1); }
  update(dt, dpr) { this.t += dt; this.u.uZaai.value = this.t; this.u.uPx.value = dpr; this.u.uVinger.value.z *= Math.exp(-dt * 1.8); if (this.draadMat) this.draadMat.opacity = this.u.uIn.value; }
}
void C;
export { D as GROT_D };
