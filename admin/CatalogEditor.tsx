import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Archive, ArrowDownUp, ArrowLeft, ArrowRight, Box, PackageCheck, Search, Star, Tags, Trash2 } from 'lucide-react';
import { ROSE_TIERS } from '../src/data/flowerRules';
import { catalogAdminRpc, readCatalog, type CatalogRow } from './auth';
import { clean, money, hashPhoto, getPhoto, putPhoto } from './model';
import { publishStaticPair } from './mediaPublication';
import { ArchivedProducts, type ArchivedProduct } from './ArchivedProducts';
import { ProductThumbnail, productThumbnail } from './ProductThumbnail';

const protectedLinks = new Set(['13', '15', '18', '19', '38', '39']);
const webpFile = (hash: string) => hash + '.webp';
type Variation = {quantidade: number; cor: string; preco: number};
interface Details {
  nome: string | null; descricao: string | null; preco: number | null; promocao: number | null;
  categoria_id: string | null; midia_id: string | null; disponivel: boolean;
  destaque: boolean; mais_vendido: boolean; variacoes: Variation[];
}
type Saved = {id: string; versao: number; dados: Details; base?: string; produto_id?: string};
type Overview = {
  produtos: {
    id: string | number; nome: string; protegido?: boolean; disponivel: boolean;
    categoria?: string | null; categoria_id?: string | null; categoria_nome?: string | null;
    preco?: number | string | null; promocao?: number | string | null; preco_promocional?: number | string | null;
    imagem_url?: string | null; imagem_miniatura?: string | null; midia_id?: string | null;
    destaque?: boolean; mais_vendido?: boolean; is_featured?: boolean; is_best_seller?: boolean;
    criado_em?: string | null; dados?: Partial<Details>;
  }[];
  categorias: {id: string; nome: string; nome_exibicao?: string | null}[];
  midias: {id: string; principal: string; miniatura?: string}[];
  rascunhos: {id: string; nome: string}[];
  arquivados?: ArchivedProduct[];
};
type Result = {rascunho: string; versao: number; produto_id: string | null};
type Editor = {rascunho: string; versao: number; id: string | null; base: string | null; dados: Details};
const empty: Details = {nome:'', descricao:'', preco:null, promocao:null, categoria_id:null,
  midia_id:null, disponivel:true, destaque:false, mais_vendido:false, variacoes:[]};
const blank = (): Editor => ({rascunho:crypto.randomUUID(),versao:0,id:null,base:null,dados:empty});

type ProductView = {
  id: string; nome: string; categoria: string; disponivel: boolean; protegido: boolean;
  preco: number | null | undefined; promocao: number | null | undefined; imagem_url?: string | null; imagem_miniatura?: string | null;
  destaque?: boolean; mais_vendido?: boolean; criado_em?: string | null;
};
const parsedPrice = (value: unknown) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};
const optionalFlag = (...values: unknown[]) => values.find(value => typeof value === 'boolean') as boolean | undefined;
const brl = (value: number) => new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'}).format(value);

