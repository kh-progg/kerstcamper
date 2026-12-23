import * as THREE from 'three';
import { brick, C, mat } from './bricks.js';

// Camper Lys. Neus wijst naar +x. Vaste basis + zeven onderdelen die de spelers plaatsen.
const V = 0.9; // hoogte van de onderkant van het chassis

function wiel(z) {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.85, 28), mat(0x202227, { roughness: 0.85, clearcoat: 0 }));
  const velg = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.92, 20), mat(0xd7dbde, { roughness: 0.25 }));
  const dop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.0, 12), mat(C.rood));
  const kruis = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 0.14), mat(C.donkergrijs));
  const kruis2 = kruis.clone(); kruis2.rotation.y = Math.PI / 2;
  g.add(band, velg, dop, kruis, kruis2); g.rotation.x = Math.PI / 2; g.position.z = z;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const as = new THREE.Group(); as.add(g); as.userData.wiel = true; return as;
}
const glas = { roughness: 0.08, clearcoat: 1 };
const zet = (g, m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
// een glad vlak plaatje tegen de zijkant (zichtbaar aan beide kanten)
function zij(g, x, y, b, h, kleur, extra, diepte = 2) {
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, 0.1), mat(kleur, extra)); m.position.set(x, y, s * (diepte + 0.015)); m.castShadow = false; g.add(m); }
}

const maak = {
  as() { const g = new THREE.Group(); zet(g, brick(2, 3, 0.7, C.zwart, 'tegel'), 0, -0.35, 0); g.add(wiel(1.95), wiel(-1.95)); return g; },
  romp() {
    const g = new THREE.Group();
    for (const [x, w] of [[-4, 4], [0.5, 5]]) { zet(g, brick(w, 4, 1.2, C.wit), x, 0, 0); }
    for (const [x, w] of [[-4.5, 3], [-1, 4], [2, 2]]) zet(g, brick(w, 4, 1.2, C.wit), x, 1.2, 0);
    zij(g, -1.5, 0.95, 8.8, 0.34, 0x19a7a8); zij(g, -1.5, 0.6, 8.8, 0.16, C.rood);
    zij(g, 1.7, 1.3, 1.5, 2.2, 0xe4e0d5, null, 2.03); zij(g, 1.15, 1.2, 0.16, 0.4, C.donkergrijs, null, 2.08);
    return g;
  },
  ramen() {
    const g = new THREE.Group();
    zet(g, brick(5, 4, 1.2, 0x19a7a8), -3.5, 0, 0); zet(g, brick(4, 4, 1.2, 0x19a7a8), 1, 0, 0);
    for (const x of [-4.4, -1.5]) { zij(g, x, 0.62, 2.1, 0.86, C.wit); zij(g, x, 0.62, 1.8, 0.62, 0x1b2c3d, glas, 2.04); zij(g, x - 0.72, 0.62, 0.3, 0.62, C.rood, null, 2.07); }
    zij(g, 1.7, 0.62, 1.1, 0.7, 0x1b2c3d, glas);
    return g;
  },
  dak() {
    const g = new THREE.Group();
    zet(g, brick(6, 4, 0.4, C.wit), -3, 0, 0); zet(g, brick(6, 4, 0.4, C.wit), 3, 0, 0);
    zet(g, brick(4, 4, 1.2, C.wit), 3.8, 0.4, 0);
    zij(g, 3.8, 1.02, 1.9, 0.6, 0x1b2c3d, glas); zij(g, 3.8, 0.2, 3.6, 0.16, C.rood);
    const zon = zet(g, brick(3, 3, 0.2, 0x1b2a5c, 'tegel', { roughness: 0.12 }), 0, 0.4, 0);
    for (let i = -1; i <= 1; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 2.9), mat(0x8ea4d8)); l.position.set(i * 0.95, 0.21, 0); zon.add(l); }
    zet(g, brick(2, 2, 0.4, C.grijs, 'tegel'), -4.6, 0.4, 0);
    return g;
  },
  surf() {
    const g = new THREE.Group();
    const s = new THREE.Shape(); s.moveTo(-3, 0); s.bezierCurveTo(-2.4, 0.85, 1.4, 0.95, 3.1, 0); s.bezierCurveTo(1.4, -0.95, -2.4, -0.85, -3, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 18 });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat(C.geel)); m.castShadow = true; m.position.y = 0.42; g.add(m);
    const st = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.05, 0.14), mat(C.rood)); st.position.set(0, 0.66, 0); g.add(st);
    for (const x of [-1.3, 1.3]) zet(g, brick(1, 1, 0.36, C.zwart, 'tegel'), x, 0, 0);
    return g;
  },
  lampen() {
    const g = new THREE.Group();
    const balk = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.62, 3.9), mat(C.donkergrijs)); balk.position.set(0.17, 0.4, 0); balk.castShadow = true; g.add(balk);
    for (const z of [-1.4, 1.4]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 22), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffc93a, emissiveIntensity: 0.12, roughness: 0.2 }));
      l.rotation.z = Math.PI / 2; l.position.set(0.42, 0.42, z); l.userData.lamp = true; g.add(l);
    }
    return g;
  },
};

