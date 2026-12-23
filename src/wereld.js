import * as THREE from 'three';
import { Stapel, brick, C, mat } from './bricks.js';
import { tween, ease } from './tween.js';

let zaad = 7;
const rnd = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647; };
const kies = (a) => a[Math.floor(rnd() * a.length)];
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();

export const GROT_X = 128;

export class Wereld {
  constructor(licht) {
    this.root = new THREE.Group();
    this.st = new Stapel({ seg: licht ? 7 : 9, brok: 46 });
    this.golven = []; this.wolken = []; this.vuur = [];
    this.bouwLand(); this.bouwPohutukawa(-9.5, -10.5, 1); this.bouwPohutukawa(27, -9, 0.8); this.bouwPohutukawa(72, -11, 0.8); this.bouwPohutukawa(88, -12, 1);
    this.bouwHuisjes(); this.bouwGrot();
    this.root.add(this.st.bouw());
    const vlak = (k, x, z, b, d, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, d), new THREE.MeshStandardMaterial({ color: k, roughness: 0.55 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; this.root.add(m); return m; };
    vlak(0x1487a8, 40, -20, 700, 420, -1.5); this.gras = vlak(0x69b53f, 60, 114, 500, 220, -0.43); this.gras.visible = false;
    this.bouwWolken(); this.bouwBord();
    this.schapen = [[11.8, 8.6, 2.9], [-15, 9, 0.6], [20, 10.5, 3.6], [40, 11, 0.3], [47, 13, 2.4], [64, -11, 1], [82, 11.5, 2.9], [104, 12, 0.6]].map(([x, z, r], i) => { const s = maakSchaap(i === 2); s.position.set(x, 0.4, z); s.rotation.y = -r; s.userData.ei = 'schaap'; this.root.add(s); return s; });
    this.kiwi = maakKiwi(); this.kiwi.position.set(-2.6, 0.15, 12.4); this.kiwi.rotation.y = -0.55; this.kiwi.scale.setScalar(1.15); this.kiwi.userData.ei = 'kiwi'; this.root.add(this.kiwi);
    this.t = 0;
  }
  bouwLand() {
    const s = this.st;
    for (let x = -44; x < 150; x += 8) { // weg
      const k = 0x3f444c; s.zet(x, -0.4, 0, 8, 8, 0.4, k, 'tegel');
      s.zet(x, -0.02, 0, 3, 1, 0.06, C.wit, 'tegel');
      for (const z of [-3.6, 3.6]) s.zet(x, -0.05, z, 8, 1, 0.1, 0xd9d4c6, 'tegel').rand = 1;
    }
    for (let x = -46; x < 40; x += 4) { // gras vooraan met noppen
      for (let z = 6; z <= 22; z += 4) s.zet(x + 2, -0.4 + (rnd() < 0.14 && (Math.abs(x) > 14) ? 0.4 : 0), z, 4, 4, 0.4, mix(0x5fae3c, 0x86c84a, rnd()));
      for (let z = -6; z >= -14; z -= 4) s.zet(x + 2, -0.4 - (z === -14 ? 0.3 : 0), z, 4, 4, 0.4, mix(0xe6cd92, 0xf3deac, rnd()));
    }
    for (let x = 44; x < 150; x += 8) {
      for (const z of [8, 16]) s.zet(x, -0.4, z, 8, 8, 0.4, mix(0x56a53a, 0x7cc046, rnd()), 'tegel');
      const h = Math.min(1, (x - 44) / 50);
      s.zet(x, -0.4, -8, 8, 8, 0.4, mix(0x6fb43f, 0x4f9a38, rnd()), 'tegel');
      s.zet(x, -0.4, -16, 8, 8, 0.4 + Math.round(h * 5) * 0.4, mix(0x4f9a38, 0x3b8237, rnd()), 'tegel');
    }
    for (let x = -76; x < 160; x += 8) for (let z = -20; z >= -60; z -= 8) { // zee
      if (x > 60 && z > -28) continue;
      const g = s.zet(x, -1.1, z, 8, 8, 0.4, z === -20 ? 0x8fdcd6 : mix(0x1fa6b8, 0x0f7fb0, Math.min(1, (-z - 20) / 40) * 0.8 + rnd() * 0.2), 'tegel'); g.golf = rnd() * 6; this.golven.push(g);
    }
    // heuvels aan de overkant van de baai
    for (let x = -80; x < 170; x += 8) { const n = 2 + Math.round(2.4 + 2.2 * Math.sin(x * 0.07) + 1.6 * Math.sin(x * 0.19 + 1) + rnd()); for (let i = 0; i < n; i++) s.zet(x + rnd() * 2, -1 + i * 2.4, -72 + i * 2.2, 8, 8, 2.4, mix(0x2f6b3c, 0x7db65a, i / 8 + rnd() * 0.15), 'tegel'); }
    // begroeiing en stenen
    for (let i = 0; i < 80; i++) { const x = -40 + rnd() * 158, z = rnd() < 0.62 ? 6.6 + rnd() * 16 : -6 - rnd() * 5; if (Math.abs(x) < 15 && z > 0) continue; const zand = x < 40 && z < 0; s.zet(Math.round(x), 0, Math.round(z), 1, 1, 0.4, zand ? kies([C.wit, 0xd8c39a, C.roze]) : kies([C.wit, C.geel, C.rood, C.roze, C.donkergroen]), 'rond'); }
    for (let i = 0; i < 26; i++) { const x = 34 + rnd() * 84, z = rnd() < 0.22 ? 17 + rnd() * 3 : -8 - rnd() * 6; if (Math.abs(x - 58) < 7 && z < 0) continue; this.boompje(Math.round(x), Math.round(z), 1 + Math.floor(rnd() * 2)); }
    // vuurtoren
    for (let i = 0; i < 6; i++) s.zet(-25, -1 + i * 1.2, -24, 4 - (i > 3 ? 1 : 0), 4, 1.2, i % 2 ? C.wit : C.rood, 'rond');
    s.zet(-25, 6.2, -24, 2, 2, 1.2, 0xffe48a, 'rond'); s.zet(-25, 7.4, -24, 3, 3, 0.4, C.rood, 'rond');
  }
  boompje(x, z, n) { const s = this.st; s.zet(x, 0, z, 1, 1, 1.2, C.bruin, 'rond'); for (let i = 0; i <= n; i++) s.zet(x, 1.2 + i * 1.1, z, 3 - Math.min(1, i), 3 - Math.min(1, i), 1.2, mix(0x2f6b3c, 0x3f8f4a, i / 3), 'kegel'); }
  bouwPohutukawa(x, z, sch) {
    const s = this.st;
    for (let i = 0; i < 4; i++) s.zet(x + (i > 1 ? 0.5 : 0), i * 1.2, z, 2, 2, 1.2, C.bruin, 'rond');
    s.zet(x + 1.5, 3.8, z, 3, 1, 0.4, C.bruin); s.zet(x - 1.5, 3.4, z + 0.5, 3, 1, 0.4, C.bruin);
    const lagen = [[4.4, 5], [5.2, 6], [6, 6], [6.8, 5], [7.6, 3]];
    for (const [y, r] of lagen) { const n = Math.round(r * 2.2 * sch); for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + y * 1.7, q = r * (0.3 + 0.6 * Math.sqrt(rnd())); const px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q * 0.8;
      s.zet(px, y + rnd() * 0.3, pz, 3, 2, 0.4, mix(0x24603a, 0x3c8a4a, rnd()), 'steen', rnd() < 0.5 ? 0 : Math.PI / 2);
      for (let b = 0; b < 2; b++) s.zet(px + (rnd() - 0.5) * 2.4, y + 0.4 + rnd() * 0.5, pz + (rnd() - 0.5) * 2.4, 1, 1, 0.5, kies([0xd8232a, 0xe5343a, 0xb8141d]), 'rond');
    } }
  }
  bouwHuisjes() { const s = this.st; for (const [x, z, k] of [[-34, -13, C.wit], [38, -13, 0xffd98a], [-20, 21, C.azuur], [56, 15, C.wit], [96, 16, C.roze]]) {
    s.zet(x, 0, z, 5, 4, 1.2, k); s.zet(x, 1.2, z, 5, 4, 1.2, k); s.zet(x, 2.4, z + 1, 6, 3, 1.8, C.rood, 'helling'); s.zet(x, 2.4, z - 1.6, 6, 3, 1.8, C.rood, 'helling', Math.PI);
    s.zet(x - 1.2, 0, z + 2.05, 1, 0.3, 1.9, C.bruin, 'tegel'); s.zet(x + 1, 1, z + 2.05, 1.6, 0.3, 1, 0xffe9a8, 'tegel'); } }
  bouwGrot() {
    const s = this.st, X = GROT_X;
    for (let x = X; x < X + 40; x += 4) for (let z = -34; z <= 34; z += 4) {
      const binnen = Math.abs(z) < 5; const top = 24 - Math.abs(z) * 0.42 - Math.max(0, X + 6 - x) * 0.9 + rnd() * 4;
      if (x > X + 12 && Math.abs(z) < 26 && top < 12) continue;
      for (let y = binnen ? 9.6 : 0; y < top; y += 2.4) { if (x > X + 4 && y < top - 5 && Math.abs(z) < 30) continue; s.zet(x + rnd(), y, z + rnd() * 0.6, 4, 4, 2.4, y > top - 3 ? mix(0x3b7a3c, 0x5fa044, rnd()) : mix(0x4c4f58, 0x757a84, rnd()), y > top - 3 && x < X + 8 ? 'steen' : 'tegel'); }
    }
    const gat = new THREE.Mesh(new THREE.PlaneGeometry(12, 11), new THREE.MeshBasicMaterial({ color: 0x020308 })); gat.rotation.y = -Math.PI / 2; gat.position.set(X + 3.2, 5, 0); this.root.add(gat);
  }
  bouwWolken() { for (let i = 0; i < 14; i++) { const st = new Stapel({ seg: 7, schaduw: false }); for (let j = 0; j < 6; j++) st.zet((j - 2.5) * 2.2, Math.floor(rnd() * 2) * 1.2, rnd() * 3, 4, 4, 1.2, 0xffffff); const g = st.bouw(); g.position.set(-60 + i * 17, 21 + rnd() * 17, -62 - rnd() * 14); g.scale.setScalar(1.25); this.wolken.push(g); this.root.add(g); } }
  bouwBord() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d');
    x.fillStyle = '#7a4a21'; x.fillRect(0, 0, 512, 192); x.strokeStyle = '#ffe9a8'; x.lineWidth = 10; x.strokeRect(14, 14, 484, 164); x.fillStyle = '#fff3cf'; x.font = '600 74px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Waitomo →', 256, 100);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(8, 3, 0.4), [0, 0, 0, 0, 1, 0].map((v) => v ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }) : mat(C.bruin))); b.position.y = 8.2; g.add(b);
    for (const px of [-2.5, 2.5]) { const p = brick(1, 1, 8, C.bruin, 'rond'); p.position.set(px, 0, -0.5); g.add(p); } g.position.set(58, 0, -6.4); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); this.root.add(g);
  }
  // de blokjes schieten uit het cadeau en vallen op hun plek
  verschijn(kort) {
    const los = this.st.items.filter((it) => !it.golf && Math.abs(it.thuis.x) < 46);
    const m = Math.max(...los.map((i) => i.thuis.length()));
    const q = new THREE.Quaternion();
    los.forEach((it) => { it.schaal = 0; this.st.ververs(it); it.v0 = new THREE.Vector3(it.thuis.x * 0.25, 10 + rnd() * 10, it.thuis.z * 0.25); it.q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 5, rnd() * 5, rnd() * 5)); });
    const duur = kort ? 0.7 : 1.05, spreid = kort ? 0.5 : 2.1;
    const klaar = los.map((it) => tween(duur, (k, t) => {
      it.pos.lerpVectors(it.v0, it.thuis, Math.min(1, k)); it.pos.y = THREE.MathUtils.lerp(it.v0.y, it.thuis.y, ease.stuiter(t)) + Math.sin(t * Math.PI) * 3 * (1 - t);
      it.quat.slerpQuaternions(it.q0, it.thuisQ, Math.min(1, t * 1.25)); it.schaal = Math.min(1, t * 3); if (t >= 1) { it.pos.copy(it.thuis); it.quat.copy(it.thuisQ); } this.st.ververs(it);
    }, ease.uit, (it.thuis.length() / m) * spreid + (it.thuis.y * 0.07)));
    for (const o of [this.kiwi, ...this.schapen.slice(0, 3)]) { const s = o.scale.x || 1; const doel = o === this.kiwi ? 1.15 : 1; o.scale.setScalar(0.001); klaar.push(tween(0.6, (k) => o.scale.setScalar(Math.max(0.001, k * doel)), ease.veer, spreid + 0.3)); void s; }
    tween(0.01, () => { this.gras.visible = true; }, ease.lin, kort ? 0.4 : 1.7);
    void q; return Promise.all(klaar).then(() => this.st.rust());
  }
  verberg() { for (const it of this.st.items) if (!it.golf && Math.abs(it.thuis.x) < 46) { it.schaal = 0; this.st.ververs(it); } for (const o of [this.kiwi, ...this.schapen.slice(0, 3)]) o.scale.setScalar(0.001); }
  toon() { this.gras.visible = true; for (const it of this.st.items) { it.schaal = 1; it.pos.copy(it.thuis); it.quat.copy(it.thuisQ); this.st.ververs(it); } this.st.rust(); this.kiwi.scale.setScalar(1.15); this.schapen.forEach((s) => s.scale.setScalar(1)); }
  hop(o = this.kiwi, h = 1.3) { const y0 = o.userData.y0 ?? (o.userData.y0 = o.position.y); return tween(0.5, (k, t) => { o.position.y = y0 + Math.abs(Math.sin(t * Math.PI * 2)) * h * (1 - t * 0.5); if (t >= 1) o.position.y = y0; }, ease.lin); }
  update(dt) {
    this.t += dt;
    for (const g of this.golven) { g.pos.y = g.thuis.y + Math.sin(this.t * 0.9 + g.thuis.x * 0.12 + g.thuis.z * 0.2) * 0.22; this.st.ververs(g); }
    this.wolken.forEach((w, i) => { w.position.x += dt * (0.5 + i * 0.05); if (w.position.x > 190) w.position.x = -80; });
    const k = this.kiwi.userData; k.kop.rotation.z = Math.sin(this.t * 1.7) * 0.06 + (Math.sin(this.t * 0.6) > 0.93 ? -0.5 : 0);
    this.schapen.forEach((s, i) => { s.userData.kop.rotation.z = Math.max(0, Math.sin(this.t * 0.5 + i * 2)) * -0.35; });
  }
}

