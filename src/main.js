import '@fontsource/fredoka/latin-400.css'; import '@fontsource/fredoka/latin-500.css'; import '@fontsource/fredoka/latin-600.css'; import '@fontsource/fredoka/latin-700.css'; import '@fontsource/jetbrains-mono/latin-700.css';
import './stijl.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sleutelUitLink, openKado } from './crypto.js';
import { Wereld, Cadeau, maakLucht, kerstmuts, GROT_X } from './wereld.js';
import { Lys, DELEN } from './lys.js';
import { Spel } from './spel.js';
import { Grot, regels } from './grot.js';
import { tween, tik, wacht, ease, wisTweens } from './tween.js';
import { klank, tril, start as geluidAan, demp, isStil, pauze, wek } from './audio.js';

const $ = (id) => document.getElementById(id);
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobiel = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 620;
const bewaar = { lees: (k, d) => { try { return JSON.parse(localStorage.getItem('kado.' + (kado?.id || '') + k)) ?? d; } catch { return d; } }, zet: (k, v) => { try { localStorage.setItem('kado.' + (kado?.id || '') + k, JSON.stringify(v)); } catch { /* privémodus */ } } };
let kado, fase = 'poort';

function zeg(t, duur) { const e = $('zeg'); clearTimeout(zeg.t); if (!t) { e.classList.remove('aan'); return; } e.textContent = t; e.classList.add('aan'); if (duur) zeg.t = setTimeout(() => e.classList.remove('aan'), duur * 1000); }

// ---------- kaart met de code ----------
function vulKaart() {
  const breed = innerWidth > innerHeight * 1.05; const r = regels(kado.code, breed ? 24 : 10); const lang = Math.max(...r.map((x) => x.length));
  const px = Math.floor(Math.min((innerWidth * (breed ? 0.8 : 0.86)) / (lang * 0.6), innerHeight * (breed ? 0.15 : r.length > 2 ? 0.07 : 0.085), 92)); const c = $('code'); c.style.fontSize = px + 'px'; c.replaceChildren(...r.map((x) => { const d = document.createElement('div'); d.textContent = x; return d; }));
  $('pin').hidden = !kado.pin; $('pin').textContent = 'Pincode ' + kado.pin; $('wissel').href = kado.link; $('wissel').hidden = !/^https:\/\/([a-z0-9-]+\.)*lego\.com\//i.test(kado.link || ''); $('proef').hidden = !kado.demo;
  $('bericht').replaceChildren(...kado.bericht.map((t) => { const p = document.createElement('p'); p.textContent = t; return p; }));
}
function meetTekens() {
  const uit = [], c = $('code'), px = parseFloat(getComputedStyle(c).fontSize), font = `700 ${px}px "JetBrains Mono"`; const x = document.createElement('canvas').getContext('2d'); x.font = font; const r = document.createRange();
  for (const d of c.children) { const n = d.firstChild; for (let i = 0; i < n.length; i++) { const t = n.data[i]; if (t === ' ') continue; r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); const m = x.measureText(t); const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent; uit.push({ teken: t, font, px, x: b.left, y: b.top + (b.height - asc - desc) / 2 + asc, b: b.width }); } } return uit;
}
async function kopieer(tekst, knop, ok) {
  const oud = knop.dataset.oud || (knop.dataset.oud = knop.textContent); let gelukt = true;
  try { await navigator.clipboard.writeText(tekst); } catch { const t = document.createElement('textarea'); t.value = tekst; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); gelukt = document.execCommand('copy'); t.remove(); }
  klank.dingdong(); tril(20); knop.textContent = gelukt ? ok : 'Kopiëren lukt niet. Schrijf hem over.'; clearTimeout(knop.t); knop.t = setTimeout(() => { knop.textContent = oud; }, 2600);
}
$('kopieer').onclick = () => { kopieer(kado.code.trim(), $('kopieer'), 'Gekopieerd!'); feest?.(); };
$('pin').onclick = () => kopieer(kado.pin, $('pin'), 'Pincode gekopieerd');
$('geluid').onclick = () => { demp(!isStil()); $('geluid').setAttribute('aria-pressed', isStil()); $('geluid').setAttribute('aria-label', isStil() ? 'Geluid aan' : 'Geluid uit'); };
let feest = null;

