import * as THREE from 'three';
import { DELEN, naarSpook } from './lys.js';
import { LOK } from './wereld.js';
import { brick } from './bricks.js';
import { tween, ease, wacht } from './tween.js';
import { klank, tril } from './audio.js';

const LOKTEKST = {
  schaap: 'Een schaap eronder? Dan rijdt Lys alleen nog waar gras is.',
  ijs: 'Een ijsje smelt. Het is hier zomer met kerst, weet je nog?',
  eend: 'Een eend. Handig op de veerboot, niet hier.',
  boom: 'Een kerstboom? Gezellig, maar het tocht.',
  taart: 'Eerst bouwen, dan taart.',
};
const LOKKERS = { 0: ['schaap'], 1: ['ijs', 'schaap'], 2: ['boom', 'eend'], 3: ['ijs', 'taart'], 4: ['eend', 'schaap'], 5: ['taart', 'boom'], 6: ['schaap', 'ijs'] };
const PLEK = [[0, 1, 2], [2, 0, 1], [1, 2, 0], [0, 2, 1], [2, 1, 0], [1, 0, 2], [2, 0, 1]];
const v = new THREE.Vector3(), v2 = new THREE.Vector3(), q0 = new THREE.Quaternion();

export class Spel {
  constructor({ scene, camera, lys, wereld, zeg, opslaan, klaar, rustig }) {
    Object.assign(this, { scene, camera, lys, wereld, zeg, opslaan, klaar, rustig });
    this.spookMat = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.4, depthWrite: false });
    this.spoken = new Map(); this.bak = []; this.gekozen = null; this.sleep = null; this.actief = false; this.t = 0; this.stil = 0; this.mis = 0; this.totaal = 0; this.vonken = [];
    this.blad = brick(12, 4, 0.4, 0xfff1d0); this.blad.castShadow = false; this.blad.visible = false; scene.add(this.blad);
    const g = new THREE.BoxGeometry(0.34, 0.34, 0.34);
    this.vonkMesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.3 }), 90); this.vonkMesh.count = 0; this.vonkMesh.frustumCulled = false; scene.add(this.vonkMesh);
  }
  begin(geplaatst = []) {
    this.gedaan = new Set(); this.actief = true; this.totaal = 0;
    for (const id of geplaatst) { const d = DELEN.find((x) => x.id === id); if (d) { this.lys.voegToe(d, d.maak()); this.gedaan.add(id); } }
    this.stap();
  }
  kandidaten() { return DELEN.filter((d) => !this.gedaan.has(d.id) && d.na.every((n) => this.gedaan.has(n))); }
  stap() {
    this.stil = 0; this.mis = 0; this.gekozen = null; this.sleep = null; this.dubbel = null;
    for (const s of this.spoken.values()) s.removeFromParent(); this.spoken.clear();
    const k = this.kandidaten(); if (!k.length) { this.actief = false; this.leegBak(); this.blad.visible = false; this.klaar(); return; }
    for (const d of k) { const o = naarSpook(d.maak(), this.spookMat); o.position.set(...d.slot); o.scale.setScalar(1.004); o.traverse((x) => { x.renderOrder = 3; }); this.scene.add(o); this.spoken.set(d.id, o); }
    const n = this.gedaan.size; this.leegBak();
    const inhoud = [...k.map((d) => ({ deel: d })), ...LOKKERS[n].map((l) => ({ lok: l }))].slice(0, 3);
    PLEK[n].forEach((plek, i) => {
      const it = inhoud[i]; if (!it) return;
      const m = it.deel ? it.deel.maak() : LOK[it.lok](); const houder = new THREE.Group(); houder.add(m);
      const doos = new THREE.Box3().setFromObject(m); doos.getCenter(v); m.position.sub(v); doos.getSize(v2);
      Object.assign(it, { obj: houder, plek, maat: Math.max(v2.x, v2.y * 0.95, v2.z), schaal: 0, geneigd: new THREE.Vector3(), los: 0, wip: 0, midden: v.clone().negate() });
      m.traverse((q) => { q.castShadow = false; }); this.scene.add(houder); this.bak.push(it);
      tween(0.5, (q) => { it.schaal = q; }, ease.veer, 0.08 * plek + 0.1);
    });
    this.bak.sort((a, b) => a.plek - b.plek);
    this.zeg(this.opdracht = { 0: 'Lys mist nog wat. Pak een blokje en zet het op de oplichtende plek.', 1: 'Eén as eronder. Nu de andere.', 2: 'Ze rolt! Nu een huisje erop.', 3: 'Mooi strak. Tijd voor ramen.', 4: 'Uitzicht geregeld. Er moet nog een dak op.', 5: 'Droog én zonnepaneel. Wat hoort er nog op dat dak?', 6: 'Nog één blokje. Het belangrijkste.' }[n]);
  }
  leegBak() { for (const b of this.bak) b.obj.removeFromParent(); this.bak = []; }
  // plek van een vakje in de bak, in wereldcoördinaten
  vak(i, uit) {
    const c = this.camera, d = 13, h = 2 * d * Math.tan(THREE.MathUtils.degToRad(c.fov / 2)), b = h * c.aspect;
    const breed = Math.min(b, h * 0.95), cel = breed / 3.15;
    const y = c.aspect < 0.8 ? -h * 0.315 : -h * 0.335;
    uit.set((i - 1) * cel, y, -d).applyMatrix4(c.matrixWorld); return Math.min(cel * 0.74, h * 0.2);
  }
  scherm(p, uit = {}) { v.copy(p).project(this.camera); uit.x = (v.x * 0.5 + 0.5) * innerWidth; uit.y = (-v.y * 0.5 + 0.5) * innerHeight; return uit; }
  slotScherm(d) { const o = this.spoken.get(d.id); new THREE.Box3().setFromObject(o).getCenter(v2); return this.scherm(v2, {}); }
  dichtst(x, y) { let b = null, m = 1e9; for (const d of this.kandidaten()) { const s = this.slotScherm(d), a = Math.hypot(s.x - x, s.y - y); if (a < m) { m = a; b = d; } } return [b, m]; }
  neer(x, y) {
    if (!this.actief || this.bezig) return false;
    let t = null, m = 1e9;
    for (const b of this.bak) { const maat = this.vak(b.plek, v2); const s = this.scherm(v2, {}); this.scherm(v2.clone().add(v.set(maat / 2, 0, 0).applyQuaternion(this.camera.quaternion)), (this._e = {})); const r = Math.max(44, Math.abs(this._e.x - s.x) * 1.35); const a = Math.hypot(s.x - x, s.y - y); if (a < r && a < m) { m = a; t = b; } }
    if (t) { this.stil = 0; this.kies(t); this.sleep = { b: t, x0: x, y0: y, x, y, ver: false }; return true; }
    if (this.gekozen) { const [d, a] = this.dichtst(x, y); if (a < Math.max(90, innerWidth * 0.22)) { this.probeer(this.gekozen, d); return true; } }
    return false;
  }
  beweeg(x, y) { const s = this.sleep; if (!s) return; s.x = x; s.y = y; if (Math.hypot(x - s.x0, y - s.y0) > 12) s.ver = true; }
  los() {
    const s = this.sleep; if (!s) return; this.sleep = null; if (!s.ver) return;
    const [d, a] = this.dichtst(s.x, s.y - 26); if (a < Math.max(110, innerWidth * 0.26)) this.probeer(s.b, d); 
  }
  kies(b) { if (this.gekozen !== b) { this.gekozen = b; klank.pak(); tril(6); } else if (this.kandidaten().length === 1 && b.deel) this.dubbel = b; }
  toets(k) {
    if (!this.actief || this.bezig) return;
    if (k >= '1' && k <= '3') { const b = this.bak.find((x) => x.plek === +k - 1); if (b) this.kies(b); }
    if (k === 'Enter' && this.gekozen) this.probeer(this.gekozen, this.kandidaten()[0]);
  }
  async probeer(b, d) {
    if (this.bezig || !this.actief) return; this.sleep = null;
    if (!b.deel) { this.mis++; this.stil = 0; klank.fout(); tril([20, 40, 20]); this.zeg(LOKTEKST[b.lok]); const st = this.gedaan.size; wacht(4.5).then(() => { if (this.actief && this.gedaan.size === st) this.zeg(this.opdracht); }); this.gekozen = null; tween(0.5, (k, t) => { b.wip = Math.sin(t * 26) * 0.35 * (1 - t); }, ease.lin); return; }
    const vorm = (x) => x.id.slice(0, 2); if (vorm(b.deel) !== vorm(d)) d = b.deel; // assen zijn uitwisselbaar
    if (b.deel.id !== d.id) { const ander = this.bak.find((x) => x.deel?.id === d.id); if (ander) ander.deel = b.deel; b.deel = d; }
    await this.plaats(b, d);
  }
  async plaats(b, d) {
    if (this.gedaan.has(d.id)) return;
    this.bezig = true; this.sleep = null; b.vliegt = true; const o = b.obj, van = o.position.clone(), s0 = o.scale.x, r0 = o.quaternion.clone(); const doel = new THREE.Vector3(...d.slot).sub(b.midden);
    const sp = this.spoken.get(d.id);
    await tween(this.rustig ? 0.2 : 0.42, (k) => { o.position.lerpVectors(van, doel, k); o.position.y += Math.sin(k * Math.PI) * 2.2; o.scale.setScalar(THREE.MathUtils.lerp(s0, 1, k)); o.quaternion.slerpQuaternions(r0, q0, k); }, ease.inuit);
    sp?.removeFromParent(); this.spoken.delete(d.id); o.removeFromParent(); this.bak = this.bak.filter((x) => x !== b);
    const deel = d.maak(); this.lys.voegToe(d, deel); this.gedaan.add(d.id); this.opslaan([...this.gedaan]);
    klank.klik(this.gedaan.size); tril(14); this.spat(doel); this.wereld.hop();
    const V = this.lys.vering; tween(0.45, (k, t) => { const q = Math.sin(t * 18) * 0.05 * (1 - t); V.scale.set(1 + q * 0.4, 1 - q, 1 + q * 0.4); if (t >= 1) V.scale.setScalar(1); }, ease.lin);
    await tween(0.28, () => {}, ease.lin); this.bezig = false; this.stap();
  }
  spat(p) { const kl = [0xffc61a, 0xd8232a, 0x19a7a8, 0xffffff, 0x6fb43f]; const n = this.rustig ? 0 : 26; for (let i = 0; i < n; i++) this.vonken.push({ p: p.clone().add(v.set((Math.random() - 0.5) * 5, 0.5, 2.4)), v: new THREE.Vector3((Math.random() - 0.5) * 11, 5 + Math.random() * 9, 2 + Math.random() * 6), r: Math.random() * 6, l: 1, k: kl[i % 5] }); }
  async zelf() { // Lys bouwt zichzelf af
    if (this.auto) return; this.auto = true;
    while (this.actief) { if (!this.bezig) { const b = this.bak.find((x) => x.deel); if (b) await this.plaats(b, b.deel); else break; } else await tween(0.1, () => {}, ease.lin); }
    this.auto = false;
  }
  update(dt) {
    this.t += dt;
    if (this.dubbel) { const b = this.dubbel; this.dubbel = null; if (this.gekozen === b) this.probeer(b, b.deel); }
    if (this.actief) {
      const c = this.camera, H = 2 * 16.5 * Math.tan(THREE.MathUtils.degToRad(c.fov / 2)), B = Math.min(H * c.aspect, H * 0.95); this.blad.visible = true; this.blad.scale.setScalar((B * 0.98) / 12); this.blad.position.set(0, (c.aspect < 0.8 ? -0.375 : -0.4) * H, -16.5).applyMatrix4(c.matrixWorld); this.blad.quaternion.copy(c.quaternion).multiply(BQ);
      if (!this.bezig) { this.stil += dt; this.totaal += dt; }
      this.spookMat.opacity = (this.gekozen ? 0.62 : 0.42) + Math.sin(this.t * 5) * 0.16;
      const hint = this.stil > 7 || this.mis >= 2;
      for (const b of this.bak) {
        if (b.vliegt) continue; const maat = this.vak(b.plek, v2); const o = b.obj; const s = (maat / b.maat) * b.schaal;
        const s1 = this.gekozen === b; if (s1) v2.add(v.set(0, maat * 0.16, 0).applyQuaternion(this.camera.quaternion));
        if (hint && b.deel && !this.gekozen) v2.add(v.set(0, Math.abs(Math.sin(this.t * 5)) * maat * 0.2, 0).applyQuaternion(this.camera.quaternion));
        if (this.sleep?.b === b && this.sleep.ver) {
          const sl = this.sleep; const [d, a] = this.dichtst(sl.x, sl.y - 26); const pak = b.deel && a < 70;
          const diep = v.set(...(d?.slot || [0, 3, 0])).project(this.camera).z; v2.set((sl.x / innerWidth) * 2 - 1, -((sl.y - 26) / innerHeight) * 2 + 1, diep - 0.0008).unproject(this.camera);
          if (pak) { const w = (b.deel.id.slice(0, 2) === d.id.slice(0, 2) ? d : b.deel); v2.lerp(v.set(...w.slot).sub(b.midden), 0.65); }
          b.los = Math.min(1, b.los + dt * 7);
        } else b.los = Math.max(0, b.los - dt * 7);
        const e = 1 - Math.exp(-dt * (this.sleep?.b === b ? 26 : 12)); if (!b.er) { o.position.copy(v2); b.er = true; } else o.position.lerp(v2, e);
        o.scale.setScalar(Math.max(0.001, THREE.MathUtils.lerp(s * (s1 ? 1.12 : 1), 0.96, b.los)));
        o.rotation.set(0, (b.deel ? Math.sin(this.t * 0.9 + b.plek) * 0.5 - 0.25 : this.t * 0.8) * (1 - b.los), b.wip);
      }
      if (this.stil > 26 && !this.sleep) { const b = this.bak.find((x) => x.deel); if (b && !this.bezig) { this.zeg('Kiwi helpt even.'); klank.kiwi(); this.wereld.hop(undefined, 2.4); this.plaats(b, b.deel); } }
    }
    let n = 0; for (const p of this.vonken) { p.v.y -= 26 * dt; p.p.addScaledVector(p.v, dt); if (p.p.y < 0.15) { p.p.y = 0.15; p.v.y *= -0.35; p.v.x *= 0.6; p.v.z *= 0.6; } p.l -= dt * 0.75; if (p.l > 0 && n < 90) { M.compose(p.p, Q.setFromEuler(E.set(p.r + p.p.x, p.r, p.p.z)), S.setScalar(Math.min(1, p.l * 3))); this.vonkMesh.setMatrixAt(n, M); this.vonkMesh.setColorAt(n, K.setHex(p.k)); n++; } }
    this.vonken = this.vonken.filter((p) => p.l > 0); this.vonkMesh.count = n; this.vonkMesh.instanceMatrix.needsUpdate = true; if (this.vonkMesh.instanceColor) this.vonkMesh.instanceColor.needsUpdate = true;
  }
}
const BQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.75);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), K = new THREE.Color();
