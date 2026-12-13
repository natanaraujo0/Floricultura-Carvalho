import { createHash } from 'node:crypto';
import { webpSize } from '../server/webp-size.mjs';

const domain = 'https://floriculturacarvalho.com.br';
const supabase = 'https://fqfdqqbjqmteiteywdpf.supabase.co';
const bucket = 'fc-fotos-catalogo';
const requestLimit = 362 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (status, data, headers = {}) => Response.json(data, {
  status, headers: {'Cache-Control': 'no-store', ...headers},
});

function photo(bytes, limit, side) {
  if (!bytes.length || bytes.length > limit || Math.max(...webpSize(bytes)) > side) {
    throw new Error('Dimensões ou tamanho da foto inválidos.');
  }
  return { bytes, hash: createHash('sha256').update(bytes).digest('hex') };
}

async function readPair(request) {
  if (request.headers.get('content-type') !== 'application/octet-stream' || !request.body ||
      Number(request.headers.get('content-length')) > requestLimit) throw new Error('Envio inválido.');
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const {value, done} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > requestLimit) {
      await reader.cancel();
      throw new Error('Envio acima do limite.');
    }
    chunks.push(value);
  }
  const body = Buffer.concat(chunks, size);
  if (body.length < 4) throw new Error('Envio incompleto.');
  const split = 4 + body.readUInt32BE();
  if (split > body.length) throw new Error('Envio incompleto.');
  return [photo(body.subarray(4, split), 60 * 1024, 480), photo(body.subarray(split), 300 * 1024, 1600)];
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return reply(405, {erro: 'Método inválido.'}, {Allow: 'POST'});
    const key = process.env.FC_MEDIA_SUPABASE_KEY;
    const publicKey = process.env.FC_MEDIA_SUPABASE_PUBLIC_KEY;
    if (process.env.FC_MEDIA_ENABLED !== '1' || process.env.VERCEL_ENV !== 'production' ||
        !key?.startsWith('sb_secret_') || !publicKey?.startsWith('sb_publishable_')) {
      return reply(503, {erro: 'O envio de fotos ainda não está habilitado.'});
    }
    if (request.headers.get('origin') !== domain) return reply(403, {erro: 'Origem não autorizada.'});
    const auth = request.headers.get('authorization') ?? '';
    if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(auth) || auth.length > 8192) return reply(401, {erro: 'Sessão inválida.'});
    const upstream = (path, init) => fetch(supabase + path, {
      ...init, redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    const rpc = (name, apikey, body, authorization) => upstream('/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: {apikey, 'Content-Type': 'application/json', ...(authorization ? {Authorization: authorization} : {})},
      body: JSON.stringify(body),
    });

    try {
      const access = await rpc('fc_admin_status', publicKey, {}, auth);
      if (!access.ok || await access.json() !== true) return reply(403, {erro: 'Acesso não autorizado.'});
      // Only use claims from the same token already checked by PostgREST.
      const actor = JSON.parse(Buffer.from(auth.split('.')[1], 'base64url').toString('utf8')).sub;
      if (!uuid.test(actor)) return reply(403, {erro: 'Acesso não autorizado.'});
      let pair;
      try { pair = await readPair(request); }
      catch { return reply(400, {erro: 'Foto inválida. Use WebP dentro dos limites de tamanho e resolução.'}); }
      const [thumb, main] = pair;
      const params = {ator: actor, thumb: thumb.hash, main: main.hash,
        thumb_bytes: thumb.bytes.length, main_bytes: main.bytes.length};

      const reserve = await rpc('fc_registrar_foto_upload', key, {...params, concluir: false});
      if (!reserve.ok) {
        const problem = await reserve.json().catch(() => null);
        if (problem?.code === '42501') return reply(403, {erro: 'Acesso não autorizado.'});
        if (problem?.code === '54000') return reply(409, {erro: 'O limite de armazenamento de novas fotos foi atingido.'});
        return reply(502, {erro: 'Não foi possível preparar o armazenamento da foto.'});
      }
      const reservation = await reserve.json();
      if (uuid.test(reservation?.id)) return reply(200, {id: reservation.id});
      if (!Array.isArray(reservation?.enviar)) return reply(502, {erro: 'O armazenamento não confirmou a reserva.'});

      const files = new Map(pair.map(item => [item.hash, item.bytes]));
      await Promise.all(reservation.enviar.map(async hash => {
        const bytes = files.get(hash);
        if (!bytes) throw new Error('Reserva inválida.');
        const upload = await upstream('/storage/v1/object/' + bucket + '/' + hash + '.webp', {
          method: 'POST',
          headers: {apikey: key, 'Content-Type': 'image/webp',
            'Cache-Control': 'max-age=2592000', 'x-upsert': 'false'},
          body: bytes,
        });
        await upload.body?.cancel();
        // The final RPC confirms both objects, including concurrent uploads of the same hash.
      }));
      const complete = await rpc('fc_registrar_foto_upload', key, {...params, concluir: true});
      if (!complete.ok) {
        const problem = await complete.json().catch(() => null);
        if (problem?.code === '42501') return reply(403, {erro: 'Acesso não autorizado.'});
        return reply(502, {erro: 'O armazenamento não confirmou a foto. Tente salvar novamente.'});
      }
      const result = await complete.json();
      return uuid.test(result?.id) ? reply(200, {id: result.id}) :
        reply(502, {erro: 'O armazenamento não confirmou a foto.'});
    } catch {
      return reply(502, {erro: 'Não foi possível enviar a foto. Tente novamente.'});
    }
  },
};
