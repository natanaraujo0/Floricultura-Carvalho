const host = 'https://floriculturacarvalho.com.br';
const pathPattern = /^\/assets\/catalog\/[a-f0-9]{64}\.webp$/;

export function staticProductPhoto(value?: string) {
  if (!value) return undefined;
  const pathname = value.startsWith(host + '/') ? value.slice(host.length) : value;
  return pathPattern.test(pathname) ? host + pathname : undefined;
}
