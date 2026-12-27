import { useState } from 'react';
import { catalogAdminRpc } from './auth';

declare const __FC_STATIC_MEDIA_CANDIDATES__: string[];

export function MediaReview() {
  const [candidates, setCandidates] = useState<string[]>();
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function inspect() {
    setBusy(true);
    setError('');
    setSelected([]);
    setConfirmation('');
    setCandidates(undefined);
    try {
      const protectedFiles = await catalogAdminRpc<unknown>('fc_midias_referencias', {});
      if (!Array.isArray(protectedFiles) ||
          protectedFiles.some(name => typeof name !== 'string' || !/^[a-f0-9]{64}\.webp$/.test(name))) {
        throw new Error('Inventário de referências inválido.');
      }
      const used = new Set(protectedFiles);
      setCandidates(__FC_STATIC_MEDIA_CANDIDATES__.filter(name => !used.has(name)));
    } catch {
      setError('Não foi possível conferir as referências. Nenhuma remoção foi preparada.');
    } finally {
      setBusy(false);
    }
  }

  function exportPlan() {
    if (!selected.length || confirmation !== 'REVISAR REMOÇÃO') return;
    const report = JSON.stringify({ revisado_em: new Date().toISOString(), arquivos: selected }, null, 2);
    const url = URL.createObjectURL(new Blob([report], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'floricultura-revisao-de-midias.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setConfirmation('');
  }

  return <section className="panel">
    <h2>Revisão de imagens estáticas</h2>
    <p>Preserva referências de produtos disponíveis e indisponíveis, mídias aprovadas, páginas de SEO e vínculos do catálogo antigo.</p>
    <button type="button" className="button secondary" disabled={busy} onClick={() => void inspect()}>Conferir referências</button>
    {busy && <p role="status">Conferindo…</p>}
    {error && <p role="alert">{error}</p>}
    {candidates?.length === 0 && <p>Nenhum WebP sem referência no inventário desta compilação.</p>}
    {Boolean(candidates?.length) && <>
      <ul className="simple-list">{candidates?.map(name => <li key={name}>
        <label><input type="checkbox" checked={selected.includes(name)}
          onChange={event => setSelected(current => event.target.checked ? [...current, name] : current.filter(item => item !== name))}/>
          <code>{name}</code>
        </label>
      </li>)}</ul>
      <p>Confirme para gerar o plano. A retirada exige conferência do backup e uma publicação autorizada.</p>
      <label>Digite REVISAR REMOÇÃO<input value={confirmation} onChange={event => setConfirmation(event.target.value)}/></label>
      <button type="button" className="button secondary" onClick={exportPlan}
        disabled={!selected.length || confirmation !== 'REVISAR REMOÇÃO'}>Exportar plano de remoção</button>
    </>}
  </section>;
}
