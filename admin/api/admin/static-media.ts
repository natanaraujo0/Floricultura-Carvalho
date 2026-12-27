import { createHash } from 'node:crypto';

const THUMB_LIMIT = 60 * 1024;
const DETAIL_LIMIT = 300 * 1024;
const MAX_JSON_BYTES = 520 * 1024;
const HASH = /^[a-f0-9]{64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const GH_API = 'https://api.github.com';

type Env = Record<string, string | undefined>;
type Pair = { thumbnail: Buffer; detail: Buffer; thumbnailHash: string; detailHash: string };
type TreeEntry = { path: string; type: string; sha: string };

function json(status: number, body: unknown, extra: HeadersInit = {}) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra },
  });
}

function config(env: Env) {
  const adminOrigin = env.FC_ADMIN_ORIGIN?.trim();
  const publicAssetOrigin = env.FC_PUBLIC_ASSET_ORIGIN?.trim();
  const supabaseUrl = env.FC_SUPABASE_URL?.trim();
  const publishableKey = env.FC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const serviceRoleKey = env.FC_SUPABASE_SERVICE_ROLE_KEY?.trim();
  const githubToken = env.FC_GITHUB_TOKEN?.trim();
  const owner = env.FC_GITHUB_OWNER?.trim();
  const repo = env.FC_GITHUB_REPO?.trim();
  const branch = env.FC_GITHUB_BRANCH?.trim();
  let origin: URL;
  let publicAssets: URL;
  let supabase: URL;
  try {
    origin = new URL(adminOrigin ?? '');
    publicAssets = new URL(publicAssetOrigin ?? '');
    supabase = new URL(supabaseUrl ?? '');
  }
  catch { throw new Error('server-configuration'); }
  const isLoopback = ['127.0.0.1', 'localhost'].includes(origin.hostname);
  if ((origin.protocol !== 'https:' && !(env.NODE_ENV !== 'production' && isLoopback && origin.protocol === 'http:')) ||
      origin.origin !== adminOrigin || origin.pathname !== '/' || origin.search || origin.hash ||
      publicAssets.protocol !== 'https:' || publicAssets.origin !== publicAssetOrigin ||
      publicAssets.pathname !== '/' || publicAssets.search || publicAssets.hash ||
      publicAssets.username || publicAssets.password ||
      supabase.protocol !== 'https:' || supabase.origin !== supabaseUrl ||
      !publishableKey?.startsWith('sb_publishable_') || !serviceRoleKey ||
      serviceRoleKey === publishableKey || serviceRoleKey.startsWith('sb_publishable_') || !githubToken ||
      !owner || !/^[A-Za-z0-9-]{1,39}$/.test(owner) || !repo || !/^[A-Za-z0-9_.-]{1,100}$/.test(repo) ||
      !branch || branch.length > 120 || !/^[A-Za-z0-9._/-]+$/.test(branch) || branch.includes('..') || branch.includes('//') || branch.startsWith('/')) {
    throw new Error('server-configuration');
  }
  return { adminOrigin: origin.origin, publicAssetOrigin: publicAssets.origin,
    supabaseOrigin: supabase.origin, publishableKey, serviceRoleKey, githubToken, owner, repo, branch };
}

async function readBody(request: Request) {
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > MAX_JSON_BYTES) throw new Error('too-large');
  if (!request.body) throw new Error('invalid-body');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > MAX_JSON_BYTES) {
        await reader.cancel();
        throw new Error('too-large');
      }
      chunks.push(part.value);
    }
  } finally { reader.releaseLock(); }
  const joined = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(joined)); }
  catch { throw new Error('invalid-body'); }
}

function decodeWebp(value: unknown, expectedHash: unknown, limit: number): Buffer {
  if (typeof value !== 'string' || typeof expectedHash !== 'string' || !HASH.test(expectedHash)) throw new Error('invalid-image');
  const bytes = Buffer.from(value, 'base64');
  if (!bytes.length || bytes.length > limit || bytes.toString('base64') !== value) throw new Error('invalid-image');
  if (bytes.length < 12 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP' ||
      bytes.readUInt32LE(4) + 8 !== bytes.length) throw new Error('invalid-image');
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== expectedHash) throw new Error('invalid-image');
  return bytes;
}

