// Verzegelt de cadeaukaartcode. Draai: npm run verzegel
// De code verschijnt niet op het scherm en komt alleen versleuteld in git.
import { webcrypto as wc, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const p = (...a) => path.join(root, ...a);
const demo = process.argv.includes('--demo');
const u = (b) => Buffer.from(b).toString('base64url');

mkdirSync(p('.geheim'), { recursive: true });
if (!existsSync(p('.geheim/sleutel')) && existsSync(p('public/kado.json'))) { console.log('  Het bestand .geheim/sleutel ontbreekt. Een nieuwe sleutel zou de verstuurde link ongeldig maken. Er is niets gewijzigd.'); process.exit(1); }
if (!existsSync(p('.geheim/sleutel'))) writeFileSync(p('.geheim/sleutel'), u(randomBytes(32)), { mode: 0o600 });
const sleutel = readFileSync(p('.geheim/sleutel'), 'utf8').trim();
const bericht = JSON.parse(readFileSync(p('.geheim/bericht.json'), 'utf8'));

function vraagVerborgen(tekst) {
  return new Promise((ok) => {
    const { stdin, stdout } = process;
    stdout.write(tekst);
    let s = '';
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const op = (chunk) => {
      const schoon = chunk.replace(/\u001b\[[0-9;]*[A-Za-z~]/g, '');
      for (const c of schoon) {
        if (c === '\r' || c === '\n') {
          stdin.setRawMode?.(false); stdin.pause(); stdin.off('data', op);
          stdout.write(s ? `(${s.trim().length} tekens ontvangen)\n` : '(leeg)\n');
          return ok(s.trim());
        }
        if (c === '\u0003') { stdout.write('\nGestopt. Er is niets gewijzigd.\n'); process.exit(1); }
        if (c === '\u007f') s = s.slice(0, -1);
        else if (c >= ' ') s += c;
      }
    };
    stdin.on('data', op);
  });
}

let code, pin;
if (demo) { code = '1234567890123456789'; pin = '0000'; }
else {
  console.log('\n  LEGO-cadeaukaart verzegelen\n');
  code = await vraagVerborgen('  Plak de code van de cadeaukaart en druk op Enter: ');
  if (code.length < 6) { console.log('  Deze code is te kort. Er is niets gewijzigd.'); process.exit(1); }
  code = code.replace(/\s+/g, ' ');
  const cijfers = code.replace(/[\s-]/g, '');
  if (!/^\d{19}$/.test(cijfers)) console.log('  Let op: een LEGO e-kaart heeft meestal 19 cijfers. Dit zijn ' + cijfers.length + ' tekens. Klopt dat niet? Druk op Ctrl+C.');
  pin = await vraagVerborgen('  Plak de pincode (geen pincode? druk op Enter): ');
}

const inhoud = JSON.stringify({ ...bericht, code, pin, demo });
const iv = randomBytes(12);
const key = await wc.subtle.importKey('raw', Buffer.from(sleutel, 'base64url'), 'AES-GCM', false, ['encrypt', 'decrypt']);
const ct = await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(inhoud));
const terug = JSON.parse(new TextDecoder().decode(await wc.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct)));
if (terug.code !== code) throw new Error('Controle mislukt');
const uit = JSON.stringify({ v: 1, iv: u(iv), ct: u(new Uint8Array(ct)) }) + '\n';
if (demo) { writeFileSync(p('.geheim/proef.json'), uit); console.log('  Proefcadeau gemaakt.'); process.exit(0); }
writeFileSync(p('public/kado.json'), uit);
if (existsSync(p('docs'))) writeFileSync(p('docs/kado.json'), uit);
console.log('  Verzegeld en gecontroleerd.');

if (!demo) {
  const git = (...a) => execFileSync('git', a, { cwd: root, stdio: 'pipe' }).toString();
  try {
  git('add', 'public/kado.json', 'docs/kado.json');
  git('commit', '-m', 'Cadeau verzegeld', '--', 'public/kado.json', 'docs/kado.json');
  git('push');
  } catch { console.log('  Verzegeld, maar nog niet online. Zeg dat tegen Claude.\n'); process.exit(1); }
  console.log('  Online gezet. Over 1 tot 2 minuten staat de echte code in het cadeau.\n');
}
