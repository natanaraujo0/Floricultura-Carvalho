export const SITE_ORIGIN = 'https://floriculturacarvalho.com.br';
export const HOME_TITLE = 'Floricultura em Maracanaú, Pajuçara | Floricultura Carvalho';
export const HOME_HEADING = 'Flores e presentes em Pajuçara, Maracanaú';
export const HOME_DESCRIPTION = 'Buquês de rosas, cestas de presentes e chocolates da Floricultura Carvalho, em Pajuçara, Maracanaú. Consulte a disponibilidade e faça seu pedido pelo WhatsApp.';

export const indexedProductPath = (id: string) => '/produto/' + id;

export function productTitle(name: string, qualifier?: string) {
  return name + (qualifier ? ' · ' + qualifier : '') + ' | Floricultura Carvalho';
}

export function productDescription(name: string, description: string, qualifier?: string) {
  const text = description.replace(/\s+/gu, ' ').trim()
    || name + ' na Floricultura Carvalho, em Pajuçara, Maracanaú. Consulte a disponibilidade pelo WhatsApp.';
  const summary = qualifier ? qualifier + '. ' + text : text;
  return summary.length <= 160 ? summary : summary.slice(0, 157).trimEnd() + '…';
}
