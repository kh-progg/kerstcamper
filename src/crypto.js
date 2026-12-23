// Het cadeau staat versleuteld in kado.json (AES-256-GCM). De sleutel zit alleen
// in het #-deel van de persoonlijke link; een browser stuurt dat deel nooit mee.
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export function sleutelUitLink() {
  const m = /(?:^#|&)k=([A-Za-z0-9_-]{43})/.exec(location.hash);
  return m ? m[1] : null;
}

export async function openKado(sleutel) {
  const r = await fetch(`./kado.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('kado.json niet gevonden');
  const { iv, ct } = await r.json();
  const key = await crypto.subtle.importKey('raw', b64(sleutel), 'AES-GCM', false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(iv) }, key, b64(ct));
  return { ...JSON.parse(new TextDecoder().decode(plain)), id: iv.slice(0, 8) };
}
