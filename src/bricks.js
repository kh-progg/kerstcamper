import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Eén eenheid = één nopafstand. Een steen is 1,2 hoog, een plaat 0,4.
export const H = 1.2, P = 0.4;
const GAP = 0.025, STUD_R = 0.3, STUD_H = 0.2;

export const C = {
  wit: 0xf4f1ea, creme: 0xf1dfb8, rood: 0xd0121b, donkerrood: 0x8f0f17, geel: 0xffc61a, oranje: 0xf58220,
  groen: 0x159447, donkergroen: 0x0b5a33, limoen: 0x9dcb3b, blauw: 0x0b63c4, azuur: 0x3fb2e8, donkerblauw: 0x16305c,
  zwart: 0x1d1f22, grijs: 0x9aa1a6, donkergrijs: 0x565c62, bruin: 0x6d3f22, zand: 0xe2c78d, roze: 0xf48fb1,
  huid: 0xffcf33, turquoise: 0x18b7ac, goud: 0xe0a526,
};

const cache = new Map();
const norm = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };

function studs(w, d, h, seg) {
  const out = [];
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
    const pts = (seg > 9 ? [[0, STUD_H], [STUD_R - 0.045, STUD_H], [STUD_R, STUD_H - 0.045], [STUD_R, 0]] : [[0, STUD_H], [STUD_R - 0.03, STUD_H], [STUD_R, 0]]).map(([a, b]) => new THREE.Vector2(a, b));
    const g = new THREE.LatheGeometry(pts.reverse(), seg);
    g.translate(x + 0.5 - w / 2, h - 0.01, z + 0.5 - d / 2);
    out.push(norm(g));
  }
  return out;
}

// soort: 'steen' (noppen), 'tegel' (glad), 'rond' (cilinder), 'kegel', 'helling'
export function brickGeo(w, d, h, soort = 'steen', seg = 14) {
  const id = [w, d, h, soort, seg].join();
  if (cache.has(id)) return cache.get(id);
  let parts;
  if (soort === 'rond' || soort === 'kegel') {
    const r = w / 2 - GAP, t = soort === 'kegel' ? r * 0.45 : r, b = 0.05;
    const pts = [[0, 0], [r - b, 0], [r, b], [t, h - b], [t - b, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y));
    parts = [norm(new THREE.LatheGeometry(pts, Math.max(16, seg)))];
    if (soort === 'kegel') parts.push(...studs(1, 1, h, seg)); else parts.push(...studs(w, w, h, seg));
  } else if (soort === 'helling') {
    // schuine kant naar +z
    const s = new THREE.Shape();
    const a = d / 2 - GAP, lip = 0.18, top = Math.min(1, d / 2);
    s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, lip); s.lineTo(-a + top, h); s.lineTo(-a, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w - GAP * 2, bevelEnabled: false });
    g.translate(0, 0, -(w / 2 - GAP)); g.rotateY(-Math.PI / 2);
    parts = [norm(g)];
  } else {
    const g = new RoundedBoxGeometry(w - GAP * 2, h - 0.012, d - GAP * 2, seg > 9 ? 2 : 1, Math.min(0.05, h / 4));
    g.translate(0, h / 2, 0);
    parts = [norm(g)];
    if (soort === 'steen') parts.push(...studs(w, d, h, seg));
  }
  const g = mergeGeometries(parts);
  g.computeBoundingSphere();
  cache.set(id, g);
  return g;
}

export const plastic = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.9 });

const mats = new Map();
export function mat(kleur, extra) {
  const id = kleur + JSON.stringify(extra || 0);
  if (!mats.has(id)) { const m = plastic.clone(); m.color.set(kleur); if (extra) m.setValues(extra); mats.set(id, m); }
  return mats.get(id);
}

export function brick(w, d, h, kleur, soort = 'steen', extra) {
  const m = new THREE.Mesh(brickGeo(w, d, h, soort), mat(kleur, extra));
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Verzamelt losse stenen en tekent ze per vorm in één keer (InstancedMesh).
// Elke steen blijft los te bewegen via zijn handvat { pos, quat, schaal }.
export class Stapel {
  constructor(o = {}) { this.o = o; this.items = []; this.groep = new THREE.Group(); }
  zet(x, y, z, w, d, h, kleur, soort = 'steen', draai = 0) {
    const it = { pos: new THREE.Vector3(x, y, z), quat: new THREE.Quaternion().setFromAxisAngle(Y, draai), schaal: 1, w, d, h, kleur, soort };
    it.thuis = it.pos.clone(); it.thuisQ = it.quat.clone();
    this.items.push(it);
    return it;
  }
  bouw() {
    const per = new Map();
    for (const it of this.items) {
      const id = [it.w, it.d, it.h, it.soort, this.o.brok ? Math.floor((it.pos.x + 46) / this.o.brok) : 0].join();
      (per.get(id) || per.set(id, []).get(id)).push(it);
    }
    for (const lijst of per.values()) {
      const a = lijst[0];
      const m = new THREE.InstancedMesh(brickGeo(a.w, a.d, a.h, a.soort, this.o.seg || 12), this.o.mat || plastic, lijst.length);
      m.castShadow = this.o.schaduw !== false && !(a.w >= 4 && a.h <= 0.4); m.receiveShadow = true;
      m.frustumCulled = false;
      lijst.forEach((it, i) => { it.mesh = m; it.i = i; m.setColorAt(i, col.set(it.kleur)); this.ververs(it); });
      this.groep.add(m);
    }
    return this.groep;
  }
  // na het vallen: alleen tekenen wat in beeld is
  rust() { for (const m of this.groep.children) { m.computeBoundingSphere(); m.boundingSphere.radius += 1; m.frustumCulled = true; } }
  ververs(it) {
    M.compose(it.pos, it.quat, S.setScalar(Math.max(1e-4, it.schaal)));
    it.mesh.setMatrixAt(it.i, M); it.mesh.instanceMatrix.needsUpdate = true;
  }
  kleur(it, k) { it.mesh.setColorAt(it.i, col.set(k)); it.mesh.instanceColor.needsUpdate = true; }
}
const Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), S = new THREE.Vector3(), col = new THREE.Color();
