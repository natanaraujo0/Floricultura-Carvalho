import { useEffect, useRef, useState, type FormEvent } from 'react';
import { storeSettingsRequest } from './auth';
import { settings as defaults, saved, persist, type Settings } from './model';

export function StoreSettings({ integrated }: { integrated: boolean }) {
  const [values, setValues] = useState(() => integrated ? undefined : { ...defaults, ...saved('settings', defaults) });
  const [exists, setExists] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);

  useEffect(() => {
    if (!integrated) return;
    const controller = new AbortController();
    void storeSettingsRequest('GET', undefined, controller.signal).then(row => {
      if (controller.signal.aborted) return;
      setExists(Boolean(row));
      setValues(row ? {
        name: row.nome, email: row.email ?? '', phone: row.telefone ?? '',
        address: row.endereco ?? '', hours: row.horario ?? '',
      } : defaults);
    }).catch(() => {
      if (!controller.signal.aborted) setError('Não foi possível carregar as configurações. Reabra a tela para tentar novamente.');
    });
    return () => controller.abort();
  }, [integrated]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? '').trim();
    const next = { name: field('name'), email: field('email'), phone: field('phone'), address: field('address'), hours: field('hours') };
    if (!next.name) {
      setError('Informe o nome da loja.');
      return;
    }
    saving.current = true;
    setBusy(true);
    setStatus('');
    setError('');
    try {
      if (integrated) {
        await storeSettingsRequest(exists ? 'PATCH' : 'POST', {
          nome: next.name, email: next.email || null, telefone: next.phone || null,
          endereco: next.address || null, horario: next.hours || null,
        });
        setExists(true);
      } else {
        persist('settings', next);
      }
      setValues(next);
      setStatus(integrated ? 'Configurações salvas.' : 'Configurações salvas neste navegador.');
    } catch {
      setError('A gravação não foi confirmada. Confira a conexão e reabra as configurações.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <section className="panel form-panel">
    <h2>Identidade e atendimento</h2>
    {error && <p className="error" role="alert">{error}</p>}
    {status && <p className="notice" role="status">{status}</p>}
    {!values && !error && <p role="status">Carregando configurações…</p>}
    {values && <form onSubmit={save}>
      <div className="form-grid">
        <label>Nome da loja<input name="name" defaultValue={values.name} required maxLength={100} disabled={busy}/></label>
        <label>E-mail de atendimento<input name="email" type="email" defaultValue={values.email} maxLength={150} disabled={busy}/></label>
        <label>WhatsApp<input name="phone" type="tel" defaultValue={values.phone} maxLength={30} disabled={busy}/></label>
        <label>Endereço<input name="address" defaultValue={values.address} maxLength={200} disabled={busy}/></label>
        <label className="wide">Horário de funcionamento<textarea name="hours" defaultValue={values.hours} rows={3} maxLength={300} disabled={busy}/></label>
      </div>
      <button className="button primary" disabled={busy}>Salvar configurações</button>
    </form>}
  </section>;
}
