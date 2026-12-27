import { useEffect, useRef, useState, type FormEvent } from 'react';
import { catalogAdminRpc, readCategories, type ManagedCategory } from './auth';

export function ManageCategories() {
  const [rows, setRows] = useState<ManagedCategory[]>();
  const [target, setTarget] = useState<ManagedCategory>();
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    void readCategories(controller.signal).then(setRows).catch(() => {
      if (!controller.signal.aborted) setError('Não foi possível carregar as categorias.');
    });
    return () => controller.abort();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target || inFlight.current) return;
    const label = String(new FormData(event.currentTarget).get('label') ?? '').trim();
    if (!deleting && !label) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await catalogAdminRpc('fc_gerenciar_categoria', {
        alvo: target.id, acao: deleting ? 'excluir' : 'renomear', rotulo: deleting ? null : label,
      });
      setRows(current => deleting ? current?.filter(row => row.id !== target.id) :
        current?.map(row => row.id === target.id ? { ...row, nome_exibicao: label } : row));
      setTarget(undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <section className="panel form-panel">
    <h2>Categorias do catálogo</h2>
    <p>Crie categorias no editor de produtos. Só é possível excluir categorias sem vínculos.</p>
    {error && <p className="error" role="alert">{error}</p>}
    {!rows && !error && <p role="status">Carregando categorias…</p>}
    {target && <form key={target.id + deleting} onSubmit={submit}>
      {deleting ? <p>Excluir a categoria {target.nome_exibicao ?? target.nome}?</p> :
        <label>Nome exibido<input name="label" defaultValue={target.nome_exibicao ?? target.nome} maxLength={60} required disabled={busy}/></label>}
      <button className="button primary" disabled={busy}>{deleting ? 'Confirmar exclusão' : 'Salvar nome'}</button>
      <button type="button" className="button secondary" disabled={busy} onClick={() => { setTarget(undefined); setError(''); }}>Cancelar</button>
    </form>}
    <ul className="simple-list">{rows?.map(row => <li key={row.id}>
      <span>{row.nome_exibicao ?? row.nome}</span>
      <div>
        <button className="button secondary" disabled={busy} onClick={() => { setTarget(row); setDeleting(false); setError(''); }}>Renomear</button>
        <button className="button secondary" disabled={busy} onClick={() => { setTarget(row); setDeleting(true); setError(''); }}>Excluir</button>
      </div>
    </li>)}</ul>
  </section>;
}