export function kerstmuts(sch = 1) {
  const g = new THREE.Group(); const rand = brick(2, 2, 0.4, C.wit, 'tegel'); const a = brick(2, 2, 0.6, C.rood, 'tegel'); a.position.y = 0.35; a.scale.set(0.86, 1, 0.86); const b = brick(1, 1, 0.6, C.rood, 'rond'); b.position.set(-0.25, 0.9, 0); const p = brick(1, 1, 0.4, C.wit, 'rond'); p.position.set(-0.5, 1.4, 0); p.scale.setScalar(0.8);
  g.add(rand, a, b, p); g.scale.setScalar(sch); return g;
}
export function maakSchaap(muts) {
  const g = new THREE.Group(); const wol = 0xf6f1e4;
  const z = (m, x, y, q) => { m.position.set(x, y, q); g.add(m); return m; };
  for (const [x, q] of [[-0.8, -0.5], [-0.8, 0.5], [0.8, -0.5], [0.8, 0.5]]) z(brick(1, 1, 0.8, 0x2a2a2d, 'tegel'), x, 0, q).scale.set(0.5, 1, 0.5);
  z(brick(3, 2, 1.2, wol), 0, 0.8, 0); z(brick(2, 2, 0.5, wol), 0, 2, 0);
  const kop = new THREE.Group(); kop.position.set(1.7, 1.9, 0); const k = brick(1, 1, 1, 0x2a2a2d, 'tegel'); kop.add(k); const pet = brick(1, 1, 0.4, wol); pet.position.y = 1; kop.add(pet);
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(0xffffff)); o.position.set(0.47, 0.62, s * 0.24); kop.add(o); const p = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mat(0x050505)); p.position.set(0.56, 0.62, s * 0.24); kop.add(p); }
  const m = kerstmuts(0.55); m.position.y = 1.35; m.visible = !!muts; kop.add(m); g.userData.muts = m; g.add(kop); g.userData.kop = kop; return g;
}
export function maakKiwi() {
  const g = new THREE.Group(); const br = 0x8a5a33; const z = (p, m, x, y, q) => { m.position.set(x, y, q); p.add(m); return m; };
  for (const s of [-0.5, 0.5]) { z(g, brick(1, 1, 0.8, C.oranje, 'tegel'), 0, 0.1, s).scale.set(0.3, 1, 0.3); z(g, brick(1, 1, 0.2, C.oranje, 'tegel'), 0.25, 0, s).scale.set(1, 1, 0.6); }
  z(g, brick(3, 2, 1.2, br), -0.3, 0.85, 0); z(g, brick(2, 2, 0.8, 0x9c6a3e), -0.3, 2.05, 0);
  const kop = new THREE.Group(); kop.position.set(1.1, 2.1, 0); z(kop, brick(2, 2, 1.1, 0x9c6a3e, 'tegel'), 0.1, 0, 0).scale.set(0.8, 1, 0.8);
  const sn = new THREE.Mesh(new THREE.ConeGeometry(0.17, 2, 12), mat(0xf0d9a8)); sn.rotation.z = -Math.PI / 2 - 0.35; sn.position.set(1.7, 0.12, 0); sn.castShadow = true; kop.add(sn);
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mat(0x0a0a0c, { roughness: 0.05 })); o.position.set(0.62, 0.66, s * 0.72); kop.add(o); }
  const m = kerstmuts(0.8); m.position.set(0, 1.08, 0); kop.add(m); g.add(kop); g.userData.kop = kop; return g;
}
export const LOK = {
  schaap: () => { const s = maakSchaap(); s.position.y = -1.2; const g = new THREE.Group(); g.add(s); return g; },
  eend: () => { const g = new THREE.Group(); const z = (m, x, y) => { m.position.set(x, y, 0); g.add(m); }; z(brick(3, 2, 0.8, C.geel), 0, -1); z(brick(2, 2, 1, C.geel), 0.5, -0.2); const b = brick(1, 1, 0.4, C.oranje, 'tegel'); z(b, 1.9, 0.1); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(0x101010)); o.position.set(1.2, 0.5, s * 0.96); g.add(o); } return g; },
  boom: () => { const g = new THREE.Group(); const z = (m, y) => { m.position.y = y; g.add(m); }; z(brick(1, 1, 0.8, C.bruin, 'rond'), -2); [4, 3, 2].forEach((w, i) => z(brick(w, w, 1.3, C.groen, 'kegel'), -1.2 + i * 1.05)); const p = brick(1, 1, 0.5, C.geel, 'rond'); z(p, 2.2); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat([C.rood, C.geel, C.azuur][i % 3])); const l = i % 3, r = 1.75 - l * 0.5; o.position.set(Math.cos(i * 2.4) * r, -0.9 + l * 1.05, Math.sin(i * 2.4) * r); g.add(o); } return g; },
  ijs: () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.4, 20), mat(0xd9964a)); c.rotation.x = Math.PI; c.position.y = -1; g.add(c); [[0xf7a8c4, 0.2, 2], [0xfff3d6, 1.1, 2]].forEach(([k, y, w]) => { const b = brick(w, w, 1, k, 'rond'); b.position.y = y; g.add(b); }); const k = brick(1, 1, 0.5, C.rood, 'rond'); k.position.y = 2.1; g.add(k); return g; },
  taart: () => { const g = new THREE.Group(); [[4, C.roze, -1.2], [3, C.wit, 0]].forEach(([w, k, y]) => { const b = brick(w, w, 1.2, k, 'rond'); b.position.y = y; g.add(b); }); const k = brick(1, 1, 1, C.azuur, 'rond'); k.position.y = 1.2; k.scale.set(0.5, 1, 0.5); g.add(k); const v = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb02e })); v.scale.y = 1.6; v.position.y = 2.5; g.add(v); return g; },
};

