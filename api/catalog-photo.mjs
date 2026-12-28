import { createHash } from 'node:crypto';
import { webpSize } from '../server/webp-size.mjs';

// Existing static assets take precedence. New content-addressed WebPs can be
// served immediately after the panel commits them, without rebuilding the shop.
const catalog = 'https://raw.githubusercontent.com/natanaraujo0/Floricultura-Carvalho/main/assets/catalog/';
const maxBytes = 300 * 1024;
const unavailable = status => new Response(null, {status, headers: {'Cache-Control':'no-store', 'Vercel-CDN-Cache-Control':'no-store'}});

export async function catalogPhoto(request, fetcher = fetch) {
  if (!['GET','HEAD'].includes(request.method)) return unavailable(405);
  const url = new URL(request.url);
  const path = /^\/assets\/catalog\/([a-f0-9]{64})\.webp$/.exec(url.pathname);
  const hash = path ? path[1] : url.searchParams.get('hash');
  if (!hash || !/^[a-f0-9]{64}$/.test(hash)) return unavailable(404);
  try {
    const upstream = await fetcher(catalog + hash + '.webp', {
      redirect:'error', signal:AbortSignal.timeout(6000),
    });
    if (upstream.status !== 200 || !upstream.body || Number(upstream.headers.get('content-length')) > maxBytes) {
      await upstream.body?.cancel();
      return unavailable(upstream.status === 404 ? 404 : 502);
    }
    const parts = [];
    let size = 0;
    for await (const chunk of upstream.body) {
      size += chunk.length;
      if (size > maxBytes) return unavailable(502);
      parts.push(chunk);
    }
    const bytes = Buffer.concat(parts, size);
    if (createHash('sha256').update(bytes).digest('hex') !== hash || Math.max(...webpSize(bytes)) > 1600) {
      return unavailable(502);
    }
    return new Response(request.method === 'HEAD' ? null : bytes, {headers:{
      'Content-Type':'image/webp', 'Content-Length':String(size),
      'Cache-Control':'public, max-age=2592000, immutable',
      'Vercel-CDN-Cache-Control':'public, s-maxage=2592000',
      'X-Content-Type-Options':'nosniff',
    }});
  } catch { return unavailable(502); }
}

export default {fetch: request => catalogPhoto(request)};
