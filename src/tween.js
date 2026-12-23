// Kleine tween-motor; loopt op de speltijd zodat alles pauzeert als het tabblad weg is.
export const ease = {
  lin: (t) => t,
  uit: (t) => 1 - (1 - t) ** 3,
  in: (t) => t ** 3,
  inuit: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  sinus: (t) => 0.5 - Math.cos(Math.PI * t) / 2,
  veer: (t) => (t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2),
  stuiter: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};
const actief = new Set();
export function tween(duur, stap, e = ease.inuit, wacht = 0) {
  return new Promise((ok) => { actief.add({ t: -wacht, duur: Math.max(duur, 1e-4), stap, e, ok }); });
}
export const wacht = (s) => tween(s, () => {}, ease.lin);
export function tik(dt) {
  for (const a of [...actief]) {
    if (!actief.has(a)) continue;
    a.t += dt;
    if (a.t < 0) continue;
    const k = Math.min(1, a.t / a.duur);
    a.stap(a.e(k), k);
    if (k >= 1) { actief.delete(a); a.ok(); }
  }
}
export const wisTweens = () => actief.clear();
