import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL, STORE_INFO } from './publicConfig';
import { foldText } from './catalog';

const initial = { ...STORE_INFO, email: '', categories: new Map<string, string>() };
type Profile = typeof initial;
const Context = createContext<Profile>(initial);

export function parseStoreProfile(value: unknown): Profile {
  const object = (input: unknown): Record<string, unknown> =>
    input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {};
  const text = (input: unknown, max: number) => typeof input === 'string' && input.length <= max ? input.trim() : '';
  const payload = object(value);
  const store = object(payload.loja);
  const phoneValue = text(store.telefone, 30);
  const digits = phoneValue.replace(/\D/g, '');
  const phone = /^[+\d\s().-]+$/.test(phoneValue) ? (digits.length === 10 || digits.length === 11 ? '55' + digits : digits) : '';
  const email = text(store.email, 150);
  const hours = text(store.horario, 300);
  const categories = new Map<string, string>();
  for (const [name, label] of Object.entries(object(payload.categorias))) {
    const display = text(label, 60);
    if (name.length <= 60 && display) categories.set(foldText(name.trim()), display);
  }
  return {
    ...initial,
    name: text(store.nome, 100) || initial.name,
    address: text(store.endereco, 200) || initial.address,
    hours: hours && hours !== 'Consulte o horário de atendimento pelo WhatsApp' ? hours : initial.hours,
    whatsappNumber: /^[1-9]\d{11,14}$/.test(phone) ? phone : initial.whatsappNumber,
    email: /^[\w.%+\-]+@[\w.\-]+\.[a-z]{2,}$/i.test(email) ? email : '',
    categories,
  };
}

export function StoreProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState(initial);
  useEffect(() => {
    if (import.meta.env.VITE_STOREFRONT_PROFILE !== '1') return;
    const controller = new AbortController();
    void fetch(SUPABASE_URL + '/rest/v1/rpc/fc_vitrine_configuracao', {
      headers: { apikey: SUPABASE_PUBLIC_KEY },
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
      redirect: 'error',
    }).then(async response => {
      if (response.ok && !controller.signal.aborted) setProfile(parseStoreProfile(await response.json()));
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  return <Context.Provider value={profile}>{children}</Context.Provider>;
}

export const useStoreProfile = () => useContext(Context);
export function useCategoryLabel() {
  const { categories } = useStoreProfile();
  return (label: string) => categories.get(foldText(label.trim())) ?? label;
}
