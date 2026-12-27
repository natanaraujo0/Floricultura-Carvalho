import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';

const root = process.cwd();
const mediaDirectory = join(root, 'assets', 'catalog');
const env = {
  NODE_ENV: 'test',
  FC_ADMIN_ORIGIN: 'https://admin.example.test',
  FC_PUBLIC_ASSET_ORIGIN: 'https://floriculturacarvalho.com.br',
  FC_SUPABASE_URL: 'https://unit-project.supabase.co',
  FC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_only',
  FC_SUPABASE_SERVICE_ROLE_KEY: 'server-only-key-fixture',
  FC_GITHUB_TOKEN: 'fake-server-token-for-tests',
  FC_GITHUB_OWNER: 'floricultura-test',
  FC_GITHUB_REPO: 'site-test',
  FC_GITHUB_BRANCH: 'redesign-floricultura',
};
const mediaId = '8b7a71aa-7d10-4e08-9a76-157975daee31';
let vite;
let handleStaticMedia;

before(async () => {
  vite = await createServer({ configFile: false, root: join(root, 'admin'),
    server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom' });
  ({ handleStaticMedia } = await vite.ssrLoadModule('/api/admin/static-media.ts'));
});

after(async () => { await vite?.close(); });

async function fixturePair() {
  const hashes = new Set();
  const files = [];
  for (const name of await readdir(mediaDirectory)) {
    if (!/^[a-f0-9]{64}\.webp$/.test(name) || (await stat(join(mediaDirectory, name))).size > 60 * 1024) continue;
    const bytes = await readFile(join(mediaDirectory, name));
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (hashes.has(hash)) continue;
    hashes.add(hash);
    files.push({ bytes, hash });
    if (files.length === 2) return files;
  }
  throw new Error('São necessários dois WebP distintos de até 60 KiB para o teste local.');
}

function payload(pair) {
  return JSON.stringify({
    thumbnail: pair[0].bytes.toString('base64'), detail: pair[1].bytes.toString('base64'),
    thumbnailHash: pair[0].hash, detailHash: pair[1].hash,
  });
}

function makeRequest(body, changes = {}) {
  return new Request('https://admin.example.test/api/admin/static-media', {
    method: 'POST',
    headers: { Origin: env.FC_ADMIN_ORIGIN, Authorization: `Bearer ${'a'.repeat(32)}`, 'Content-Type': 'application/json', ...changes.headers },
    body,
    ...changes.request,
  });
}

function githubMock({ admin = true, existing = [], pair, publicReady = true, publicHashValid = true } = {}) {
  const calls = [];
  let blobNumber = 0;
  const fetcher = async (input, init = {}) => {
    const url = String(input);
    const method = init.method ?? 'GET';
    calls.push({ url, method, headers: init.headers, body: init.body });
    if (url.endsWith('/rest/v1/rpc/fc_admin_status')) return Response.json(admin);
    if (url.endsWith('/rest/v1/rpc/fc_aprovar_midia')) return Response.json(mediaId);
    if (url.startsWith(env.FC_PUBLIC_ASSET_ORIGIN + '/assets/catalog/') && method === 'GET') {
      const hash = url.split('/').at(-1)?.replace(/\.webp$/, '');
      const match = pair?.find(item => item.hash === hash);
      if (!publicReady || !match) return new Response(null, { status: 404 });
      const bytes = Buffer.from(match.bytes);
      if (!publicHashValid) bytes[bytes.length - 1] ^= 0xff;
      return new Response(bytes, { status: 200, headers: { 'content-type': 'image/webp' } });
    }
    if (url.endsWith('/git/ref/heads/redesign-floricultura')) return Response.json({ object: { sha: '1'.repeat(40) } });
    if (url.endsWith('/git/commits/' + '1'.repeat(40))) return Response.json({ tree: { sha: '2'.repeat(40) } });
    if (url.endsWith('/git/trees/' + '2'.repeat(40))) return Response.json({ tree: [{ path: 'assets', type: 'tree', sha: '3'.repeat(40) }] });
    if (url.endsWith('/git/trees/' + '3'.repeat(40))) return Response.json({ tree: [{ path: 'catalog', type: 'tree', sha: '4'.repeat(40) }] });
    if (url.endsWith('/git/trees/' + '4'.repeat(40))) return Response.json({ tree: existing });
    if (url.includes('/git/blobs/') && method === 'GET') {
      const match = existing.find(entry => entry.sha === url.split('/').at(-1));
      const selected = match?.fixture;
      return Response.json({ encoding: 'base64', content: selected?.bytes.toString('base64') ?? '' });
    }
    if (url.endsWith('/git/blobs') && method === 'POST') return Response.json({ sha: (++blobNumber).toString(16).padStart(40, '0') });
    if (url.endsWith('/git/trees') && method === 'POST') return Response.json({ sha: '5'.repeat(40) });
    if (url.endsWith('/git/commits') && method === 'POST') return Response.json({ sha: '6'.repeat(40) });
    if (url.endsWith('/git/refs/heads/redesign-floricultura') && method === 'PATCH') return Response.json({ ref: 'refs/heads/redesign-floricultura' });
    throw new Error(`Unexpected mock request ${method} ${url}`);
  };
  return { fetcher, calls };
}

test('publicador autentica, verifica, grava os dois blobs em um commit e retorna o par aprovado', async () => {
  const pair = await fixturePair();
  const mocked = githubMock({ pair });
  const response = await handleStaticMedia(makeRequest(payload(pair)), env, mocked.fetcher);
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.published, true);
  assert.equal(result.principal, pair[1].hash);
  assert.equal(result.miniatura, pair[0].hash);
  assert.equal(result.mediaId, mediaId);
  assert.equal(result.duplicate, false);
  assert.equal(mocked.calls.filter(call => call.url.endsWith('/git/blobs') && call.method === 'POST').length, 2);
  assert.equal(mocked.calls.filter(call => call.url.endsWith('/git/trees') && call.method === 'POST').length, 1);
  assert.equal(mocked.calls.filter(call => call.url.endsWith('/git/commits') && call.method === 'POST').length, 1);
  assert.equal(mocked.calls.filter(call => call.method === 'PATCH').length, 1);
  const approval = mocked.calls.find(call => call.url.endsWith('/rest/v1/rpc/fc_aprovar_midia'));
  assert.ok(approval);
  assert.equal(approval.headers.Authorization, `Bearer ${env.FC_SUPABASE_SERVICE_ROLE_KEY}`);
  const statusCall = mocked.calls.find(call => call.url.endsWith('/rest/v1/rpc/fc_admin_status'));
  assert.equal(statusCall.headers.Authorization, `Bearer ${'a'.repeat(32)}`);
  assert.deepEqual(JSON.parse(approval.body), { p_principal: pair[1].hash, p_miniatura: pair[0].hash,
    p_principal_bytes: pair[1].bytes.length, p_miniatura_bytes: pair[0].bytes.length });
  assert.ok(mocked.calls.findIndex(call => call.url.startsWith(env.FC_PUBLIC_ASSET_ORIGIN)) < mocked.calls.indexOf(approval));
  assert.equal(JSON.stringify(result).includes(env.FC_SUPABASE_SERVICE_ROLE_KEY), false);
});

test('nega origem, sessão e hash inválidos antes de gravar no repositório', async () => {
  const pair = await fixturePair();
  const blocked = githubMock();
  const wrongOrigin = await handleStaticMedia(makeRequest(payload(pair), { headers: { Origin: 'https://evil.example.test' } }), env, blocked.fetcher);
  assert.equal(wrongOrigin.status, 403);
  assert.equal(blocked.calls.length, 0);

  const invalid = githubMock({ admin: false });
  const denied = await handleStaticMedia(makeRequest(payload(pair)), env, invalid.fetcher);
  assert.equal(denied.status, 403);
  assert.equal(invalid.calls.length, 1);

  const badPair = [...pair];
  badPair[0] = { ...badPair[0], hash: '0'.repeat(64) };
  const bad = githubMock();
  const invalidHash = await handleStaticMedia(makeRequest(payload(badPair)), env, bad.fetcher);
  assert.equal(invalidHash.status, 400);
  assert.equal(bad.calls.length, 0);
});

test('par repetido confere hashes existentes e não cria commit adicional', async () => {
  const pair = await fixturePair();
  const existing = pair.map((item, index) => ({
    path: `${item.hash}.webp`, type: 'blob', sha: `${index + 7}`.repeat(40), fixture: item,
  }));
  const mocked = githubMock({ existing, pair });
  const response = await handleStaticMedia(makeRequest(payload(pair)), env, mocked.fetcher);
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.duplicate, true);
  assert.equal(mocked.calls.filter(call => call.method === 'PATCH').length, 0);
  assert.equal(mocked.calls.filter(call => call.url.endsWith('/rest/v1/rpc/fc_aprovar_midia')).length, 1);
});

