import { useEffect, useState } from 'react';
import { readCatalog, type CatalogRow } from './auth';
import { ProductList } from './ProductList';

export function ReadOnlyCatalog({ logout }: { logout: () => void }) {
  const [catalog, setCatalog] = useState<CatalogRow[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void readCatalog(controller.signal).then(rows => {
      if (!controller.signal.aborted) setCatalog(rows);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, []);

  return <main className="login"><section className="panel catalog-read-only">
    <p className="eyebrow">FLORICULTURA CARVALHO</p>
    <h1>Catálogo de produção</h1>
    <p>Somente leitura</p>
    <button type="button" className="button secondary" onClick={logout}>Sair</button>
    {failed ? <p role="alert">Não foi possível carregar o catálogo. Recarregue para tentar novamente.</p> :
      !catalog ? <p role="status">Carregando catálogo…</p> : <>
        <p>{catalog.length} produtos · {catalog.filter(row => row.disponivel).length} disponíveis</p>
        <ProductList rows={catalog}/>
      </>}
  </section></main>;
}