function readPair(value: unknown): Pair {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid-body');
  const body = value as Record<string, unknown>;
  const allowed = new Set(['thumbnail', 'detail', 'thumbnailHash', 'detailHash']);
  if (Object.keys(body).some(key => !allowed.has(key)) || Object.keys(body).length !== allowed.size) throw new Error('invalid-body');
  return {
    thumbnail: decodeWebp(body.thumbnail, body.thumbnailHash, THUMB_LIMIT),
    detail: decodeWebp(body.detail, body.detailHash, DETAIL_LIMIT),
    thumbnailHash: body.thumbnailHash as string,
    detailHash: body.detailHash as string,
  };
}

function githubHeaders(token: string) {
  return { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' };
}

async function githubJson(fetcher: typeof fetch, url: string, token: string, init: RequestInit = {}) {
  const response = await fetcher(url, { ...init, headers: { ...githubHeaders(token), ...init.headers },
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`github-${response.status}`);
  return response.json() as Promise<Record<string, unknown>>;
}

function repoUrl(owner: string, repo: string, tail: string) {
  return `${GH_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${tail}`;
}

async function currentCatalogTree(fetcher: typeof fetch, c: ReturnType<typeof config>) {
  const branchPath = c.branch.split('/').map(encodeURIComponent).join('/');
  const ref = await githubJson(fetcher, repoUrl(c.owner, c.repo, `git/ref/heads/${branchPath}`), c.githubToken);
  const commitSha = (ref.object as { sha?: string } | undefined)?.sha;
  if (typeof commitSha !== 'string' || !/^[a-f0-9]{40}$/i.test(commitSha)) throw new Error('github-response');
  const commit = await githubJson(fetcher, repoUrl(c.owner, c.repo, `git/commits/${commitSha}`), c.githubToken);
  const rootTreeSha = (commit.tree as { sha?: string } | undefined)?.sha;
  if (typeof rootTreeSha !== 'string' || !/^[a-f0-9]{40}$/i.test(rootTreeSha)) throw new Error('github-response');

  async function entries(treeSha: string): Promise<TreeEntry[]> {
    const tree = await githubJson(fetcher, repoUrl(c.owner, c.repo, `git/trees/${treeSha}`), c.githubToken);
    if (tree.truncated === true || !Array.isArray(tree.tree)) throw new Error('github-response');
    return tree.tree as TreeEntry[];
  }

  const rootEntries = await entries(rootTreeSha);
  const assets = rootEntries.find(item => item.path === 'assets' && item.type === 'tree');
  if (!assets) return { commitSha, rootTreeSha, catalogEntries: [] as TreeEntry[] };
  const assetEntries = await entries(assets.sha);
  const catalog = assetEntries.find(item => item.path === 'catalog' && item.type === 'tree');
  if (!catalog) return { commitSha, rootTreeSha, catalogEntries: [] as TreeEntry[] };
  return { commitSha, rootTreeSha, catalogEntries: await entries(catalog.sha) };
}

async function existingBlobMatches(fetcher: typeof fetch, c: ReturnType<typeof config>, blobSha: string, expected: Buffer, expectedHash: string) {
  if (!/^[a-f0-9]{40}$/i.test(blobSha)) throw new Error('github-response');
  const blob = await githubJson(fetcher, repoUrl(c.owner, c.repo, `git/blobs/${blobSha}`), c.githubToken);
  if (blob.encoding !== 'base64' || typeof blob.content !== 'string') throw new Error('github-response');
  const content = Buffer.from(blob.content.replace(/\s/g, ''), 'base64');
  return content.length === expected.length && createHash('sha256').update(content).digest('hex') === expectedHash && content.equals(expected);
}

async function createGitBlob(fetcher: typeof fetch, c: ReturnType<typeof config>, bytes: Buffer) {
  const blob = await githubJson(fetcher, repoUrl(c.owner, c.repo, 'git/blobs'), c.githubToken, {
    method: 'POST', body: JSON.stringify({ content: bytes.toString('base64'), encoding: 'base64' }),
  });
  if (typeof blob.sha !== 'string' || !/^[a-f0-9]{40}$/i.test(blob.sha)) throw new Error('github-response');
  return blob.sha;
}

async function publishPair(fetcher: typeof fetch, c: ReturnType<typeof config>, pair: Pair) {
  const snapshot = await currentCatalogTree(fetcher, c);
  const expectedByPath = new Map<string, { path: string; bytes: Buffer; hash: string }>();
  for (const file of [
    { path: `${pair.thumbnailHash}.webp`, bytes: pair.thumbnail, hash: pair.thumbnailHash },
    { path: `${pair.detailHash}.webp`, bytes: pair.detail, hash: pair.detailHash },
  ]) {
    const previous = expectedByPath.get(file.path);
    if (previous && !previous.bytes.equals(file.bytes)) throw new Error('static-path-conflict');
    expectedByPath.set(file.path, file);
  }
  const expected = [...expectedByPath.values()];
  const additions: { path: string; mode: '100644'; type: 'blob'; sha: string }[] = [];
  let duplicate = true;
  for (const file of expected) {
    const existing = snapshot.catalogEntries.find(entry => entry.path === file.path);
    if (existing) {
      if (!await existingBlobMatches(fetcher, c, existing.sha, file.bytes, file.hash)) throw new Error('static-path-conflict');
      continue;
    }
    duplicate = false;
    additions.push({ path: `assets/catalog/${file.path}`, mode: '100644', type: 'blob', sha: await createGitBlob(fetcher, c, file.bytes) });
  }
  if (!additions.length) return { duplicate };

  const tree = await githubJson(fetcher, repoUrl(c.owner, c.repo, 'git/trees'), c.githubToken, {
    method: 'POST', body: JSON.stringify({ base_tree: snapshot.rootTreeSha, tree: additions }),
  });
  if (typeof tree.sha !== 'string' || !/^[a-f0-9]{40}$/i.test(tree.sha)) throw new Error('github-response');
  const commit = await githubJson(fetcher, repoUrl(c.owner, c.repo, 'git/commits'), c.githubToken, {
    method: 'POST', body: JSON.stringify({ message: `Add optimized catalog media ${pair.detailHash.slice(0, 12)}`,
      tree: tree.sha, parents: [snapshot.commitSha] }),
  });
  if (typeof commit.sha !== 'string' || !/^[a-f0-9]{40}$/i.test(commit.sha)) throw new Error('github-response');
  const branchPath = c.branch.split('/').map(encodeURIComponent).join('/');
  await githubJson(fetcher, repoUrl(c.owner, c.repo, `git/refs/heads/${branchPath}`), c.githubToken, {
    method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }),
  });
  return { duplicate };
}