test('um WebP pequeno usado nas duas versões gera somente um arquivo estático', async () => {
  const pair = await fixturePair();
  const same = [pair[0], pair[0]];
  const mocked = githubMock({ pair: same });
  const response = await handleStaticMedia(makeRequest(payload(same)), env, mocked.fetcher);
  assert.equal(response.status, 200);
  assert.equal(mocked.calls.filter(call => call.url.endsWith('/git/blobs') && call.method === 'POST').length, 1);
  assert.equal(mocked.calls.filter(call => call.url.endsWith('/git/trees') && call.method === 'POST').length, 1);
});

test('não aprova no Supabase antes de os dois arquivos responderem no domínio público', async () => {
  const pair = await fixturePair();
  const mocked = githubMock({ pair, publicReady: false });
  const response = await handleStaticMedia(makeRequest(payload(pair)), env, mocked.fetcher);
  const result = await response.json();
  assert.equal(response.status, 202);
  assert.equal(result.awaitingPublication, true);
  assert.equal(mocked.calls.filter(call => call.url.startsWith(env.FC_PUBLIC_ASSET_ORIGIN)).length, 2);
  assert.equal(mocked.calls.filter(call => call.url.endsWith('/rest/v1/rpc/fc_aprovar_midia')).length, 0);
});

