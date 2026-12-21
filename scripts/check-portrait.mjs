import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const directory = new URL('../public/portrait/', import.meta.url);
const required = [
  'rest', ...Array.from({ length: 16 }, (_, i) => 'gaze-' + String(i).padStart(2, '0')),
  'half', 'closed', 'smile', 'wink-left', 'wink-right', 'surprise', 'laugh', 'confused',
];
const missing = [];
const hashes = new Map();
for (const name of required) {
  let png;
  try {
    png = await readFile(new URL(name + '.png', directory));
  } catch (error) {
    if (error.code !== 'ENOENT' || name === 'rest') throw error;
    missing.push(name);
    continue;
  }
  const transparent = [4, 6].includes(png[25]) || png.includes(Buffer.from('tRNS'));
  if (png.length < 33 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
      || png.readUInt32BE(16) !== 1280 || png.readUInt32BE(20) !== 1280 || !transparent) {
    throw new Error(name + '.png must match the original 1280 × 1280 PNG canvas and support transparency.');
  }
  const hash = createHash('sha256').update(png).digest('hex');
  if (hashes.has(hash)) throw new Error(name + '.png duplicates ' + hashes.get(hash) + '.png.');
  hashes.set(hash, name);
}
console.log(hashes.size + ' of ' + required.length + ' full-face frames present.');
if (missing.length) console.log('Missing: ' + missing.join(', '));
else console.log('Review the complete set against the neutral frame at native resolution before enabling facial animation.');
