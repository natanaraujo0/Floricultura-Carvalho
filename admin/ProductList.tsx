import { useState } from 'react';
import { Archive, Pencil } from 'lucide-react';
import type { CatalogRow } from './auth';
import { clean } from './model';
import { ProductThumbnail, productThumbnail } from './ProductThumbnail';

const pageSize = 12;
const reais = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
export const protectedLinks = new Set(['13', '15', '18', '19', '38', '39']);

function priceLabel(value: CatalogRow['preco']) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? reais.format(amount) : 'Sem preço';
}

export function ProductList({rows, busy, edit, archive}: {
  rows: (CatalogRow & {protegido?: boolean})[];
  busy?: boolean;
  edit?: (id: string) => void;
  archive?: (row: CatalogRow) => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [availability, setAvailability] = useState('');
  const [page, setPage] = useState(1);
  const categories = [...new Set(rows.map(row => row.categoria).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const matches = rows.filter(row => clean(row.nome).includes(clean(query)) &&
    (!category || row.categoria === category) &&
    (!availability || row.disponivel === (availability === 'available')));
  const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;

  return <>
    <div className="catalog-filters">
      <label>Buscar por nome<input type="search" value={query} onChange={e => {setQuery(e.target.value); setPage(1);}}/></label>
      <label>Categoria<select value={category} onChange={e => {setCategory(e.target.value); setPage(1);}}>
        <option value="">Todas</option>
        {categories.map(item => <option key={item}>{item}</option>)}
      </select></label>
      <label>Disponibilidade<select value={availability} onChange={e => {setAvailability(e.target.value); setPage(1);}}>
        <option value="">Todas</option>
        <option value="available">Disponíveis</option>
        <option value="unavailable">Indisponíveis</option>
      </select></label>
    </div>
    {matches.length ? <ul className="catalog-list">
      {matches.slice(start, start + pageSize).map(row => {
        const id = String(row.id);
        const thumbnail = productThumbnail(row);
        return <li key={id}>
          <div className="product-name">
            <ProductThumbnail key={thumbnail} src={thumbnail}/>
            <div><strong>{row.nome}</strong><small>{row.categoria || 'Sem categoria'}</small></div>
          </div>
          <span className="price">{priceLabel(row.preco)}</span>
          <div><span className={'pill' + (row.disponivel ? ' live' : '')}>{row.disponivel ? 'Disponível' : 'Indisponível'}</span></div>
          {edit && <div className="catalog-actions">
            {row.protegido || protectedLinks.has(id) ? <span className="pill">Histórico protegido</span> : <>
              <button type="button" className="button secondary" disabled={busy} onClick={() => edit(id)} aria-label={'Editar ' + row.nome}><Pencil size={16} aria-hidden="true"/> Editar</button>
              {archive && <button type="button" className="button secondary" disabled={busy} onClick={() => archive(row)} aria-label={'Arquivar ' + row.nome}><Archive size={16} aria-hidden="true"/> Arquivar</button>}
            </>}
          </div>}
        </li>;
      })}
    </ul> : <p className="empty">Nenhum produto encontrado.</p>}
    {totalPages > 1 && <nav className="paging" aria-label="Páginas dos produtos">
      <span aria-live="polite">Página {currentPage} de {totalPages}</span>
      <div>
        <button type="button" className="button secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Anterior</button>
        <button type="button" className="button secondary" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>Próxima</button>
      </div>
    </nav>}
  </>;
}
