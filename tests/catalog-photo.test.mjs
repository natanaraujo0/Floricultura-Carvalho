import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {catalogPhoto} from '../api/catalog-photo.mjs';

const bytes = Buffer.from('UklGRkgAAABXRUJQVlA4IDwAAAAwAwCdASoUAAoAPm0skUWkIqGYBABABsSgC7LoB+AACEUAAP7wm0P/kFywuuRr/8gP+QH/ID/+PguzAAA=', 'base64');
const hash = createHash('sha256').update(bytes).digest('hex');
const url = 'https://shop.test/assets/catalog/' + hash + '.webp';
test('aceita WebP confirmado e não repassa parâmetros ou cookies', async () => {
  let target;
  const response = await catalogPhoto(new Request(url + '?hash=' + '0'.repeat(64)), async u => {
    target = u;
    return new Response(bytes);
  });
  assert.equal(target, 'https://raw.githubusercontent.com/natanaraujo0/Floricultura-Carvalho/main/assets/catalog/' + hash + '.webp');
  assert.equal(response.headers.get('content-type'), 'image/webp');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
});
test('aceita o caminho reescrito e HEAD', async () => {
  const response = await catalogPhoto(new Request('https://shop.test/api/catalog-photo?hash=' + hash, {method:'HEAD'}), async () => new Response(bytes));
  assert.equal(response.status, 200);
  assert.equal(response.body, null);
});
test('não armazena falha, foto errada ou arquivo grande', async () => {
  for (const upstream of [new Response(null,{status:404}), new Response('incorrect'), new Response(Buffer.alloc(307201))]) {
    const result = await catalogPhoto(new Request(url), async () => upstream);
    assert.ok(result.status >= 400);
    assert.equal(result.headers.get('Cache-Control'), 'no-store');
  }
});
test('rejeita caminhos arbitrários e gravação', async () => {
  let calls = 0;
  for (const req of [new Request('https://shop.test/api/catalog-photo?hash=../x'), new Request(url,{method:'POST'})]) {
    assert.ok((await catalogPhoto(req, () => calls++)).status >= 400);
  }
  assert.equal(calls,0);
});
