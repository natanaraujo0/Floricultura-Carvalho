import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { staticMediaDevPlugin } from '../staticMediaDev.mjs';

const assetDirectory = fileURLToPath(new URL('../../assets/catalog/', import.meta.url));

async function fixture() {
  const names = await readdir(assetDirectory);
  const selected = [];
  for (const name of names) {
    if (!/^[a-f0-9]{64}\.webp$/.test(name)) continue;
    const path = join(assetDirectory, name);
    if ((await stat(path)).size > 60 * 1024) continue;
    const bytes = await readFile(path);
    if (!selected.some(item => item.equals(bytes))) selected.push(bytes);
    if (selected.length === 2) return selected;
  }
  throw new Error('Não há dois WebP distintos que caibam no limite do teste.');
}

async function startPublisher(output) {
  let middleware;
  const server = { middlewares: { use(handler) { middleware = handler; } }, httpServer: undefined };
  const httpServer = createServer((request, response) => middleware(request, response, () => {
    response.writeHead(404); response.end();
  }));
  server.httpServer = httpServer;
  staticMediaDevPlugin(output).configureServer(server);
  await new Promise((resolveListen, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(0, '127.0.0.1', resolveListen);
  });
  const address = httpServer.address();
  return {
    origin: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolveClose, reject) => httpServer.close(error => error ? reject(error) : resolveClose())),
  };
}

test('static media local validates hashes, deduplicates and rejects other origins', async () => {
  const output = await mkdtemp(join(tmpdir(), 'fc-admin-static-test-'));
  const publisher = await startPublisher(resolve(output));
  try {
    const [thumbnail, detail] = await fixture();
    const thumbnailHash = createHash('sha256').update(thumbnail).digest('hex');
    const detailHash = createHash('sha256').update(detail).digest('hex');
    const body = JSON.stringify({
      thumbnail: thumbnail.toString('base64'), detail: detail.toString('base64'),
      thumbnailHash, detailHash,
    });
    const request = () => fetch(publisher.origin + '/__admin/local-static-media', {
      method: 'POST', headers: { Origin: publisher.origin, 'Content-Type': 'application/json' }, body,
    });

    const first = await request();
    assert.equal(first.status, 200);
    const firstResult = await first.json();
    assert.equal(firstResult.localOnly, true);
    assert.equal(firstResult.thumbnail.duplicate, false);
    assert.equal(firstResult.detail.duplicate, false);

    const second = await request();
    assert.equal(second.status, 200);
    const secondResult = await second.json();
    assert.equal(secondResult.thumbnail.duplicate, true);
    assert.equal(secondResult.detail.duplicate, true);

    const badHash = await fetch(publisher.origin + '/__admin/local-static-media', {
      method: 'POST', headers: { Origin: publisher.origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ thumbnail: thumbnail.toString('base64'), detail: detail.toString('base64'), thumbnailHash: '0'.repeat(64), detailHash }),
    });
    assert.equal(badHash.status, 400);

    const otherOrigin = await fetch(publisher.origin + '/__admin/local-static-media', {
      method: 'POST', headers: { Origin: 'http://localhost:4180', 'Content-Type': 'application/json' }, body,
    });
    assert.equal(otherOrigin.status, 403);
  } finally {
    await publisher.close();
    await rm(output, { recursive: true, force: true });
  }
});
