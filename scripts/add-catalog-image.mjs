import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [, , key, thumbFile, detailFile] = process.argv;
if (!key || !thumbFile || !detailFile || !/^fotos-produtos\/[^\\?#\u0000-\u001f]+$/u.test(key)
  || key.split('/').some(part => !part || part === '.' || part === '..')) {
  throw new Error('Uso: node scripts/add-catalog-image.mjs "fotos-produtos/foto.jpg" miniatura.webp principal.webp');
}
const manifestFile = new URL('../assets/catalog-images.js', import.meta.url);
const source = readFileSync(manifestFile, 'utf8');
const match = source.match(/Object\.freeze\(([\s\S]+)\);/);
if (!match) throw new Error('Formato de manifesto desconhecido.');
const entries = JSON.parse(match[1]);

function variant(file, maxBytes) {
  const bytes = readFileSync(file);
  if (bytes.length < 20 || bytes.length > maxBytes || bytes.toString('ascii', 0, 4) !== 'RIFF'
    || bytes.toString('ascii', 8, 12) !== 'WEBP' || bytes.readUInt32LE(4) !== bytes.length - 8
    || !['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16))) {
    throw new Error('WebP inválido ou acima do limite: ' + file);
  }
  const name = createHash('sha256').update(bytes).digest('hex') + '.webp';
  return { bytes, name, target: new URL('../assets/catalog/' + name, import.meta.url) };
}

const thumb = variant(thumbFile, 60 * 1024);
const detail = variant(detailFile, 300 * 1024);
const previous = Object.hasOwn(entries, key) ? entries[key] : undefined;
if (previous && (previous.thumb !== thumb.name || previous.detail !== detail.name)) {
  throw new Error('Este caminho já foi otimizado. Para uma nova fotografia, use um novo caminho no cadastro.');
}
for (const asset of [thumb, detail]) {
  try { writeFileSync(asset.target, asset.bytes, { flag: 'wx' }); }
  catch (error) {
    if (error.code !== 'EEXIST' || !readFileSync(asset.target).equals(asset.bytes)) throw error;
  }
}
if (!previous) {
  entries[key] = { thumb: thumb.name, detail: detail.name };
  const temporary = fileURLToPath(new URL('./catalog-images.' + randomUUID() + '.tmp', manifestFile));
  writeFileSync(temporary, source.replace(match[0], () => 'Object.freeze(' + JSON.stringify(entries, null, 2) + ');'), { flag: 'wx' });
  renameSync(temporary, manifestFile);
}
console.log(previous ? 'Imagem já cadastrada; manifesto preservado.' : 'WebP adicionados ao manifesto local.');