function nood(titel, tekst, knop) { const n = $('nood'); n.hidden = false; const h = document.createElement('h2'), p = document.createElement('p'); h.textContent = titel; p.textContent = tekst; n.replaceChildren(h, p); if (knop) { const b = document.createElement('button'); b.className = 'blok'; b.textContent = knop; b.onclick = () => location.reload(); n.append(b); } $('poort').hidden = true; }

// ---------- zonder 3D: zes blokjes en dan de kaart ----------
function platteVersie() {
  for (const i of ['poort', 'overslaan', 'hulp', 'stappen', 'zeg']) $(i).hidden = true; document.body.classList.add('plat'); const n = $('nood'); n.hidden = false; const h = document.createElement('h2'); h.textContent = kado.voor; const p = document.createElement('p'); p.textContent = 'Lys wil op weg. Bouw haar van onder naar boven.'; const m = document.createElement('div'); m.className = 'muur';
  const goed = ['Wielen', 'Romp', 'Ramen', 'Dak', 'Surfplank', 'Koplampen']; let i = 0; for (const t of ['Dak', 'Wielen', 'Koplampen', 'Ramen', 'Surfplank', 'Romp']) { const b = document.createElement('button'); b.className = 'blok'; b.textContent = t; b.onclick = () => { if (t !== goed[i]) { p.textContent = `Bijna. Eerst: ${goed[i].toLowerCase()}.`; return; } b.disabled = true; i++; p.textContent = i < 6 ? 'Klik! En nu?' : 'Lys is wakker.'; if (i === 6) setTimeout(() => { bewaar.zet('klaar', true); n.hidden = true; vulKaart(); $('kaart').className = 'laag aan code klaar'; $('kaart').removeAttribute('aria-hidden'); }, 700); }; m.append(b); } n.replaceChildren(h, p, m); $('opnieuw').onclick = () => location.reload();
}