// Groot cadeau van blokjes voor het openingsscherm
export class Cadeau {
  constructor() {
    this.st = new Stapel({ seg: 10 }); const s = this.st;
    for (let y = 0; y < 5; y++) for (let x = -3; x <= 3; x += 2) for (let z = -3; z <= 3; z += 2) { if (y < 4 && Math.abs(x) < 3 && Math.abs(z) < 3) continue; const lint = Math.abs(x) === 1 && Math.abs(z) === 3 ? 0 : 0; void lint; s.zet(x, y * 1.2, z, 2, 2, 1.2, y === 4 ? 0xe5262e : 0xd0121b); }
    for (let y = 0; y < 5; y++) for (const [x, z] of [[0, 4.05], [0, -4.05], [4.05, 0], [-4.05, 0]]) s.zet(x, y * 1.2 + 0.02, z, x ? 0.3 : 1.6, x ? 1.6 : 0.3, 1.2, C.geel, 'tegel');
    s.zet(0, 6.02, 0, 8.4, 1.6, 0.42, C.geel, 'tegel'); s.zet(0, 6.03, 0, 1.6, 8.4, 0.42, C.geel, 'tegel');
    for (const [x, z, r] of [[-1.6, 0, 0.35], [1.6, 0, -0.35]]) { const a = s.zet(x, 6.7, z, 3, 2, 0.6, C.geel, 'steen'); a.quat.setFromEuler(new THREE.Euler(0, 0, -r * 1.4)); const b = s.zet(x * 1.25, 7.5, z, 2, 2, 0.5, 0xffd84d, 'tegel'); b.quat.setFromEuler(new THREE.Euler(0, 0, r * 2.2)); }
    s.zet(0, 6.5, 0, 2, 2, 1.2, 0xffb800, 'rond');
    this.root = this.st.bouw();
  }
  schud(t, k) { this.root.rotation.z = Math.sin(t * 34) * 0.045 * k; this.root.position.y = Math.abs(Math.sin(t * 17)) * 0.35 * k; }
  knal(rustig) {
    if (rustig) return tween(0.4, (k) => { this.root.scale.setScalar(Math.max(0.001, 1 - k)); });
    const G = 26; return Promise.all(this.st.items.map((it) => { const v = new THREE.Vector3(it.pos.x * (2 + Math.random() * 3), 12 + Math.random() * 13, it.pos.z * (2 + Math.random() * 3) + 3); const p = it.pos.clone(); const as = new THREE.Vector3().randomDirection(), w = 3 + Math.random() * 8, q0 = it.quat.clone(), dq = new THREE.Quaternion();
      return tween(2.2, (k) => { const t = k * 2.2; it.pos.set(p.x + v.x * t, p.y + v.y * t - (G * t * t) / 2, p.z + v.z * t); it.quat.copy(dq.setFromAxisAngle(as, w * t)).multiply(q0); it.schaal = 1 - Math.max(0, k - 0.6) / 0.4; this.st.ververs(it); }, ease.lin); }));
  }
}

// Lucht met zon en sterren; uSchemer 0 = dag, 1 = schemer
export function maakLucht() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uS: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform float uS; varying vec3 d; float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      void main(){ vec3 n=normalize(d); float y=n.y; vec3 dag=mix(vec3(.42,.76,.97),vec3(.05,.33,.80),smoothstep(-.02,.42,y)); vec3 av=mix(vec3(1.,.50,.22),vec3(.42,.17,.42),smoothstep(-.05,.18,y)); av=mix(av,vec3(.05,.05,.20),smoothstep(.10,.6,y));
      vec3 c=mix(dag,av,uS); vec3 z=normalize(vec3(-.35,mix(.42,.06,uS),-1.)); float a=max(0.,dot(n,z)); c+=mix(vec3(1.,.95,.8),vec3(1.,.45,.15),uS)*(pow(a,900.)*2.+pow(a,28.)*.32);
      vec3 q=floor(n*150.); float s=step(.9965,h(q)); c+=s*smoothstep(.5,1.,uS)*smoothstep(.12,.4,y)*vec3(.8,.9,1.); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
 }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), m); o.scale.setScalar(300); o.frustumCulled = false; o.renderOrder = -10; return o;
}
