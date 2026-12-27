import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';

export type ArchivedProduct = {
  id: string;
  nome: string;
  revisao: string;
  restaura_disponivel: boolean;
  protegido: boolean;
};

export function ArchivedProducts({rows, busy, onAction, request, onOpened}: {
  request?: {deleteId?: string};
  onOpened?: () => void;
  rows: ArchivedProduct[];
  busy: boolean;
  onAction: (row: ArchivedProduct, action: 'restaurar' | 'excluir', confirmation?: string) => void;
}) {
  const section = useRef<HTMLDetailsElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<ArchivedProduct>();
  const [confirmation, setConfirmation] = useState('');
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / 12));
  const current = Math.min(page, pages);

  useEffect(() => {
    if (!request || !section.current) return;
    const index = rows.findIndex(row => row.id === request.deleteId);
    const row = rows[index];
    setPage(index < 0 ? 1 : Math.floor(index / 12) + 1);
    setConfirmation('');
    setTarget(row && !row.protegido ? row : undefined);
    section.current.open = true;
    section.current.querySelector('summary')?.focus();
    section.current.scrollIntoView({block:'start'});
    onOpened?.();
  }, [request, rows, onOpened]);

  useEffect(() => {
    if (target && !busy) field.current?.focus();
  }, [target, busy]);

  return <details ref={section} className="upload">
    <summary>Produtos arquivados ({rows.length})</summary>
    {rows.length === 0 && <p>Nenhum produto arquivado.</p>}
    <ul className="simple-list archived-products">
      {rows.slice((current - 1) * 12, current * 12).map(row => <li key={row.id}>
        <div><strong>{row.nome}</strong><small>{row.restaura_disponivel ? 'Volta à vitrine ao restaurar' : 'Volta como indisponível'}</small></div>
        <div className="catalog-actions">
          <button type="button" className="button secondary" disabled={busy} onClick={() => onAction(row, 'restaurar')}><RotateCcw size={16} aria-hidden="true"/> Restaurar</button>
          {row.protegido ? <span className="pill">Histórico protegido</span> :
            <button type="button" className="button danger" disabled={busy} onClick={() => {setTarget(row); setConfirmation('');}}><Trash2 size={16} aria-hidden="true"/> Excluir definitivamente</button>}
        </div>
        {target?.id === row.id && target.revisao === row.revisao && !row.protegido && <form className="confirm" onSubmit={e => {
          e.preventDefault();
          if (confirmation !== 'EXCLUIR' || busy) return;
          onAction(row, 'excluir', confirmation);
          setTarget(undefined);
          setConfirmation('');
        }}>
          <p>Excluir definitivamente <strong>{row.nome}</strong>? O cadastro e suas variações serão apagados. Os arquivos do site e as imagens legadas serão preservados.</p>
          <label>Digite EXCLUIR para confirmar<input ref={field} value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="off" disabled={busy}/></label>
          <div className="form-actions">
            <button type="submit" className="button danger" disabled={busy || confirmation !== 'EXCLUIR'}>Confirmar exclusão</button>
            <button type="button" className="button secondary" onClick={() => setTarget(undefined)}>Cancelar e manter arquivado</button>
          </div>
        </form>}
      </li>)}
    </ul>
    {pages > 1 && <nav className="paging" aria-label="Páginas dos produtos arquivados">
      <span>Página {current} de {pages}</span>
      <div>
        <button type="button" className="button secondary" disabled={current <= 1} onClick={() => setPage(current - 1)}>Anterior</button>
        <button type="button" className="button secondary" disabled={current >= pages} onClick={() => setPage(current + 1)}>Próxima</button>
      </div>
    </nav>}
  </details>;
}
