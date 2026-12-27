import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import imageManifest from '../assets/catalog-images.js?raw';
import { staticProductPhoto } from '../src/data/staticProductPhoto';
import { SUPABASE_URL } from '../src/data/publicConfig';
import type { CatalogRow } from './auth';

const variants = JSON.parse(imageManifest.match(/Object\.freeze\(([\s\S]+)\);/)?.[1] ?? '{}') as Record<string, {thumb: string}>;
const legacyPrefix = '/storage/v1/object/public/';

export function productThumbnail(row: Pick<CatalogRow, 'imagem_miniatura' | 'imagem_url'>) {
  const explicit = staticProductPhoto(row.imagem_miniatura ?? undefined);
  if (explicit) return new URL(explicit).pathname;
  try {
    const original = new URL(row.imagem_url ?? '');
    if (original.origin !== SUPABASE_URL || original.search || !original.pathname.startsWith(legacyPrefix)) return;
    const key = decodeURIComponent(original.pathname.slice(legacyPrefix.length));
    if (!Object.hasOwn(variants, key)) return;
    const mapped = staticProductPhoto('/assets/catalog/' + variants[key].thumb);
    if (mapped) return new URL(mapped).pathname;
  } catch {
    return undefined;
  }
}

export function ProductThumbnail({src}: {src?: string}) {
  const [failed, setFailed] = useState(false);
  return <span className="photo-cell" aria-hidden="true">
    {src && !failed ? <img src={src} alt="" width={64} height={64} loading="lazy" decoding="async"
      onError={() => setFailed(true)}/> : <ImageIcon size={18}/>}
  </span>;
}
