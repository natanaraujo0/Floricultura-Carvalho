import { auth } from './auth';
import { hashPhoto } from './model';

export interface PublishedPair {
  principal: string;
  miniatura: string;
  mediaId?: string;
  localOnly: boolean;
  duplicate: boolean;
  awaitingPublication?: boolean;
}

function encodeBase64(blob: Blob) {
  return blob.arrayBuffer().then(buffer => {
    const bytes = new Uint8Array(buffer);
    const chunks: string[] = [];
    for (let offset = 0; offset < bytes.length; offset += 24_576) {
      chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 24_576)));
    }
    return btoa(chunks.join(''));
  });
}

export async function publishStaticPair(
  thumbnail: Blob,
  detail: Blob,
  options: {localOnly?: boolean} = {},
): Promise<PublishedPair> {
  if (thumbnail.type !== 'image/webp' || detail.type !== 'image/webp' ||
      thumbnail.size > 60 * 1024 || detail.size > 300 * 1024) {
    throw new Error('O par não atende aos limites WebP aprovados.');
  }
  const [miniatura, principal, thumbnailData, detailData] = await Promise.all([
    hashPhoto(thumbnail), hashPhoto(detail), encodeBase64(thumbnail), encodeBase64(detail),
  ]);
  const endpoint = import.meta.env.VITE_ADMIN_STATIC_MEDIA_ENDPOINT?.trim();
  const local = import.meta.env.DEV && location.origin === 'http://127.0.0.1:4180';
  if (options.localOnly && !local) throw new Error('O modo simulado só pode gravar imagens no servidor local de desenvolvimento.');
  if (!endpoint && !local) {
    throw new Error('O painel hospedado precisa de um endpoint seguro de publicação estática no servidor.');
  }

  let body: {published?: boolean; localOnly?: boolean; principal?: string; miniatura?: string;
    mediaId?: string; duplicate?: boolean; awaitingPublication?: boolean};
  if (local) {
    const response = await fetch('/__admin/local-static-media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ thumbnail: thumbnailData, detail: detailData, thumbnailHash: miniatura, detailHash: principal }),
      cache: 'no-store',
      redirect: 'error',
    });
    body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error('error' in body && typeof (body as {error?:unknown}).error === 'string'
      ? (body as {error:string}).error : 'Não foi possível salvar os WebP locais.');
    const result = body as {thumbnail?: {duplicate?:boolean}; detail?: {duplicate?:boolean}};
    return { principal, miniatura, localOnly: true,
      duplicate: Boolean(result.thumbnail?.duplicate && result.detail?.duplicate) };
  }

  const { data, error } = await auth?.getSession() ?? {};
  if (error || !data?.session) throw new Error('Entre novamente para publicar as imagens.');
  const response = await fetch(endpoint!, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token },
    body: JSON.stringify({ thumbnail: thumbnailData, detail: detailData, thumbnailHash: miniatura, detailHash: principal }),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
  });
  body = await response.json().catch(() => ({}));
  if (response.status === 202 && body.awaitingPublication === true &&
      body.principal === principal && body.miniatura === miniatura) {
    return { principal, miniatura, localOnly: false, duplicate: body.duplicate === true,
      awaitingPublication: true };
  }
  if (!response.ok || body.published !== true || body.principal !== principal || body.miniatura !== miniatura ||
      typeof body.mediaId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.mediaId)) {
    throw new Error('O servidor não confirmou a publicação dos dois arquivos estáticos.');
  }
  return { principal, miniatura, mediaId: body.mediaId, localOnly: false, duplicate: body.duplicate === true };
}