export default function CatalogEditor({page, newRequest = 0, onViewCatalog}: {
  page: 'Visão geral' | 'Produtos'; newRequest?: number; onViewCatalog(): void;
}) {
  const [archiveRequest, setArchiveRequest] = useState<{deleteId?: string}>();
  const title = useRef<HTMLHeadingElement>(null);
  const [overview, setOverview] = useState<Overview>();
  const [publicRows, setPublicRows] = useState<CatalogRow[]>([]);
  const [editor, setEditor] = useState<Editor>();
  const [filter, setFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [showcaseFilter, setShowcaseFilter] = useState('');
  const [sort, setSort] = useState('name');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [images, setImages] = useState<{name: string; url: string}[]>([]);
  const [preparedPair, setPreparedPair] = useState<{thumbnail: Blob; detail: Blob; thumbnailHash: string; detailHash: string}>();
  const [selectedMedia, setSelectedMedia] = useState('');
  const [variations, setVariations] = useState<Variation[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const [filterPage, setFilterPage] = useState(1);
  const operation = useRef<{encoded:string; id:string} | undefined>(undefined);
  const inFlight = useRef(false);
  const lastNewRequest = useRef(0);

  async function readOverview() {
    const [adminResult, publicResult] = await Promise.allSettled([
      catalogAdminRpc<Overview>('fc_editor_catalogo',{alvo:null,rascunho:null}),
      readCatalog(new AbortController().signal),
    ]);
    if (adminResult.status === 'rejected') throw adminResult.reason;
    setOverview(adminResult.value);
    // The authenticated REST read is limited by RLS to available rows. The admin RPC
    // remains authoritative for unavailable and archived records.
    setPublicRows(publicResult.status === 'fulfilled' ? publicResult.value : []);
  }
  useEffect(() => { void readOverview().catch(e => setError(e.message)); }, []);
  useEffect(() => {
    if (newRequest <= lastNewRequest.current) return;
    lastNewRequest.current = newRequest;
    if (page === 'Produtos') choose(blank());
  }, [newRequest, page]);
  useEffect(() => () => { images.forEach(image => URL.revokeObjectURL(image.url)); }, [images]);

  function choose(data: Editor | undefined) {
    setEditor(data);
    setVariations(data?.dados.variacoes ?? []);
    setCategoryName('');
    setDirty(false);
    setImages([]);
    setPreparedPair(undefined);
    setSelectedMedia(data?.dados.midia_id ?? '');
  }
  async function run(action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true); setError(''); setMessage('');
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Operação não concluída.'); }
    finally { inFlight.current = false; setBusy(false); }
  }

  useEffect(() => {
    if (page === 'Produtos' && editor) {
      title.current?.focus();
      title.current?.scrollIntoView({block:'center'});
    }
  }, [page, editor?.rascunho]);

  function showArchive(deleteId?: string) {
    choose(undefined);
    onViewCatalog();
    setArchiveRequest({deleteId});
  }

  function open(id: string, draft: boolean) {
    void run(async () => {
      if (dirty && !window.confirm('Descartar as alterações ainda não salvas?')) return;
      if (draft) {
        const saved = await catalogAdminRpc<Saved | null>('fc_editor_catalogo',{alvo:null,rascunho:id});
        if (!saved) throw new Error('Rascunho encerrado. Atualize a lista.');
        choose({rascunho:id,versao:saved.versao,id:saved.produto_id ?? null,base:saved.base ?? null,dados:saved.dados});
      } else {
        const product = await catalogAdminRpc<{base:string;dados:Details;rascunho:Saved|null} | null>('fc_editor_catalogo',{alvo:id,rascunho:null});
        if (!product) throw new Error('Produto não encontrado.');
        const draft = product.rascunho;
        choose({rascunho:draft?.id ?? crypto.randomUUID(),versao:draft?.versao ?? 0,id,
          base:draft ? draft.base ?? null : product.base,dados:draft?.dados ?? product.dados});
      }
      onViewCatalog();
    });
  }

  async function send(action: 'salvar' | 'publicar' | 'descartar', details?: Details) {
    if (!editor) return;
    const pedido = {acao:action,rascunho:editor.rascunho,versao:editor.versao,
      produto_id:editor.id,base:editor.base,...(details ? {dados:details} : {})};
    const encoded = JSON.stringify(pedido);
    if (operation.current?.encoded !== encoded) operation.current = {encoded,id:crypto.randomUUID()};
    const result = await catalogAdminRpc<Result>('fc_gravar_catalogo',{pedido:{...pedido,operacao:operation.current.id}});
    operation.current = undefined;
    if (details) {
      setEditor({...editor,versao:result.versao,dados:details});
      setDirty(false);
      setMessage('Rascunho salvo. Confira os dados antes de publicar.');
    } else {
      choose(undefined);
      setMessage(action === 'publicar' ? 'Publicação concluída.' : 'Rascunho descartado.');
      await readOverview();
    }
  }

  async function publishPreparedPair() {
    if (!preparedPair) return;
    const published = await publishStaticPair(preparedPair.thumbnail, preparedPair.detail);
    if (published.awaitingPublication) {
      setMessage('Os WebP foram enviados. O domínio público ainda não os disponibiliza; aguarde a atualização automática e pressione Publicar imagens novamente. O produto ainda não foi publicado.');
      return;
    }
    if (published.localOnly || !published.mediaId) {
      setMessage('WebP gravados somente na cópia local. O par não foi registrado no Supabase e não pode ser associado a um produto real.');
      return;
    }
    setSelectedMedia(published.mediaId);
    setDirty(true);
    setPreparedPair(undefined);
    setImages([]);
    setMessage(published.duplicate
      ? 'Os arquivos WebP já existiam. Par aprovado e selecionado para este produto.'
      : 'Par WebP publicado e aprovado. Ele já está selecionado para este produto.');
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const category = String(data.get('categoria') ?? '');
    const tiered = clean(overview?.categorias.find(c => c.id===category)?.nome ?? '')==='buques';
    void run(async () => {
      await send('salvar',{
        nome:String(data.get('nome')).trim(), descricao:String(data.get('descricao')).trim(),
        categoria_id:category, preco:tiered ? ROSE_TIERS[0].price : data.get('preco') ? Number(data.get('preco')) : null,
        promocao:!tiered && data.get('promocao') ? Number(data.get('promocao')) : null,
        midia_id:selectedMedia || null, disponivel:data.has('disponivel'),
        destaque:data.has('destaque'), mais_vendido:data.has('mais_vendido'), variacoes:tiered ? [] : variations,
      });
    });
  }

  function archive() {
    if (!editor?.id || !editor.base || editor.versao > 0 || dirty || protectedLinks.has(editor.id)) return;
    if (!window.confirm('Arquivar "' + editor.dados.nome + '" da vitrine e da lista? O registro e as imagens serão preservados.')) return;
    const { id, base } = editor;
    void run(async () => {
      const done = await catalogAdminRpc<boolean>('fc_arquivar_produto', { alvo: id, base });
      if (done !== true) throw new Error('O arquivamento não foi confirmado.');
      choose(undefined);
      setMessage('Produto arquivado. O cadastro e as imagens foram preservados.');
      await readOverview();
    });
  }

  function archiveFromList(product: ProductView, deleting = false) {
    if (product.protegido || protectedLinks.has(product.id) || (deleting && product.id === '1')) return;
    if (dirty) {
      setError('Volte a Produtos e salve ou descarte as alterações pendentes antes de continuar.');
      return;
    }
    const question = deleting
      ? 'Arquivar “' + product.nome + '” para iniciar a exclusão? Na próxima etapa você precisará digitar EXCLUIR. Se cancelar lá, o produto ficará arquivado.'
      : 'Arquivar “' + product.nome + '”? O cadastro e as imagens serão preservados.';
    if (!window.confirm(question)) return;
    void run(async () => {
      const current = await catalogAdminRpc<{base:string; dados:Details; rascunho:Saved|null} | null>(
        'fc_editor_catalogo', {alvo:product.id,rascunho:null},
      );
      if (!current?.base || current.dados.nome !== product.nome) throw new Error('Produto alterado. Atualize a lista e confira o cadastro.');
      if (current.rascunho) throw new Error('Conclua ou descarte o rascunho antes de arquivar este produto.');
      const archived = await catalogAdminRpc<boolean>('fc_arquivar_produto', {alvo:product.id,base:current.base});
      if (archived !== true) throw new Error('O arquivamento não foi confirmado.');
      if (editor?.id === product.id) choose(undefined);
      setMessage('Produto arquivado. O cadastro e as imagens foram preservados.');
      await readOverview();
      if (deleting) showArchive(product.id);
    });
  }

  function manageArchive(row: ArchivedProduct, action: 'restaurar' | 'excluir', confirmation = '') {
    if (protectedLinks.has(row.id) || (action === 'excluir' && (row.id === '1' || row.protegido !== false || !row.revisao || confirmation !== 'EXCLUIR'))) return;
    void run(async () => {
      const ok = await catalogAdminRpc<boolean>('fc_gerenciar_arquivo', {
        alvo: row.id, revisao: row.revisao, acao: action, confirmacao: confirmation,
      });
      if (ok !== true) throw new Error('A alteração do arquivo não foi confirmada.');
      setMessage(action === 'restaurar'
        ? 'Produto restaurado.'
        : 'Cadastro excluído definitivamente. Os arquivos de imagem foram preservados.');
      await readOverview();
    });
  }
  function prepare(file?: File) {
    if (!file) return;
    void run(async () => {
      const { prepareImageReview } = await import('../src/admin/imageOptimization');
      const review = await prepareImageReview(file);
      try {
        const { thumbnail, detail } = review.confirm();
        const [thumbnailHash, detailHash] = await Promise.all([hashPhoto(thumbnail), hashPhoto(detail)]);
        const variants = [{image:thumbnail,name:webpFile(thumbnailHash)}, {image:detail,name:webpFile(detailHash)}];
        const hash = detailHash;
        if (!await getPhoto(hash)) await putPhoto({ hash, thumb: thumbnail, main: detail });
        setPreparedPair({thumbnail, detail, thumbnailHash, detailHash});
        setImages(variants.map(({image,name}) => ({name,url:URL.createObjectURL(image)})));
        setSelectedMedia('');
        setDirty(true);
      } finally { review.dispose(); }
    });
  }

  const [selected, setSelected] = useState('');
  useEffect(() => { setSelected(editor?.dados.categoria_id ?? ''); }, [editor?.rascunho]);
  const tiered = clean(overview?.categorias.find(c => c.id===selected)?.nome ?? '')==='buques';
  const data = editor?.dados;
  const unsupportedPublication = Boolean(data?.disponivel && data.variacoes.length && !tiered);
  const localMediaPublisher = import.meta.env.DEV && location.origin === 'http://127.0.0.1:4180';
  const publicById = new Map(publicRows.map(row => [String(row.id), row]));
  const mediaById = new Map((overview?.midias ?? []).map(media => [media.id, media]));
  const products: ProductView[] = (overview?.produtos ?? []).map(raw => {
    const id = String(raw.id);
    const publicRow = publicById.get(id);
    const details = raw.dados ?? {};
    const categoryRecord = overview?.categorias.find(item => item.id === (raw.categoria_id ?? details.categoria_id));
    const categoryName = publicRow?.categoria ?? raw.categoria ?? raw.categoria_nome ??
      (categoryRecord ? categoryRecord.nome_exibicao ?? categoryRecord.nome : 'Categoria não carregada');
    const media = mediaById.get(String(raw.midia_id ?? details.midia_id ?? ''));
    const priceValue = publicRow?.preco !== undefined ? publicRow.preco : raw.preco !== undefined ? raw.preco : details.preco;
    const promoValue = publicRow?.preco_promocional !== undefined ? publicRow.preco_promocional :
      raw.preco_promocional !== undefined ? raw.preco_promocional : raw.promocao !== undefined ? raw.promocao : details.promocao;
    return {
      id, nome: raw.nome, categoria: categoryName, disponivel: raw.disponivel,
      protegido: raw.protegido ?? protectedLinks.has(id),
      preco: parsedPrice(priceValue),
      promocao: parsedPrice(promoValue),
      imagem_url: publicRow?.imagem_url ?? raw.imagem_url ?? media?.principal,
      imagem_miniatura: publicRow?.imagem_miniatura ?? raw.imagem_miniatura ?? media?.miniatura,
      destaque: optionalFlag(publicRow?.is_featured, raw.is_featured, raw.destaque, details.destaque),
      mais_vendido: optionalFlag(publicRow?.is_best_seller, raw.is_best_seller, raw.mais_vendido, details.mais_vendido),
      criado_em: raw.criado_em,
    };
  });
  const matchingProducts = products.filter(p => clean(p.nome).includes(clean(filter)) &&
    (!categoryFilter || p.categoria === categoryFilter) &&
    (!availabilityFilter || p.disponivel === (availabilityFilter === 'available')) &&
    (!showcaseFilter || (showcaseFilter === 'featured' && p.destaque) ||
      (showcaseFilter === 'best' && p.mais_vendido) || (showcaseFilter === 'promo' && p.promocao !== null && p.promocao !== undefined)) &&
    (!minPrice || ((p.promocao ?? p.preco) !== null && (p.promocao ?? p.preco) !== undefined && (p.promocao ?? p.preco)! >= Number(minPrice))) &&
    (!maxPrice || ((p.promocao ?? p.preco) !== null && (p.promocao ?? p.preco) !== undefined && (p.promocao ?? p.preco)! <= Number(maxPrice))));
  matchingProducts.sort((a,b) => {
    if (sort === 'priceAsc') return (a.promocao ?? a.preco ?? Number.MAX_SAFE_INTEGER) - (b.promocao ?? b.preco ?? Number.MAX_SAFE_INTEGER) || a.nome.localeCompare(b.nome, 'pt-BR');
    if (sort === 'priceDesc') return (b.promocao ?? b.preco ?? 0) - (a.promocao ?? a.preco ?? 0) || a.nome.localeCompare(b.nome, 'pt-BR');
    if (sort === 'date') return (b.criado_em ?? '').localeCompare(a.criado_em ?? '') || a.nome.localeCompare(b.nome, 'pt-BR');
    return a.nome.localeCompare(b.nome, 'pt-BR', {sensitivity:'base'}) || a.id.localeCompare(b.id);
  });
  const pageCount = Math.max(1, Math.ceil(matchingProducts.length / 12));
  const currentPage = Math.min(filterPage, pageCount);
  const pageProducts = matchingProducts.slice((currentPage - 1) * 12, currentPage * 12);
  const metricRows = [
    {label:'Produtos cadastrados', value:products.length, description:'Registros disponíveis no catálogo administrativo.', icon:Box},
    {label:'Disponíveis', value:products.filter(p=>p.disponivel).length, description:'Itens liberados para aparecer na loja.', icon:PackageCheck},
    {label:'Indisponíveis', value:products.filter(p=>!p.disponivel).length, description:'Itens preservados, ocultos da compra.', icon:Box},
    {label:'Destaques', value:products.every(p=>p.destaque !== undefined) ? products.filter(p=>p.destaque).length : '—', description:'Itens com selo Destaque ativo.', icon:Star},
    {label:'Em promoção', value:products.every(p=>p.promocao !== undefined) ? products.filter(p=>p.promocao !== null).length : '—', description:'Itens com preço promocional cadastrado.', icon:Tags},
    {label:'Mais vendidos', value:products.every(p=>p.mais_vendido !== undefined) ? products.filter(p=>p.mais_vendido).length : '—', description:'Itens selecionados para essa vitrine.', icon:Star},
  ];
  const productRows = (rows: ProductView[]) => rows.length ? <ul className="products">{rows.map(product => {
    const thumb = productThumbnail({imagem_url:product.imagem_url, imagem_miniatura:product.imagem_miniatura});
    return <li key={product.id}>
      <div className="product-name"><ProductThumbnail src={thumb}/><div><strong>{product.nome}</strong><small>{product.categoria}</small></div></div>
      <div className="price"><strong>{product.promocao !== null && product.promocao !== undefined ? brl(product.promocao) :
        product.preco !== undefined ? product.preco !== null ? brl(product.preco) : 'Sem preço' : 'Não carregado'}</strong>
        {product.promocao !== null && product.promocao !== undefined && product.preco !== null && product.preco !== undefined && <small><s>{brl(product.preco)}</s></small>}</div>
      <div className="statuses"><span className={product.disponivel ? 'pill live' : 'pill'}>{product.disponivel ? 'Disponível' : 'Indisponível'}</span>
        {product.destaque && <span className="pill gold">★ Destaque</span>}{product.mais_vendido && <span className="pill">Mais vendidos</span>}</div>
      <div className="row-actions">
        {product.protegido ? <span className="pill">Histórico protegido</span> : <>
          <button className="button secondary" aria-label={'Editar ' + product.nome} disabled={busy} onClick={() => open(product.id,false)}>Editar</button>
          {!protectedLinks.has(product.id) && <>
            <button className="button secondary" aria-label={'Arquivar ' + product.nome} disabled={busy} onClick={() => archiveFromList(product)}><Archive size={15}/> Arquivar</button>
            {product.id !== '1' && <button className="button danger" aria-label={'Excluir ' + product.nome} disabled={busy} onClick={() => archiveFromList(product,true)}><Trash2 size={15}/> Excluir</button>}
          </>}
        </>}
      </div>
    </li>;
  })}</ul> : <p className="empty">Nenhum produto corresponde aos filtros.</p>;
  return <>
    {error && <p className="error" role="alert">{error}</p>}
    {message && <p className="notice" role="status">{message}</p>}
    {!overview && !error && <p role="status">Carregando os dados reais do catálogo…</p>}
    {page === 'Visão geral' && overview && <>
      <div className="metrics">{metricRows.map(metric => <article className="metric" key={metric.label}><div><span>{metric.label}</span><metric.icon size={19}/></div>
        <strong>{metric.value}</strong><p>{metric.description}</p></article>)}
        <article className="metric archive-metric">
          <div><span>Arquivados</span><Archive size={19}/></div>
          <strong>{overview.arquivados?.length ?? 0}</strong>
          <button type="button" disabled={busy} onClick={() => {
            if (!dirty || window.confirm('Descartar alterações ainda não salvas e abrir os arquivados?')) showArchive();
          }}>Ver arquivados</button>
        </article>
      </div>
      <section className="panel"><div className="section-head"><div><h2>Produtos do catálogo</h2><p>Dados atuais recebidos do catálogo administrativo.</p></div>
        <button className="button secondary" onClick={onViewCatalog}>Ver catálogo <ArrowRight size={16}/></button></div>
        {productRows(products.slice(0,5))}</section>
    </>}
    {page === 'Produtos' && !editor && <>
      <section className="panel"><div className="filters">
        <label><Search size={16}/> Buscar produto<input value={filter} placeholder="Ex.: buquê" onChange={e=>{setFilter(e.target.value);setFilterPage(1);}}/></label>
        <label>Categoria<select value={categoryFilter} onChange={e=>{setCategoryFilter(e.target.value);setFilterPage(1);}}><option value="">Todas</option>
          {[...new Set(products.map(p=>p.categoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR')).map(item=><option key={item}>{item}</option>)}</select></label>
        <label>Situação<select value={availabilityFilter} onChange={e=>{setAvailabilityFilter(e.target.value);setFilterPage(1);}}><option value="">Todas</option><option value="available">Disponível</option><option value="unavailable">Indisponível</option></select></label>
        <label>Vitrine<select value={showcaseFilter} onChange={e=>{setShowcaseFilter(e.target.value);setFilterPage(1);}}><option value="">Todas</option><option value="featured">Destaques</option><option value="best">Mais vendidos</option><option value="promo">Promoções</option></select></label>
        <label><ArrowDownUp size={15}/> Ordenação<select value={sort} onChange={e=>{setSort(e.target.value);setFilterPage(1);}}><option value="name">Nome A–Z</option><option value="priceAsc">Menor preço</option><option value="priceDesc">Maior preço</option><option value="date">Data mais recente</option></select></label>
        <label>Preço mínimo (R$)<input type="number" min="0" step=".01" value={minPrice} onChange={e=>{setMinPrice(e.target.value);setFilterPage(1);}}/></label>
        <label>Preço máximo (R$)<input type="number" min="0" step=".01" value={maxPrice} onChange={e=>{setMaxPrice(e.target.value);setFilterPage(1);}}/></label>
        <button className="button secondary" onClick={()=>{setFilter('');setCategoryFilter('');setAvailabilityFilter('');setShowcaseFilter('');setMinPrice('');setMaxPrice('');setFilterPage(1);}}>Limpar filtros</button>
      </div>
      {overview && overview.rascunhos.length > 0 && <div className="drafts"><h2>Rascunhos</h2><ul className="simple-list">{overview.rascunhos.map(d=><li key={d.id}><span>{d.nome} · Rascunho</span>
        <button className="button secondary" disabled={busy} onClick={()=>open(d.id,true)}>Abrir</button></li>)}</ul></div>}
      {productRows(pageProducts)}
      <footer className="paging"><span>{matchingProducts.length} produtos · Página {currentPage} de {pageCount}</span><div>
        <button type="button" className="button secondary" aria-label="Página anterior" disabled={currentPage===1} onClick={()=>setFilterPage(currentPage-1)}><ArrowLeft size={16}/></button>
        <button type="button" className="button secondary" aria-label="Próxima página" disabled={currentPage===pageCount} onClick={()=>setFilterPage(currentPage+1)}><ArrowRight size={16}/></button>
      </div></footer></section>
      <ArchivedProducts request={archiveRequest} onOpened={() => setArchiveRequest(undefined)} rows={overview?.arquivados ?? []} busy={busy} onAction={manageArchive}/>
    </>}
    {page === 'Produtos' && editor && data && <section className="panel form-panel">
      <div className="section-head"><h2 ref={title} tabIndex={-1}>{editor.id ? 'Editar produto' : 'Novo produto'}</h2><button className="button secondary" disabled={busy} onClick={()=>void run(async()=>{choose(undefined);await readOverview();})}>Voltar ao catálogo</button></div>
      <form key={editor.rascunho} onSubmit={save} onChange={() => setDirty(true)}>
      <fieldset disabled={busy} className="form-grid">
        <label>Nome<input name="nome" defaultValue={data.nome ?? ''} maxLength={100} required/></label>
        <label>Categoria<select name="categoria" required value={selected} onChange={e=>setSelected(e.target.value)}>
          <option value="">Selecione</option>{overview?.categorias.map(c=><option key={c.id} value={c.id}>{c.nome_exibicao ?? c.nome}</option>)}
        </select></label>
        <div className="wide inline-form"><label>Nova categoria<input value={categoryName}
          maxLength={60} onChange={e=>setCategoryName(e.target.value)}/></label>
          <button type="button" className="button secondary" disabled={!categoryName.trim()}
            onClick={()=>void run(async()=>{
              const item=await catalogAdminRpc<{id:string;nome:string}>('fc_criar_categoria',{rotulo:categoryName});
              setOverview(current=>current && {...current,categorias:[...current.categorias,item]});
              setSelected(item.id);setCategoryName('');setDirty(true);
            })}>Criar categoria</button></div>
        <label className="wide">Descrição<textarea name="descricao" rows={3} defaultValue={data.descricao ?? ''} maxLength={1500}/></label>
        {tiered ? <p className="wide">Branca, rosa, vermelha ou variadas. {ROSE_TIERS.map(t=>t.label+' · '+money(t.price*100)).join(' / ')}</p> : <>
          <label>Preço em reais<input name="preco" type="number" min=".01" step=".01" required={!editor.id} defaultValue={data.preco ?? ''}/></label>
          <label>Promoção em reais<input name="promocao" type="number" min=".01" step=".01" defaultValue={data.promocao ?? ''}/></label>
          <section className="wide">
            <h3>Variações opcionais</h3>
            {variations.map((item,index)=><div className="form-grid" key={index}>
              <label>Quantidade<input type="number" min="1" max="100" required value={item.quantidade || ''}
                onChange={e=>setVariations(values=>values.map((v,i)=>i===index?{...v,quantidade:Number(e.target.value)}:v))}/></label>
              <label>Cor<input maxLength={60} required value={item.cor}
                onChange={e=>setVariations(values=>values.map((v,i)=>i===index?{...v,cor:e.target.value}:v))}/></label>
              <label>Preço da variação<input type="number" min=".01" step=".01" required value={item.preco || ''}
                onChange={e=>setVariations(values=>values.map((v,i)=>i===index?{...v,preco:Number(e.target.value)}:v))}/></label>
              <button type="button" className="button secondary" onClick={()=>{
                setVariations(values=>values.filter((_,i)=>i!==index)); setDirty(true);
              }}>Remover variação</button>
            </div>)}
            <button type="button" className="button secondary" disabled={variations.length>=20} onClick={()=>{
              setVariations(values=>[...values,{quantidade:1,cor:'',preco:0}]); setDirty(true);
            }}>Adicionar variação</button>
          </section>
        </>}
        <label>Par de imagens aprovado<select name="midia" value={selectedMedia} onChange={e => {setSelectedMedia(e.target.value);setDirty(true);}}>
          <option value="">Selecione um par aprovado</option>{overview?.midias.map(m=><option key={m.id} value={m.id}>{m.principal.slice(0,12)}</option>)}
        </select></label>
        <div className="checks">
          <label><input name="disponivel" type="checkbox" defaultChecked={data.disponivel}/> Disponível</label>
          <label><input name="destaque" type="checkbox" defaultChecked={data.destaque}/> Destaque</label>
          <label><input name="mais_vendido" type="checkbox" defaultChecked={data.mais_vendido}/> Mais vendido</label>
        </div>
      </fieldset>
      <button className="button primary" disabled={busy}>Salvar rascunho</button>
      {editor.id && !protectedLinks.has(editor.id) && <button type="button" className="button secondary"
        disabled={busy || dirty || editor.versao > 0 || !editor.base} onClick={archive}>Arquivar produto</button>}
      {editor.versao > 0 && <>
        {unsupportedPublication && !dirty && <p role="status">A vitrine não suporta essas variações. Retire as opções ou mantenha o produto indisponível.</p>}
        <button type="button" className="button secondary" disabled={busy || dirty || unsupportedPublication}
          onClick={()=>void run(()=>send('publicar'))}>{data.disponivel ? 'Publicar rascunho' : 'Salvar como indisponível'}</button>
        <button type="button" className="button secondary" disabled={busy}
          onClick={()=>void run(()=>send('descartar'))}>Descartar rascunho</button>
      </>}
      <div className="upload">
      <label>Preparar miniatura e foto principal em WebP<input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp"
        onChange={e=>prepare(e.target.files?.[0])}/></label>
      {images.length === 2 && <div className="previews">{images.map((image,index)=><figure key={image.name}>
        <img src={image.url} alt={index === 0 ? 'Prévia da miniatura WebP' : 'Prévia da imagem principal WebP'}/>
        <figcaption>{index === 0 ? 'Miniatura · até 60 KiB' : 'Imagem principal · até 300 KiB'}</figcaption>
      </figure>)}</div>}
      {preparedPair && <>
        <p>Prévias prontas. A miniatura respeita 60 KiB e a foto principal 300 KiB. Os arquivos só serão enviados após a confirmação abaixo.</p>
        <button type="button" className="button secondary" disabled={busy || (!localMediaPublisher && !import.meta.env.VITE_ADMIN_STATIC_MEDIA_ENDPOINT)}
          onClick={() => void run(publishPreparedPair)}>{localMediaPublisher ? 'Gravar arquivos somente na cópia local' : 'Publicar e registrar par de imagens'}</button>
        {localMediaPublisher && <p>Modo local: os arquivos serão gravados em assets/catalog, mas não receberão registro de aprovação no Supabase.</p>}
        {!localMediaPublisher && !import.meta.env.VITE_ADMIN_STATIC_MEDIA_ENDPOINT && <p>Publicação real indisponível nesta cópia: falta configurar o endpoint HTTPS seguro do publicador estático.</p>}
      </>}
      </div>
      </form>
    </section>}
  </>;
}