async function adminStatus(fetcher: typeof fetch, c: ReturnType<typeof config>, token: string) {
  const response = await fetcher(c.supabaseOrigin + '/rest/v1/rpc/fc_admin_status', {
    method: 'POST', headers: { apikey: c.publishableKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: '{}', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 401 || response.status === 403) return false;
  if (!response.ok) throw new Error('supabase-status');
  return await response.json() === true;
}

async function publicFileBytes(response: Response, limit: number): Promise<Buffer | null> {
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(Buffer.from(part.value));
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks, size);
}

async function verifyPublicFile(fetcher: typeof fetch, c: ReturnType<typeof config>, file: {
  hash: string; bytes: Buffer; limit: number;
}): Promise<'verified' | 'pending' | 'mismatch'> {
  let response: Response;
  try {
    response = await fetcher(`${c.publicAssetOrigin}/assets/catalog/${file.hash}.webp`, {
      method: 'GET', headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8_000),
    });
  } catch { return 'pending'; }
  if (response.status !== 200) return 'pending';
  const type = response.headers.get('content-type') ?? '';
  if (!/^image\/webp(?:\s*;|$)/i.test(type)) return 'mismatch';
  const declaredLength = response.headers.get('content-length');
  if (declaredLength !== null && Number(declaredLength) !== file.bytes.length) return 'mismatch';
  const publishedBytes = await publicFileBytes(response, file.limit);
  if (!publishedBytes || publishedBytes.length !== file.bytes.length || !publishedBytes.equals(file.bytes) ||
      createHash('sha256').update(publishedBytes).digest('hex') !== file.hash) return 'mismatch';
  return 'verified';
}

