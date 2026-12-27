import { AuthClient, type Session } from '@supabase/auth-js';
import { adminAuthOrigin } from './authConfig';

const origin = adminAuthOrigin(import.meta.env.VITE_ADMIN_SUPABASE_URL);
const apiKey = (import.meta.env.VITE_ADMIN_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim();
const key = 'fc-admin-auth-v1';
export const recoveryKey = key + '-recovery';
const callbackFlag = 'recuperar';
const requestTimeout = 10_000;

export const auth = origin && apiKey?.startsWith('sb_publishable_') ? new AuthClient({
  url: origin + '/auth/v1',
  headers: { apikey: apiKey },
  storageKey: key,
  flowType: 'pkce',
  detectSessionInUrl: false,
  autoRefreshToken: false,
  persistSession: true,
  fetch: (input, init) => fetch(input, {
    ...init,
    cache: 'no-store',
    signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(requestTimeout)]) :
      AbortSignal.timeout(requestTimeout),
  }),
}) : undefined;

export async function verifyAdmin(session: Session): Promise<boolean> {
  const response = await fetch(origin + '/rest/v1/rpc/fc_admin_status', {
    method: 'POST',
    headers: {
      apikey: apiKey!,
      Authorization: 'Bearer ' + session.access_token,
      'Content-Type': 'application/json',
    },
    body: '{}',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(requestTimeout),
  });
  if (!response.ok) throw new Error('Não foi possível verificar o acesso administrativo.');
  return await response.json() === true;
}

export async function closeAdminSession() {
  try {
    return await auth?.signOut({ scope: 'local' });
  } finally {
    localStorage.removeItem(key);
    localStorage.removeItem(key + '-code-verifier');
    localStorage.removeItem(recoveryKey);
  }
}

export function recoveryLink() {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set(callbackFlag, '1');
  return url.href;
}

export function readRecoveryCallback() {
  const url = new URL(location.href);
  const expected = url.searchParams.get(callbackFlag) === '1';
  const hasAuthParameters = expected || url.searchParams.has('code') ||
    url.searchParams.has('error') || /(?:^#|&)access_token=/.test(url.hash);
  if (!hasAuthParameters) return;
  history.replaceState(history.state, '', url.pathname);
  return { expected, code: url.searchParams.get('code') };
}

export async function catalogAdminRpc<T>(name: 'fc_editor_catalogo' | 'fc_gravar_catalogo' | 'fc_criar_categoria' | 'fc_gerenciar_categoria' | 'fc_midias_referencias' | 'fc_arquivar_produto' | 'fc_gerenciar_arquivo', body: object): Promise<T> {
  const { data, error } = await auth?.getSession() ?? {};
  if (error || !data?.session) throw new Error('Entre novamente para acessar o catálogo.');
  const response = await fetch(origin + '/rest/v1/rpc/' + name, {
    method:'POST',
    headers:{apikey:apiKey!,Authorization:'Bearer ' + data.session.access_token,'Content-Type':'application/json'},
    body:JSON.stringify(body), cache:'no-store', redirect:'error', signal:AbortSignal.timeout(requestTimeout),
  });
  if (response.ok) return response.json() as Promise<T>;
  const problem = await response.json().catch(() => null) as {code?: string; message?: string} | null;
  if (response.status === 401 || response.status === 403) throw new Error('Acesso não autorizado.');
  if (problem?.code === '40001') throw new Error('O catálogo mudou em outra sessão. Reabra o produto.');
  if (problem?.code === '23503' && name === 'fc_gerenciar_categoria') throw new Error('A categoria tem produtos ou rascunhos vinculados.');
  if (problem?.code === '23505') throw new Error('Já existe um rascunho ou produto com esses dados. Atualize o catálogo.');
  if (problem?.code === '23514' && problem.message) throw new Error(problem.message);
  throw new Error('Não foi possível concluir a operação. Confira a conexão e tente novamente.');
}

export async function uploadProductPhoto(thumbnail: Blob, detail: Blob): Promise<string> {
  const { data, error } = await auth?.getSession() ?? {};
  if (error || !data?.session) throw new Error('Entre novamente para enviar fotos.');
  const header = new DataView(new ArrayBuffer(4));
  header.setUint32(0, thumbnail.size);
  const response = await fetch('/api/fc-upload-foto', {
    method: 'POST',
    headers: {'Content-Type': 'application/octet-stream', Authorization: 'Bearer ' + data.session.access_token},
    body: new Blob([header.buffer, thumbnail, detail]),
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(35_000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || typeof result?.id !== 'string') {
    throw new Error(typeof result?.erro === 'string' ? result.erro : 'O envio da foto não foi confirmado.');
  }
  return result.id;
}

export interface CatalogRow {
  id: number;
  nome: string;
  categoria: string;
  disponivel: boolean;
  preco?: number | string | null;
  imagem_miniatura?: string | null;
  imagem_url?: string | null;
}

export async function readCatalog(signal: AbortSignal): Promise<CatalogRow[]> {
  const { data, error } = await auth?.getSession() ?? {};
  if (error || !data?.session) throw new Error('Sessão indisponível.');
  const url = new URL(origin + '/rest/v1/produtos');
  url.search = new URLSearchParams({ select: 'id,nome,categoria,preco,disponivel,imagem_miniatura,imagem_url', order: 'id.asc', limit: '1000' }).toString();
  const response = await fetch(url, {
    headers: { apikey: apiKey!, Authorization: 'Bearer ' + data.session.access_token },
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(requestTimeout)]),
  });
  if (!response.ok) throw new Error('Catálogo indisponível.');
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || rows.some(row => !row || !Number.isSafeInteger(row.id) ||
    typeof row.nome !== 'string' || typeof row.categoria !== 'string' || typeof row.disponivel !== 'boolean')) {
    throw new Error('Resposta de catálogo inválida.');
  }
  return rows;
}

