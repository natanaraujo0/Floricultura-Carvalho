import type { PublishedPair } from './mediaPublication';

export function thumbnailPath(value?: string) {
  if (!value) return;
  const file = value.replace(/^(?:https:\/\/floriculturacarvalho\.com\.br)?\/assets\/catalog\//, '');
  const match = /^([0-9a-f]{64})(?:\.webp)?$/.exec(file);
  if (match) return '/assets/catalog/' + match[1] + '.webp';
}

// A pending response means the server has the files but has not verified the public URLs yet.
export async function approvePhoto(upload: () => Promise<PublishedPair>, wait: () => Promise<void>) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await wait();
    const pair = await upload();
    if (pair.awaitingPublication) continue;
    if (pair.localOnly || !pair.mediaId) throw new Error('A foto não foi aprovada para uso na loja.');
    return {id: pair.mediaId, principal: pair.principal, miniatura: pair.miniatura};
  }
  throw new Error('A foto foi enviada, mas ainda não abriu na loja. Mantenha esta página aberta e tente salvar novamente após a atualização da loja.');
}