async function verifyPublicPair(fetcher: typeof fetch, c: ReturnType<typeof config>, pair: Pair) {
  const files = [
    { hash: pair.thumbnailHash, bytes: pair.thumbnail, limit: THUMB_LIMIT },
    { hash: pair.detailHash, bytes: pair.detail, limit: DETAIL_LIMIT },
  ];
  const distinct = [...new Map(files.map(item => [item.hash, item])).values()];
  const results = await Promise.all(distinct.map(file => verifyPublicFile(fetcher, c, file)));
  if (results.includes('mismatch')) return 'mismatch' as const;
  if (results.includes('pending')) return 'pending' as const;
  return 'verified' as const;
}

async function approveMedia(fetcher: typeof fetch, c: ReturnType<typeof config>, pair: Pair) {
  const response = await fetcher(c.supabaseOrigin + '/rest/v1/rpc/fc_aprovar_midia', {
    method: 'POST', headers: { apikey: c.serviceRoleKey, Authorization: `Bearer ${c.serviceRoleKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_principal: pair.detailHash, p_miniatura: pair.thumbnailHash,
      p_principal_bytes: pair.detail.length, p_miniatura_bytes: pair.thumbnail.length }),
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error('supabase-approval');
  const mediaId: unknown = await response.json();
  if (typeof mediaId !== 'string' || !UUID.test(mediaId)) throw new Error('supabase-response');
  return mediaId;
}

export async function handleStaticMedia(request: Request, env: Env = process.env, fetcher: typeof fetch = fetch): Promise<Response> {
  let c: ReturnType<typeof config>;
  try { c = config(env); }
  catch { return json(503, { error: 'Publicador sem configuração de servidor.' }); }

  const headers = { 'Access-Control-Allow-Origin': c.adminOrigin, Vary: 'Origin' };
  if (request.headers.get('origin') !== c.adminOrigin) return json(403, { error: 'Origem não autorizada.' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: {
    ...headers, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '600', 'Cache-Control': 'no-store',
  } });
  if (request.method !== 'POST') return json(405, { error: 'Método não permitido.' }, { ...headers, Allow: 'POST, OPTIONS' });
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json(415, { error: 'Envie JSON.' }, headers);

  const match = /^Bearer ([A-Za-z0-9._~-]{20,8192})$/.exec(request.headers.get('authorization') ?? '');
  if (!match) return json(401, { error: 'Sessão administrativa necessária.' }, headers);
  const token = match[1];
  try {
    const pair = readPair(await readBody(request));
    if (!await adminStatus(fetcher, c, token)) return json(403, { error: 'Administrador não autorizado.' }, headers);
    const published = await publishPair(fetcher, c, pair);
    const publicStatus = await verifyPublicPair(fetcher, c, pair);
    if (publicStatus === 'mismatch') {
      return json(502, { error: 'O conteúdo servido no domínio não corresponde aos WebP enviados; nenhuma aprovação foi registrada.' }, headers);
    }
    if (publicStatus !== 'verified') {
      return json(202, { published: false, awaitingPublication: true,
        principal: pair.detailHash, miniatura: pair.thumbnailHash, duplicate: published.duplicate }, headers);
    }
    const mediaId = await approveMedia(fetcher, c, pair);
    return json(200, { published: true, principal: pair.detailHash, miniatura: pair.thumbnailHash, mediaId,
      duplicate: published.duplicate }, headers);
  } catch (error) {
    if (error instanceof Error && error.message === 'too-large') return json(413, { error: 'O par excede o limite da requisição.' }, headers);
    if (error instanceof Error && error.message === 'invalid-image') return json(400, { error: 'O WebP ou seu SHA-256 é inválido.' }, headers);
    if (error instanceof Error && error.message === 'invalid-body') return json(400, { error: 'Dados de imagem inválidos.' }, headers);
    if (error instanceof Error && error.message === 'static-path-conflict') return json(409, { error: 'Já existe conteúdo diferente em um caminho WebP calculado.' }, headers);
    return json(503, { error: 'Não foi possível publicar o par estático. Tente novamente.' }, headers);
  }
}

export default { fetch: (request: Request) => handleStaticMedia(request) };
