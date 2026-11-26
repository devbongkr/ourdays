// 사용법: node build.mjs "<암호>"
// src/ + build/photos -> docs/ (GitHub Pages). 사진과 데이터는 AES-GCM으로 암호화되어 암호 없이는 볼 수 없음.
import { webcrypto as C } from 'node:crypto';
import fs from 'node:fs'; import path from 'node:path';
const pw = process.argv[2]; if (!pw) { console.error('암호를 인자로 주세요'); process.exit(1); }
const root = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const out = process.env.OUT ? path.resolve(process.env.OUT) : path.join(root, 'docs'); fs.mkdirSync(path.join(out, 'p'), { recursive: true }); for (const f of fs.readdirSync(path.join(out, 'p'))) fs.unlinkSync(path.join(out, 'p', f));
const secF = path.join(root, '.secret'); if (!fs.existsSync(secF)) fs.writeFileSync(secF, Buffer.from(C.getRandomValues(new Uint8Array(32))).toString('base64url'));
const pep = fs.readFileSync(secF, 'utf8').trim();
const saltF = path.join(root, '.salt'); if (!fs.existsSync(saltF)) fs.writeFileSync(saltF, Buffer.from(C.getRandomValues(new Uint8Array(16))).toString('base64')); const salt = new Uint8Array(Buffer.from(fs.readFileSync(saltF, 'utf8').trim(), 'base64')); const iter = 600000;
const base = await C.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await C.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
async function seal(buf) { const iv = C.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv }, key, buf)); const o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); return o; }
const data = JSON.parse(fs.readFileSync(path.join(root, 'src/data.json'), 'utf8'));
const photos = JSON.parse(fs.readFileSync(path.join(root, 'build/photos.json'), 'utf8'));
data.photos = photos.map(p => ({ id: p.id, date: p.date, w: p.w, h: p.h }));
for (const p of photos) for (const k of ['t', 'f']) fs.writeFileSync(path.join(out, 'p', p.id + k + '.bin'), await seal(fs.readFileSync(path.join(root, 'build/photos', p.id + k + '.jpg'))));
fs.writeFileSync(path.join(out, 'data.bin'), await seal(new TextEncoder().encode(JSON.stringify(data))));
fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({ salt: Buffer.from(salt).toString('base64'), iter }));
for (const f of ['index.html', 'app.js', 'app.css', 'icon.svg', 'icon-180.png', 'manifest.webmanifest']) if (fs.existsSync(path.join(root, 'src', f))) fs.copyFileSync(path.join(root, 'src', f), path.join(out, f));
const ver = Date.now().toString(36); const ix = path.join(out, 'index.html'); fs.writeFileSync(ix, fs.readFileSync(ix, 'utf8').replace('href="app.css"', 'href="app.css?v=' + ver + '"').replace('src="app.js"', 'src="app.js?v=' + ver + '"'));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log('built', photos.length, 'photos ->', out);