test('recusa hash divergente no domínio e nunca chama a RPC de aprovação', async () => {
  const pair = await fixturePair();
  const mocked = githubMock({ pair, publicHashValid: false });
  const response = await handleStaticMedia(makeRequest(payload(pair)), env, mocked.fetcher);
  assert.equal(response.status, 502);
  assert.equal(mocked.calls.filter(call => call.url.endsWith('/rest/v1/rpc/fc_aprovar_midia')).length, 0);
});

test('a proposta SQL revoga execução ao navegador, reserva a RPC ao servidor e rejeita tamanhos nulos', async () => {
  const sql = await readFile(join(root, 'admin', 'sql', 'fc-aprovar-midia-proposta.sql'), 'utf8');
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.fc_aprovar_midia\(text, text, integer, integer\)\s+FROM PUBLIC, anon, authenticated;/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.fc_aprovar_midia\(text, text, integer, integer\)\s+TO service_role;/);
  assert.doesNotMatch(sql, /GRANT EXECUTE ON FUNCTION public\.fc_aprovar_midia[\s\S]{0,150}TO authenticated/);
  assert.match(sql, /p_principal_bytes IS NULL/);
  assert.match(sql, /p_miniatura_bytes IS NULL/);
  assert.match(sql, /COALESCE\(auth\.role\(\), ''\) IS DISTINCT FROM 'service_role'/);
});

test('recusa miniatura acima de 60 KiB sem chamar Supabase nem GitHub', async () => {
  const pair = await fixturePair();
  const tooLarge = Buffer.alloc(60 * 1024 + 1, 0x41);
  const body = JSON.stringify({
    thumbnail: tooLarge.toString('base64'), detail: pair[1].bytes.toString('base64'),
    thumbnailHash: createHash('sha256').update(tooLarge).digest('hex'), detailHash: pair[1].hash,
  });
  const mocked = githubMock();
  const response = await handleStaticMedia(makeRequest(body), env, mocked.fetcher);
  assert.equal(response.status, 400);
  assert.equal(mocked.calls.length, 0);
});