// ---------- 3D ----------
function start3D() {
  const doek = $('doek'); const renderer = new THREE.WebGLRenderer({ canvas: doek, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 700); scene.add(camera);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;
  const lucht = maakLucht(); scene.add(lucht); scene.fog = new THREE.Fog(0xcdeeff, 90, 330);
  const hemi = new THREE.HemisphereLight(0xcfeaff, 0x7a9a4a, 1.0); const zon = new THREE.DirectionalLight(0xfff0d2, 2.9); zon.castShadow = true; zon.shadow.mapSize.setScalar(mobiel ? 1536 : 2048); Object.assign(zon.shadow.camera, { left: -34, right: 34, top: 30, bottom: -30, near: 1, far: 140 }); zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.06; zon.shadow.radius = 4; scene.add(hemi, zon, zon.target);
  const wereld = new Wereld(mobiel); scene.add(wereld.root); wereld.verberg();
  const lys = new Lys(); scene.add(lys.root); lys.root.visible = false;
  const pak = new Cadeau(); scene.add(pak.root); const grot = new Grot({ camera, lys, licht: mobiel }); scene.add(grot.root);
  const muts = kerstmuts(1.5); muts.position.set(3.9, 6.5, 0); muts.visible = false; lys.vering.add(muts);
  // bloesem voor bij het kopiëren
  const bl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.16, 0.4), new THREE.MeshStandardMaterial({ color: 0xe5343a, roughness: 0.4, emissive: 0x5c0a0e }), 60); bl.frustumCulled = false; bl.visible = false; grot.root.add(bl);
  const O = new THREE.Object3D(); feest = () => { bl.visible = true; const z = Array.from({ length: 60 }, () => [Math.random() - 0.5, Math.random(), Math.random() * 6, Math.random() * 6, 0.6 + Math.random()]); tween(4.5, (k) => { z.forEach(([a, b, c, d, v], i) => { O.position.set(a * grot.b * 1.1 + Math.sin(k * 7 + d) * 0.8, grot.h * (0.55 + b * 0.35 - k * 1.5 * v), 1 + c * 0.5); O.rotation.set(c + k * 9 * v, d + k * 5, 0); O.updateMatrix(); bl.setMatrixAt(i, O.matrix); }); bl.instanceMatrix.needsUpdate = true; if (k >= 1) bl.visible = false; }, ease.lin); };

  // --- camera: past een vlak van w × h altijd in beeld, met verschuiving voor de interface ---
  const cam = { doel: new THREE.Vector3(0, 3, 0), ri: new THREE.Vector3(0.2, 0.3, 1), w: 16, h: 14, op: 0 }; const wijs = { x: 0, y: 0, sx: 0, sy: 0 }; const up = new THREE.Vector3(), tmp = new THREE.Vector3();
  const liggend = () => camera.aspect > 1; const ZICHT = { poort: () => ({ doel: [0, 3.6, 0], ri: [0.45, 0.24, 1], w: 13.5, h: liggend() ? 24 : 15, op: liggend() ? -0.06 : 0.0 }), spel: () => ({ doel: [0.4, 3.4, 0], ri: [0.34, 0.3, 1], w: 15.6, h: liggend() ? 20 : 17, op: liggend() ? 0.13 : 0.07 }) };
  const zicht = (n) => { const z = ZICHT[n](); cam.doel.set(...z.doel); cam.ri.set(...z.ri); cam.w = z.w; cam.h = z.h; cam.op = z.op; };
  const naarZicht = (n, d) => { const a = { doel: cam.doel.clone(), ri: cam.ri.clone(), w: cam.w, h: cam.h, op: cam.op }, z = ZICHT[n](); const d2 = new THREE.Vector3(...z.doel), r2 = new THREE.Vector3(...z.ri); return tween(d, (k) => { cam.doel.lerpVectors(a.doel, d2, k); cam.ri.lerpVectors(a.ri, r2, k); cam.w = a.w + (z.w - a.w) * k; cam.h = a.h + (z.h - a.h) * k; cam.op = a.op + (z.op - a.op) * k; }, ease.inuit); };
  function richt() {
    if (fase === 'grot' || fase === 'eind') { camera.position.set(0, 0, 30); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); if (grot.muur && !rustig) grot.muur.position.set(-wijs.sx * 0.5, wijs.sy * 0.3, 0); return; }
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); const d = Math.max(cam.w / 2 / (t * camera.aspect), cam.h / 2 / t); tmp.copy(cam.ri).normalize(); tmp.x += wijs.sx * 0.05; tmp.y -= wijs.sy * 0.03; tmp.normalize(); camera.position.copy(cam.doel).addScaledVector(tmp, d); camera.lookAt(cam.doel); up.set(0, 1, 0).applyQuaternion(camera.quaternion); camera.position.addScaledVector(up, -cam.op * 2 * d * t); camera.position.y = Math.max(1.5, camera.position.y); camera.updateMatrixWorld();
  }
  const K = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
  function schemer(k) { lucht.material.uniforms.uS.value = k; scene.fog.color.copy(K(0xcdeeff, 0x8a4a5c, k)); hemi.color.copy(K(0xcfeaff, 0x5a4a8a, k)); hemi.intensity = 1.0 - 0.55 * k; zon.color.copy(K(0xfff0d2, 0xff7a3a, k)); zon.intensity = 2.9 - 1.5 * k; scene.environmentIntensity = 0.45 - 0.27 * k; }
  schemer(0);

  const spel = new Spel({ scene, camera, lys, wereld, zeg, rustig, opslaan: (l) => { bewaar.zet('stand', l); stappen(l.length); }, klaar: () => vertrek() });
  const stappen = (n) => { const e = $('stappen'); if (!e.children.length) e.append(...DELEN.map(() => document.createElement('i'))); [...e.children].forEach((x, i) => x.classList.toggle('ja', i < n)); };
  const zwart = (v, d) => { const e = $('zwart'), a = +e.style.opacity || 0; return tween(d, (k) => { e.style.opacity = a + (v - a) * k; }, ease.lin); };

  async function pakUit() {
    if (fase !== 'poort') return; fase = 'intro'; geluidAan(); $('poort').classList.add('weg'); klank.pak();
    if (!rustig) await tween(1.0, (k, t) => pak.schud(t * 1.0, t), ease.lin); klank.plof(); tril([30, 30, 60]);
    pak.knal(rustig).then(() => { pak.root.visible = false; }); if (!rustig) for (let i = 0; i < 46; i++) klank.tik(0.5 + i * 0.055 + Math.random() * 0.05);
    klank.strand(); naarZicht('spel', rustig ? 0.6 : 2.8); const al = bewaar.lees('stand', []);
    lys.root.visible = true; const y = rustig ? 0 : 16; lys.root.position.y = y; if (y) tween(1.1, (k) => { lys.root.position.y = y * (1 - k); }, ease.stuiter, 1.5).then(() => { klank.klik(0); }); zeg('');
    await wereld.verschijn(rustig); zeg('Dit is Lys. Ze moet zo op reis, maar ze is nog niet af.'); wereld.hop(); klank.kiwi(); await wacht(2.6);
    fase = 'spel'; $('stappen').classList.add('aan'); const geldig = al.length < DELEN.length ? al : []; stappen(geldig.length); spel.begin(geldig);
  }
  async function vertrek() {
    fase = 'rit'; $('hulp').hidden = true; $('stappen').classList.remove('aan'); bewaar.zet('stand', []); bewaar.zet('klaar', true); zeg('En een muts. Het is tenslotte kerst.');
    muts.visible = true; await tween(0.9, (k) => { muts.position.y = 6.5 + 14 * (1 - k); }, ease.stuiter); await wacht(0.5);
    klank.lampen(); await tween(0.5, (k) => { lys.licht(k); schemer(k * 0.12); }, ease.uit); zeg('Lys is wakker!'); klank.motor(true); await wacht(0.7); klank.toeter(); wereld.hop(undefined, 2); $('overslaan').hidden = false; await wacht(0.9);
    if (rustig) { await zwart(1, 0.5); return naarGrot(); }
    zeg('Stap in, we gaan ergens heen waar het donker is.', 4); klank.strandUit(); let vx = 0; const d0 = cam.doel.clone(), r0 = cam.ri.clone(), w0 = cam.w, h0 = cam.h, o0 = cam.op, eind = GROT_X + 1; const r1 = new THREE.Vector3(0.5, 0.26, 1), r2 = new THREE.Vector3(-1.25, 0.42, 0.62); const L = THREE.MathUtils.lerp, sm = THREE.MathUtils.smoothstep;
    await tween(14, (k, t) => {
      const x = eind * k; lys.rol(x - vx); klank.toeren(Math.min(1.1, (x - vx) * 3.2)); vx = x; lys.root.position.x = x; lys.vering.rotation.z = Math.sin(t * 60) * 0.006 + (t < 0.12 ? 0.03 * Math.sin((t / 0.12) * Math.PI) : 0); lys.vering.position.y = Math.abs(Math.sin(t * 74)) * 0.06;
      const a = sm(t, 0, 0.3), b = sm(t, 0.5, 0.85); cam.ri.lerpVectors(r0, r1, a).lerp(r2, b); cam.doel.set(x + d0.x + 1.5 * a * (1 - b) + 7 * b, d0.y + 1.6 * b, 0); cam.w = L(w0, liggend() ? 20 : 15, a) + (liggend() ? 0 : 3 * b); cam.h = L(h0, liggend() ? 15 : 17, a); cam.op = L(o0, 0, a); schemer(0.12 + 0.88 * sm(t, 0.12, 0.72)); lys.licht(1 + 0.5 * b); if (t > 0.9) $('zwart').style.opacity = sm(t, 0.9, 0.995);
    }, (t) => { const a = 0.14, v = 1 / (1 - a / 2); return t < a ? (v * t * t) / (2 * a) : v * (t - a / 2); }); naarGrot();
  }
  async function naarGrot(kort = rustig) {
    $('overslaan').hidden = true; klank.motor(false); klank.strandUit(); zeg(''); $('zwart').style.opacity = 1; fase = 'grot'; document.body.classList.add('grot'); $('poort').classList.add('weg'); $('stappen').classList.remove('aan'); $('hulp').hidden = true;
    pak.root.visible = false; wereld.root.visible = false; lucht.visible = false; scene.background = new THREE.Color(0x03050b); scene.fog.near = 30; scene.fog.far = 85; scene.fog.color.set(0x03060d); scene.environmentIntensity = 0.1; hemi.intensity = 0.3; hemi.color.set(0x5577aa); zon.visible = false; renderer.shadowMap.autoUpdate = false; lys.root.visible = true; lys.compleet(); lys.vering.position.set(0, 0, 0); lys.vering.rotation.set(0, 0, 0); muts.visible = true; muts.position.y = 6.5; grot.root.visible = true;
    richt(); await document.fonts.load('700 40px "JetBrains Mono"', '0A').catch(() => {}); vulKaart(); $('kaart').className = 'laag meet'; zaai(); $('overslaan').hidden = false; await wacht(0.3); zwart(0, 0.8);
    await grot.open(kort, (w) => { if (w === 'kijk') zeg('Kijk eens omhoog…'); if (w === 'stil') zeg(''); if (w === 'code') { $('overslaan').hidden = true; bewaar.zet('klaar', true); $('kaart').classList.add('aan', 'code'); $('kaart').removeAttribute('aria-hidden'); } if (w === 'klaar') eind(); });
  }
  function eind() { fase = 'eind'; $('overslaan').hidden = true; zeg(''); $('zwart').style.opacity = 0; $('kaart').className = 'laag aan code klaar'; $('kaart').removeAttribute('aria-hidden'); bewaar.zet('klaar', true); }
  function zaai() { grot.maat(); grot.bouwMuur(); grot.zetLys(); const W = innerWidth, H = innerHeight, m = Math.min(W, H) * 0.1, cx = liggend() ? W * 0.9 : W * 0.85, cy = liggend() ? H * 0.2 : H * 0.655; grot.zaai(meetTekens(), [[cx, cy - m, 15], [cx, cy + m, 17], [cx - m * 0.62, cy - m * 0.1, 15], [cx + m * 0.6, cy - m * 0.28, 13], [cx + m * 0.3, cy + m * 0.22, 8]]); }
  $('overslaan').onclick = () => { if (fase === 'rit') { wisTweens(); naarGrot(true); } else if (fase === 'grot') { wisTweens(); klank.grot(); grot.direct(); eind(); } };
  $('hulp').onclick = () => { $('hulp').hidden = true; spel.zelf(); }; $('uitpakken').onclick = pakUit; $('direct').onclick = () => { if (fase !== 'poort') return; geluidAan(); wisTweens(); naarGrot(true); };
  $('opnieuw').onclick = () => { bewaar.zet('stand', []); location.reload(); };

  // --- invoer ---
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let mee = 0, neer = null, vinger = null;
  function porren(x, y) { nd.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(nd, camera); if (ray.intersectObject(lys.root, true).some((h) => !h.object.material?.isShaderMaterial)) { klank.toeter(); tween(0.5, (k, t) => { lys.vering.position.y = Math.abs(Math.sin(t * 9.42)) * 0.7 * (1 - t); }, ease.lin); return; } if (fase === 'eind' || fase === 'grot') return; if (ray.intersectObject(wereld.kiwi, true).length) { klank.kiwi(); wereld.hop(undefined, 2.4); return; } for (const s of wereld.schapen) if (ray.intersectObject(s, true).length) { klank.schaap(); wereld.hop(s, 1.6); if (++mee === 5) { wereld.schapen.forEach((q) => { q.userData.muts.visible = true; }); zeg('Mèèèh-rry Christmas!', 3); } return; } }
  doek.addEventListener('pointerdown', (e) => { if (!e.isPrimary) return; vinger = e.pointerId; neer = [e.clientX, e.clientY]; if (fase === 'poort') { if (!$('uitpakken').disabled) pakUit(); return; } if (fase === 'spel' && spel.neer(e.clientX, e.clientY)) { neer = null; try { doek.setPointerCapture(e.pointerId); } catch { /* al los */ } } });
  addEventListener('pointermove', (e) => { if (!e.isPrimary) return; wijs.x = (e.clientX / innerWidth) * 2 - 1; wijs.y = (e.clientY / innerHeight) * 2 - 1; spel.beweeg(e.clientX, e.clientY); if (fase === 'eind') grot.vinger(e.clientX, e.clientY); });
  addEventListener('pointerup', (e) => { if (e.pointerId !== vinger) return; vinger = null; spel.los(); if (neer && fase !== 'poort' && Math.hypot(e.clientX - neer[0], e.clientY - neer[1]) < 12) porren(...neer); neer = null; }); addEventListener('pointercancel', (e) => { if (e.pointerId !== vinger) return; vinger = null; spel.sleep = null; neer = null; });
  addEventListener('keydown', (e) => { if (e.target.closest?.('button,a') && e.key === 'Enter') return; if (fase === 'spel') spel.toets(e.key); });

  // --- beeldlus ---
  function maat() { const w = innerWidth, h = innerHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (fase === 'poort') zicht('poort'); if (fase === 'spel') zicht('spel'); if (fase === 'grot' || fase === 'eind') { richt(); vulKaart(); requestAnimationFrame(() => zaai()); } }
  let rt; addEventListener('resize', () => { clearTimeout(rt); if (fase === 'grot' || fase === 'eind') rt = setTimeout(maat, 180); else maat(); }); maat(); if (import.meta.env.DEV) window.__ = { pak, zicht, spel, grot, cam, lys, wereld, renderer, scene, camera, tween, naarGrot, vertrek, fase: () => fase };
  let vorig = performance.now(), traag = 0, n = 0, t = 0;
  renderer.setAnimationLoop((nu) => {
    const echt = (nu - vorig) / 1000; vorig = nu; const dt = Math.min(0.05, Math.max(0, echt)); t += dt; tik(dt); wijs.sx += (wijs.x - wijs.sx) * 0.05; wijs.sy += (wijs.y - wijs.sy) * 0.05;
    if (fase === 'poort' && !rustig) { pak.root.rotation.y = Math.sin(t * 0.5) * 0.35; pak.root.position.y = 0.4 + Math.sin(t * 1.3) * 0.35; }
    richt(); if (wereld.root.visible) wereld.update(dt); if (fase === 'spel' || spel.vonken.length) spel.update(dt); if (fase === 'spel' && spel.totaal > 40 && $('hulp').hidden && !spel.auto) $('hulp').hidden = false; if (grot.root.visible) grot.update(dt, dpr * Math.min(1.25, innerHeight / 800));
    const lx = lys.root.position.x; zon.target.position.set(fase === 'rit' ? lx + 4 : 0, 0, 0); zon.position.copy(zon.target.position).add(tmp.set(-22, 38 - 18 * lucht.material.uniforms.uS.value, 24)); lucht.position.copy(camera.position); renderer.render(scene, camera);
    if (echt < 0.5) { traag += echt; if (++n === 80) { if (traag / n > 0.027 && dpr > 1) { dpr = Math.max(1, dpr - 0.4); renderer.setPixelRatio(dpr); maatDpr(); } n = 0; traag = 0; } }
  });
  const maatDpr = () => renderer.setSize(innerWidth, innerHeight, false);
  document.addEventListener('visibilitychange', () => pauze(document.hidden)); addEventListener('pointerdown', wek, { capture: true }); doek.addEventListener('webglcontextlost', (e) => { e.preventDefault(); renderer.setAnimationLoop(null); if (fase === 'grot' || fase === 'eind' || fase === 'rit') { document.body.classList.add('plat'); $('zwart').style.opacity = 0; vulKaart(); eind(); $('poort').hidden = true; } else platteVersie(); });
}

// ---------- begin ----------
(async () => {
  const s = sleutelUitLink(); if (!s) return nood('Deze link is niet compleet', 'Het laatste stuk van de link ontbreekt. Vraag de gever om de hele link en open die.');
  try { kado = await openKado(s); } catch (e) { return e.name === 'OperationError' || e.name === 'DataError' ? nood('Deze link klopt niet helemaal', 'Er is iets weggevallen bij het kopiëren. Vraag de gever om de link opnieuw te sturen.') : nood('Het cadeau is nog onderweg', 'Er is even geen verbinding. Probeer het zo nog eens.', 'Opnieuw proberen'); }
  $('voor').textContent = 'Voor ' + kado.voor; await Promise.race([Promise.all(['600 40px Fredoka', '700 40px Fredoka'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]);
  const test = document.createElement('canvas'); if (!test.getContext('webgl2') || new URLSearchParams(location.search).has('plat')) return platteVersie();
  try { start3D(); } catch (e) { console.error(e); return platteVersie(); }
  $('uitpakken').disabled = false; $('uitpakken').textContent = 'Uitpakken'; $('direct').hidden = !bewaar.lees('klaar', false);
})();