interface StoreSettingsRow {
  nome: string;
  email: string | null;
  telefone: string | null;
  endereco: string | null;
  horario: string | null;
}

export async function storeSettingsRequest(method: 'GET' | 'POST' | 'PATCH', values?: StoreSettingsRow, signal?: AbortSignal) {
  const { data, error } = await auth?.getSession() ?? {};
  if (error || !data?.session) throw new Error('Sessão indisponível.');
  const url = new URL(origin + '/rest/v1/fc_configuracoes');
  if (method !== 'POST') url.searchParams.set('id', 'eq.true');
  if (method === 'GET') url.searchParams.set('select', 'nome,email,telefone,endereco,horario');
  const timeout = AbortSignal.timeout(requestTimeout);
  const response = await fetch(url, {
    method,
    headers: {
      apikey: apiKey!,
      Authorization: 'Bearer ' + data.session.access_token,
      'Content-Type': 'application/json',
      Prefer: method === 'GET' ? 'count=none' : 'return=representation',
    },
    body: values ? JSON.stringify(values) : undefined,
    cache: 'no-store',
    redirect: 'error',
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) throw new Error('Não foi possível acessar as configurações.');
  const rows: StoreSettingsRow[] = await response.json();
  if (!Array.isArray(rows) || rows.length > 1 || (method !== 'GET' && rows.length !== 1)) {
    throw new Error('A gravação não foi confirmada. Reabra as configurações.');
  }
  return rows[0] ?? null;
}

export interface ManagedCategory { id: string; nome: string; nome_exibicao: string | null }

export async function readCategories(signal: AbortSignal): Promise<ManagedCategory[]> {
  const { data, error } = await auth?.getSession() ?? {};
  if (error || !data?.session) throw new Error('Sessão indisponível.');
  const response = await fetch(origin + '/rest/v1/fc_categorias?select=id,nome,nome_exibicao&order=nome.asc', {
    headers: { apikey: apiKey!, Authorization: 'Bearer ' + data.session.access_token },
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(requestTimeout)]),
  });
  if (!response.ok) throw new Error('Não foi possível carregar as categorias.');
  return response.json();
}