export const DELEN = [
  { id: 'as1', maak: maak.as, slot: [3.6, V - 0.02, 0], na: [], naam: 'wielen' },
  { id: 'as2', maak: maak.as, slot: [-3.4, V - 0.02, 0], na: [], naam: 'wielen' },
  { id: 'romp', maak: maak.romp, slot: [0, V + 0.4, 0], na: ['as1', 'as2'], naam: 'romp' },
  { id: 'ramen', maak: maak.ramen, slot: [0, V + 2.8, 0], na: ['romp'], naam: 'ramen' },
  { id: 'dak', maak: maak.dak, slot: [0, V + 4, 0], na: ['ramen'], naam: 'dak' },
  { id: 'surf', maak: maak.surf, slot: [-2.2, V + 4.6, 0], na: ['dak'], naam: 'surfplank' },
  { id: 'lampen', maak: maak.lampen, slot: [6, V + 0.45, 0], na: ['surf'], naam: 'koplampen' },
];

export class Lys {
  constructor() {
    this.root = new THREE.Group(); this.vering = new THREE.Group(); this.root.add(this.vering);
    const g = this.vering;
    zet(g, brick(12, 4, 0.4, C.donkergrijs), 0, V, 0);
    // cabine
    zet(g, brick(3, 4, 1.2, C.wit), 4.5, V + 0.4, 0);
    const ruit = zet(g, brick(4, 3, 2, 0x223a52, 'helling', glas), 4.5, V + 1.6, 0); ruit.rotation.y = Math.PI / 2;
    zet(g, brick(3, 4, 0.4, C.wit, 'tegel'), 4.4, V + 3.6, 0).scale.x = 0.9;
    zij(g, 4.0, V + 1.05, 1.7, 0.9, 0xe4e0d5); zij(g, 4.5, V + 1.0, 0.36, 0.12, C.donkergrijs, null, 2.05);
    for (const s of [-1, 1]) { const sp = brick(1, 1, 0.5, C.zwart, 'tegel'); sp.scale.set(0.4, 1, 0.6); sp.position.set(5.1, V + 1.7, s * 2.3); g.add(sp); }
    this.delen = {}; this.lampen = [];
    // lichtbundels
    const cm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uA: { value: 0 } },
      vertexShader: 'varying float v; varying vec3 n; varying vec3 e; void main(){ v=uv.y; vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform float uA; varying float v; varying vec3 n; varying vec3 e; void main(){ float f=pow(abs(dot(n,e)),1.6); gl_FragColor=vec4(vec3(1.,.83,.46)*uA*pow(v,2.2)*f*.55,1.); }',
    });
    this.bundel = cm; this.stralen = new THREE.Group();
    for (const z of [-1.4, 1.4]) { const c = new THREE.Mesh(new THREE.ConeGeometry(3.4, 15, 28, 1, true), cm); c.rotation.z = Math.PI / 2; c.position.set(6.5 + 7.4, V + 0.6, z); this.stralen.add(c); }
    this.stralen.visible = false; g.add(this.stralen);
    this.spot = new THREE.SpotLight(0xffd58a, 0, 60, 0.5, 0.7, 1.2); this.spot.position.set(6.2, V + 1.2, 0); this.spot.target.position.set(24, -0.5, 0); g.add(this.spot, this.spot.target);
    this.t = 0;
  }
  voegToe(deel, obj) {
    obj.position.set(...deel.slot); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1);
    (deel.id.startsWith('as') ? this.root : this.vering).add(obj); this.delen[deel.id] = obj;
    obj.traverse((o) => { if (o.userData.lamp) this.lampen.push(o); });
  }
  leeg() { for (const o of Object.values(this.delen)) o.removeFromParent(); this.delen = {}; this.lampen = []; this.licht(0); this.root.rotation.set(0, 0, 0); this.root.position.set(0, 0, 0); this.root.scale.setScalar(1); }
  compleet() { for (const d of DELEN) if (!this.delen[d.id]) this.voegToe(d, d.maak()); }
  licht(k) { this.stralen.visible = k > 0.01; this.bundel.uniforms.uA.value = k; this.spot.intensity = 160 * k; for (const l of this.lampen) l.material.emissiveIntensity = 0.12 + k * 5; }
  rol(afstand) { for (const id of ['as1', 'as2']) this.delen[id]?.children.forEach((w) => { if (w.userData.wiel) w.rotation.z -= afstand / 1.02; }); }
}
export const naarSpook = (obj, m) => { obj.traverse((o) => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; } }); return obj; };
