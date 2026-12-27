import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const MAX_REQUEST_BYTES = 520 * 1024;
const THUMBNAIL_LIMIT = 60 * 1024;
const DETAIL_LIMIT = 300 * 1024;
const HASH = /^[a-f0-9]{64}$/;

function decodeVariant(encoded, expectedHash, limit) {
  if (typeof encoded !== 'string' || !HASH.test(expectedHash)) {
    throw new Error('Identificação WebP inválida.');
  }
  const bytes = Buffer.from(encoded, 'base64');
  if (!bytes.length || bytes.length > limit || bytes.toString('base64') !== encoded) {
    throw new Error('O WebP está vazio, excede o limite ou usa Base64 inválido.');
  }
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP' ||
      bytes.readUInt32LE(4) + 8 !== bytes.length) {
    throw new Error('O arquivo não é um WebP RIFF válido.');
  }
  const actualHash = createHash('sha256').update(bytes).digest('hex');
  if (actualHash !== expectedHash) throw new Error('O SHA-256 do WebP não confere.');
  return bytes;
}

async function saveWithoutOverwrite(path, bytes, expectedHash) {
  try {
    await writeFile(path, bytes, { flag: 'wx' });
    return false;
  } catch (error) {
    if (error?.code !== 'EEXIST') throw error;
    const current = await readFile(path);
    const currentHash = createHash('sha256').update(current).digest('hex');
    if (currentHash !== expectedHash) throw new Error('Já existe um arquivo diferente nesse caminho.');
    return true;
  }
}

export function staticMediaDevPlugin(assetDirectory) {
  const output = resolve(assetDirectory);
  return {
    name: 'fc-local-static-media-ingest',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const pathname = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
        if (pathname !== '/__admin/local-static-media') return next();
        if (request.method !== 'POST') {
          response.writeHead(405, { Allow: 'POST' });
          response.end();
          return;
        }
        const address = server.httpServer?.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        if (request.socket.remoteAddress !== '127.0.0.1' || request.headers.origin !== `http://127.0.0.1:${port}`) {
          response.writeHead(403, { 'Content-Type': 'application/json' });
          response.end(JSON.stringify({ error: 'A gravação local aceita somente o painel neste computador.' }));
          return;
        }

        const chunks = [];
        let size = 0;
        try {
          for await (const chunk of request) {
            size += chunk.length;
            if (size > MAX_REQUEST_BYTES) throw new Error('O par WebP excede o limite da requisição local.');
            chunks.push(chunk);
          }
          const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          const thumbnail = decodeVariant(payload.thumbnail, payload.thumbnailHash, THUMBNAIL_LIMIT);
          const detail = decodeVariant(payload.detail, payload.detailHash, DETAIL_LIMIT);
          await mkdir(output, { recursive: true });
          const thumbPath = resolve(output, `${payload.thumbnailHash}.webp`);
          const detailPath = resolve(output, `${payload.detailHash}.webp`);
          if (dirname(thumbPath) !== output || dirname(detailPath) !== output) throw new Error('Caminho de mídia inválido.');
          const [thumbnailDuplicate, detailDuplicate] = await Promise.all([
            saveWithoutOverwrite(thumbPath, thumbnail, payload.thumbnailHash),
            saveWithoutOverwrite(detailPath, detail, payload.detailHash),
          ]);
          response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          response.end(JSON.stringify({
            thumbnail: { hash: payload.thumbnailHash, duplicate: thumbnailDuplicate, bytes: thumbnail.length },
            detail: { hash: payload.detailHash, duplicate: detailDuplicate, bytes: detail.length },
            localOnly: true,
          }));
        } catch (error) {
          response.writeHead(400, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          response.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Não foi possível registrar os WebP locais.' }));
        }
      });
    },
  };
}
