import { SUPABASE_URL } from './publicConfig';
const host = 'https://floriculturacarvalho.com.br';
const pathPattern = /^\/assets\/catalog\/[a-f0-9]{64}\.webp$/;

export function staticProductPhoto(value?: string) {
  if (!value) return undefined;
  const pathname = value.startsWith(host + '/') ? value.slice(host.length) : value;
  return pathPattern.test(pathname) ? host + pathname : undefined;
}


export function legacyStoragePhoto(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    const publicStorage = '/storage/v1/object/public/';
    if (url.protocol !== 'https:' || url.origin !== SUPABASE_URL || url.username || url.password ||
        url.search || url.hash || !url.pathname.startsWith(publicStorage)) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

export function productPhotoUrl(value?: string) {
  return staticProductPhoto(value) ?? legacyStoragePhoto(value);
}