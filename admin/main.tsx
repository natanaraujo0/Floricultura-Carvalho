import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownUp, ArrowLeft, ArrowRight, Box, Check, ChevronRight, Flower2, HardDrive, Image as ImageIcon, LayoutDashboard, LogOut, Menu, PackageCheck, Plus, Search, Settings as Gear, Star, Tags, X } from 'lucide-react';
import type { ImageReview } from '../src/admin/imageOptimization';
import { categories as initialCategories, products as initialProducts, settings as initialSettings, clean, money, kib, usage, saved, persist, getPhoto, putPhoto, listPhotos, hashPhoto } from './model';
import type { Category, Photo, Product, Settings } from './model';
import { flowerColors, ROSE_TIERS } from '../src/data/flowerRules';
import './panel.css';

const storeUrl = 'https://floriculturacarvalho.com.br/';
const flowerCategory = (id: string) => id === '0' ? 'buques' :
  id === 'buques-especiais' || id === 'botoes' ? id : 'todos';

const navigation = [
  {name: 'Visão geral', icon: LayoutDashboard}, {name: 'Produtos', icon: Box}, {name: 'Categorias', icon: Tags},
  {name: 'Armazenamento', icon: HardDrive}, {name: 'Configurações', icon: Gear},
] as const;
type Page = typeof navigation[number]['name'];
const describeSavings = (percent: number) => percent < 0 ? Math.round(-percent) + '% maior que o original' : Math.round(percent) + '% de economia';

function PhotoCell({hash}: {hash?: string}) {
  const target = useRef<HTMLSpanElement>(null);
  const [url, setUrl] = useState('');
  useEffect(() => {
    setUrl('');
    if (!hash || !target.current) return;
    let closed = false;
    let resource = '';
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      void getPhoto(hash).then(photo => {
        if (!photo || closed) return;
        resource = URL.createObjectURL(photo.thumb);
        setUrl(resource);
      }).catch(() => {});
    });
    observer.observe(target.current);
    return () => { closed = true; observer.disconnect(); if (resource) URL.revokeObjectURL(resource); };
  }, [hash]);
  return <span ref={target} className="photo-cell">{url ? <img src={url} alt="" loading="lazy" decoding="async"/> : <ImageIcon size={18}/>}</span>;
}

function ProductForm({product, categories, createCategory, close, save}: {product?: Product; categories: Category[]; createCategory(name: string): Category; close(): void; save(product: Product): void}) {
  const [photo, setPhoto] = useState<{review: ImageReview; item: Photo; duplicate: boolean}>();
  const [busy, setBusy] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Product>();
  const [category, setCategory] = useState(product?.category ?? '');
  const [categoryName, setCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const kind = flowerCategory(category);
  const tiered = kind === 'buques';
  const colors = flowerColors(kind, name + ' ' + description);

  function addCategory() {
    try {
      const item = createCategory(categoryName);
      setCategory(item.id);
      setCategoryName('');
      setAddingCategory(false);
      setDraft(undefined);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar a categoria.');
    }
  }
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, []);
  useEffect(() => () => photo?.review.dispose(), [photo]);

  async function convert(file?: File) {
    if (!file) return;
    setImageFailed(false);
    const id = ++request.current;
    setBusy(true); setError(''); setPhoto(undefined); setDraft(undefined);
    let review: ImageReview | undefined;
    try {
      const {prepareImageReview} = await import('../src/admin/imageOptimization');
      review = await prepareImageReview(file);
      const {thumbnail, detail} = review.confirm();
      const hash = await hashPhoto(detail);
      const existing = await getPhoto(hash);
      if (id !== request.current) { review.dispose(); return; }
      setPhoto({review, item: existing ?? {hash, thumb: thumbnail, main: detail}, duplicate: Boolean(existing)});
    } catch (err) {
      review?.dispose();
      if (id === request.current) { setImageFailed(true); setError(err instanceof Error ? err.message : 'Erro ao preparar a imagem.'); }
    } finally { if (id === request.current) setBusy(false); }
  }

  function reviewProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || imageFailed) return;
    const data = new FormData(event.currentTarget);
    const cents = tiered ? ROSE_TIERS[0].price * 100 : Math.round(Number(data.get('price')) * 100);
    const promo = !tiered && data.get('promo') ? Math.round(Number(data.get('promo')) * 100) : undefined;
    const name = String(data.get('name')).trim();
    const category = String(data.get('category'));
    if (!name || !categories.some(item => item.id === category) || !Number.isSafeInteger(cents) || cents <= 0 ||
      (promo !== undefined && (!Number.isSafeInteger(promo) || promo <= 0 || promo >= cents))) {
      setError('Confira o nome, a categoria e o preço. A promoção deve ser menor que o preço normal.');
      return;
    }
    setError('');
    setDraft({
      id: product?.id ?? crypto.randomUUID(), date: product ? product.date : new Date().toISOString().slice(0, 10),
      name, category, cents, promotion: promo, description: String(data.get('description')).trim(),
      available: data.has('available'), featured: data.has('featured'), best: data.has('best'),
      hash: photo?.item.hash ?? product?.hash,
    });
  }

  async function confirm() {
    if (!draft || busy) return;
    setBusy(true); setError('');
    try {
      if (photo && !photo.duplicate) await putPhoto(photo.item);
      save(draft);
    } catch { setError('O armazenamento local não conseguiu salvar. Confira o espaço disponível e tente novamente.'); }
    finally { setBusy(false); }
  }

  return <section className="panel form-panel">
    <div className="section-head"><div><h2>{product ? 'Editar produto' : 'Cadastrar produto'}</h2><p>Os dados desta simulação ficam neste navegador.</p></div><button className="button secondary" onClick={close} disabled={busy}><X size={16}/> Fechar</button></div>
    <form onSubmit={reviewProduct} onChange={() => setDraft(undefined)}>
      <div className="form-grid">
        <label>Nome<input name="name" required maxLength={100} value={name} onChange={e => setName(e.target.value)}/></label>
        <div><label>Categoria<select name="category" required value={category} onChange={e => setCategory(e.target.value)}><option value="" disabled>Selecione</option>{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <button type="button" className="button secondary" onClick={() => setAddingCategory(!addingCategory)} aria-expanded={addingCategory}><Plus size={16}/> Nova categoria</button>
        </div>
        {addingCategory && <div className="wide inline-form"><label>Nome da categoria<input maxLength={60} value={categoryName} onChange={e => setCategoryName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCategory(); } }}/></label><button type="button" className="button primary" onClick={addCategory}>Criar categoria</button></div>}
        <div className="wide" hidden={tiered}><div className="form-grid">
          <label>Preço em reais<input name="price" type="number" step=".01" min=".01" required={!tiered} disabled={tiered} defaultValue={product && product.cents / 100}/></label>
          <label>Preço promocional em reais<input name="promo" type="number" step=".01" min=".01" disabled={tiered} defaultValue={product?.promotion && product.promotion / 100}/></label>
        </div></div>
        <label className="wide">Descrição<textarea name="description" rows={3} maxLength={1500} value={description} onChange={e => setDescription(e.target.value)}/></label>
        {colors && <div className="wide">
          <strong>Cores oferecidas</strong><p>{colors.map(color => color.label).join(', ')}</p>
          {tiered && <><strong>Quantidades e preços por buquê</strong><ul className="simple-list">{ROSE_TIERS.map(tier => <li key={tier.count}><span>{tier.label}</span><strong>{money(tier.price * 100)}</strong></li>)}</ul></>}
        </div>}
      </div>
      <div className="checks"><label><input type="checkbox" name="available" defaultChecked={product?.available ?? true}/> Disponível</label><label><input type="checkbox" name="featured" defaultChecked={product?.featured}/> Selo Destaque</label><label><input type="checkbox" name="best" defaultChecked={product?.best}/> Mais vendidos</label></div>
      <div className="upload">
        <label><ImageIcon size={20}/> Foto do produto<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { void convert(e.currentTarget.files?.[0]); }}/></label>
        <p>JPG, PNG ou WebP · miniatura até 60 KiB · principal até 300 KiB.</p>
        {busy && !draft && <p role="status">Preparando WebP no navegador…</p>}
        {photo && <div className="previews">
          <figure><img src={photo.review.thumbnailUrl} alt="Prévia da miniatura"/><figcaption>Miniatura · {kib(photo.review.thumbnail.bytes)} · {describeSavings(photo.review.thumbnail.savingsPercent)}</figcaption></figure>
          <figure><img src={photo.review.detailUrl} alt="Prévia da foto principal"/><figcaption>Principal · {kib(photo.review.detail.bytes)} · {describeSavings(photo.review.detail.savingsPercent)}</figcaption></figure>
          <p>Original · {kib(photo.review.originalBytes)}. {photo.duplicate && 'WebP duplicado por SHA-256. As versões salvas serão reutilizadas.'}</p>
        </div>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!draft && <button className="button primary" disabled={busy || imageFailed}>Revisar publicação</button>}
      {draft && <div className="confirm"><strong>Confirme a publicação simulada</strong><p>{draft.name} · {money(draft.promotion ?? draft.cents)} · {draft.available ? 'Disponível' : 'Indisponível'}</p><button type="button" className="button primary" onClick={() => void confirm()} disabled={busy}><Check size={16}/> Confirmar publicação simulada</button></div>}
    </form>
  </section>;
}

function CategoryList({items, products, save}: {items: Category[]; products: Product[]; save(items: Category[]): void}) {
  const [editing, setEditing] = useState<Category>();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!clean(name) || items.some(item => clean(item.name) === clean(name) && item.id !== editing?.id)) { setError('Informe um nome de categoria único.'); return; }
    const category = {id: editing?.id ?? crypto.randomUUID(), name: name.trim()};
    save(editing ? items.map(item => item.id === category.id ? category : item) : [...items, category]);
    setName(''); setEditing(undefined); setError('');
  }
  return <section className="panel"><div className="section-head"><div><h2>Organização do catálogo</h2><p>Renomear uma categoria mantém os produtos vinculados.</p></div></div>
    <form className="inline-form" onSubmit={submit}><label>{editing ? 'Editar categoria' : 'Nova categoria'}<input required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label><button className="button primary">{editing ? 'Salvar nome' : 'Adicionar categoria'}</button>{editing && <button type="button" className="button secondary" onClick={() => {setEditing(undefined);setName('');setError('');}}>Cancelar</button>}</form>
    {error && <p className="error" role="alert">{error}</p>}
    <ul className="simple-list">{items.map(item => <li key={item.id}><span><strong>{item.name}</strong><small>{products.filter(p => p.category === item.id).length} produtos</small></span><button className="button secondary" onClick={() => {setEditing(item);setName(item.name);setError('');}}>Editar</button></li>)}</ul>
  </section>;
}

function StoragePage() {
  const [data, setData] = useState<{files: number; thumb: number; main: number}>();
  const [scenario, setScenario] = useState("limit");
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    void listPhotos().then(photos => { if (active) setData({
      files: photos.length * 2, thumb: photos.reduce((n,p) => n+p.thumb.size,0), main: photos.reduce((n,p) => n+p.main.size,0),
    }); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  const perVisit = scenario === "local" && data?.files
    ? Math.round((3 * data.thumb + data.main) / (data.files / 2))
    : 3 * 60 * 1024 + 300 * 1024;
  return <div className="storage-panels">
    <section className="panel"><div className="section-head"><h2>Armazenamento local</h2><p>Tamanhos dos WebP salvos neste navegador.</p></div>
      {error && <p className="error" role="alert">O navegador não liberou o armazenamento local.</p>}
      <ul className="simple-list">
        <li><span>Arquivos WebP</span><strong>{data?.files ?? '—'}</strong></li>
        <li><span>Miniaturas</span><strong>{data ? usage(data.thumb) : '—'}</strong></li>
        <li><span>Fotos principais</span><strong>{data ? usage(data.main) : '—'}</strong></li>
        <li><span>Total armazenado</span><strong>{data ? usage(data.thumb + data.main) : '—'}</strong></li>
      </ul>
    </section>
    <section className="panel"><div className="section-head"><h2>Transferência de imagens</h2><p>Simulação sem cache, com 3 miniaturas e 1 foto principal por visita.</p></div>
      <label>Cenário<select value={scenario} onChange={e => setScenario(e.target.value)}>
        <option value="limit">Limites por imagem</option>
        <option value="local" disabled={!data?.files}>Média das imagens salvas</option>
      </select></label>
      <ul className="simple-list">
        <li><span>Transferência pelo painel local</span><strong>{usage(0)}</strong></li>
        <li><span>Estimativa por visita</span><strong>{usage(perVisit)}</strong></li>
        {[500, 1000, 5000, 10000].map(visits => <li key={visits}><span>{visits.toLocaleString('pt-BR')} visitas</span><strong>{usage(perVisit * visits)}</strong></li>)}
      </ul>
    </section>
  </div>;
}

function App() {
  const [page, setPage] = useState<Page>('Visão geral');
  const [open, setOpen] = useState(false);
  const [entered, setEntered] = useState(() => sessionStorage.getItem('fc-admin-demo') === 'yes');
  const [products, setProducts] = useState(() => saved('products', initialProducts));
  const [categories, setCategories] = useState(() => {
    const stored = saved('categories', initialCategories);
    return [...stored, ...initialCategories.filter(item =>
      (item.id === 'buques-especiais' || item.id === 'botoes') && !stored.some(category => category.id === item.id))];
  });
  const [settings, setSettings] = useState(() => ({...initialSettings, ...saved('settings', initialSettings)}));
  const [editor, setEditor] = useState<Product | 'new'>();
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [showcase, setShowcase] = useState('');
  const [order, setOrder] = useState('name');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [since, setSince] = useState('');
  const [index, setIndex] = useState(1);
  function go(next: Page) { setPage(next); setOpen(false); setEditor(undefined); setNotice(''); }
  function access() { sessionStorage.setItem('fc-admin-demo', 'yes'); setEntered(true); }
  function logout() { sessionStorage.removeItem('fc-admin-demo'); go('Visão geral'); setEntered(false); }
  function apply<T>(key: string, data: T, set: (data:T)=>void, message: string) {
    try { persist(key,data); set(data); setNotice(message); } catch { setNotice('Falha ao salvar neste navegador.'); }
  }
  function createCategory(name: string) {
    const normalized = clean(name);
    if (!normalized || categories.some(item => clean(item.name) === normalized)) {
      throw new Error('Informe um nome de categoria único.');
    }
    const item = {id: crypto.randomUUID(), name: name.trim()};
    const next = [...categories, item];
    persist('categories', next);
    setCategories(next);
    return item;
  }
  const matches = products.filter(p => (clean(p.name).includes(clean(query))) && (!category || p.category === category) &&
    (!minPrice || (p.promotion ?? p.cents) >= Math.round(Number(minPrice) * 100)) &&
    (!maxPrice || (p.promotion ?? p.cents) <= Math.round(Number(maxPrice) * 100)) &&
    (!since || Boolean(p.date && p.date >= since)) &&
    (!status || (status === 'available' ? p.available : !p.available)) &&
    (!showcase || (showcase === 'featured' && p.featured) || (showcase === 'best' && p.best) ||
      (showcase === 'promo' && p.promotion !== undefined)));
  matches.sort((a,b) => {
    if (order === 'priceAsc') return (a.promotion ?? a.cents)-(b.promotion ?? b.cents) || a.id.localeCompare(b.id);
    if (order === 'priceDesc') return (b.promotion ?? b.cents)-(a.promotion ?? a.cents) || a.id.localeCompare(b.id);
    if (order === 'date') return (b.date ?? '').localeCompare(a.date ?? '') || a.id.localeCompare(b.id);
    return a.name.localeCompare(b.name, 'pt-BR', {sensitivity: 'base'}) || a.id.localeCompare(b.id);
  });
  const total = Math.max(1, Math.ceil(matches.length / 12));
  const current = Math.min(index, total);
  function productList(rows: Product[]) {
    if (!rows.length) return <p className="empty">Nenhum produto corresponde aos filtros.</p>;
    return <ul className="products">{rows.map(p => <li key={p.id}>
      <div className="product-name"><PhotoCell hash={p.hash}/><div><strong>{p.name}</strong><small>{categories.find(c => c.id === p.category)?.name ?? 'Sem categoria'}</small></div></div>
      <div className="price"><strong>{money(p.promotion ?? p.cents)}</strong>{p.promotion !== undefined && <small><s>{money(p.cents)}</s></small>}</div>
      <div className="statuses"><span className={p.available ? 'pill live' : 'pill'}>{p.available ? 'Disponível' : 'Indisponível'}</span>{p.featured && <span className="pill gold">★ Destaque</span>}{p.best && <span className="pill">Mais vendidos</span>}</div>
      <div className="row-actions"><button className="button secondary" aria-label={'Editar ' + p.name} onClick={() => {go('Produtos');setEditor(p);}}>Editar <ChevronRight size={15}/></button>
        <button className="button secondary" aria-label={(p.available ? 'Desativar ' : 'Reativar ') + p.name} onClick={() => apply('products', products.map(item => item.id === p.id ? {...item, available: !item.available} : item), setProducts, p.available ? 'Produto desativado.' : 'Produto reativado.')}>{p.available ? 'Desativar' : 'Reativar'}</button></div>
    </li>)}</ul>;
  }
  const metrics = [
    {label:'Produtos cadastrados', value:products.length, description:'Todos os itens da demonstração.', icon:Box},
    {label:'Disponíveis', value:products.filter(p=>p.available).length, description:'Itens marcados para aparecer na loja.', icon:PackageCheck},
    {label:'Indisponíveis', value:products.filter(p=>!p.available).length, description:'Itens desativados no catálogo.', icon:Box},
    {label:'Destaques', value:products.filter(p=>p.featured).length, description:'Itens com selo Destaque.', icon:Star},
    {label:'Em promoção', value:products.filter(p=>p.promotion !== undefined).length, description:'Itens com preço promocional definido.', icon:Tags},
    {label:'Mais vendidos', value:products.filter(p=>p.best).length, description:'Itens marcados para essa vitrine.', icon:Star},
  ];
  if (!entered) return <main className="login"><section className="panel"><div className="brand-mark"><Flower2/></div><p className="eyebrow">FLORICULTURA CARVALHO</p><h1>Painel administrativo</h1><span className="pill gold">Dados simulados</span><p>Explore a demonstração local. O login real será conectado ao Supabase Auth em outra etapa.</p><button className="button primary" onClick={access}>Entrar na demonstração <ArrowRight size={16}/></button></section></main>;
  return <div className="shell">
    {open && <button className="overlay" aria-label="Fechar menu" onClick={() => setOpen(false)}/>}
    <aside className={open ? 'side open' : 'side'}>
      <div className="brand"><div className="brand-mark"><Flower2 size={22}/></div><span>Floricultura<strong>Carvalho</strong></span></div>
      <nav aria-label="Administração">{navigation.map(item => <button key={item.name} aria-current={page === item.name ? 'page' : undefined} onClick={() => go(item.name)}><item.icon size={19}/>{item.name}</button>)}</nav>
      <button className="logout" onClick={logout}><LogOut size={18}/> Sair da demonstração</button>
    </aside>
    <main className="workspace">
      <header className="top"><div><button className="icon menu" aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={24}/></button><span>Administração <ChevronRight size={14}/> {page}</span></div><div className="top-actions"><span className="pill gold">Dados simulados</span><a className="button secondary" href={storeUrl} target="_blank" rel="noopener noreferrer">Ver loja <ArrowRight size={16}/></a></div></header>
      <div className="content">
        <div className="page-head"><div><p className="eyebrow">FLORICULTURA CARVALHO</p><h1>{page}</h1><p>{{'Visão geral':'Acompanhe a disponibilidade, as promoções e a organização do catálogo.',Produtos:'Gerencie os produtos e prepare as próximas alterações da vitrine.',Categorias:'Organize os produtos nas categorias da loja.',Armazenamento:'Confira o espaço ocupado e a estimativa de transferência.',Configurações:'Edite os dados de atendimento na demonstração.'}[page]}</p></div>
        {(page === 'Visão geral' || page === 'Produtos') && <button className="button primary" onClick={() => {go('Produtos');setEditor('new');}}><Plus size={17}/> Novo produto</button>}</div>
        {notice && <p className="notice" role="status">{notice}</p>}
        {page === 'Visão geral' && <><div className="metrics">{metrics.map(m => <article className="metric" key={m.label}><div><span>{m.label}</span><m.icon size={19}/></div><strong>{m.value}</strong><p>{m.description}</p></article>)}</div>
        <section className="panel"><div className="section-head"><div><h2>Produtos do catálogo</h2><p>Uma amostra dos itens disponíveis para edição.</p></div><button className="button secondary" onClick={() => go('Produtos')}>Ver catálogo <ArrowRight size={16}/></button></div>{productList(products.slice(0,5))}</section></>}
        {page === 'Produtos' && (editor ? <ProductForm key={editor === 'new' ? 'new' : editor.id} product={editor === 'new' ? undefined : editor} categories={categories} createCategory={createCategory} close={() => setEditor(undefined)} save={p => {
          const next = editor === 'new' ? [...products,p] : products.map(item => item.id === p.id ? p : item);
          persist('products',next);setProducts(next);setEditor(undefined);setNotice('Publicação simulada salva neste navegador.');
        }}/> : <section className="panel"><div className="filters">
          <label><Search size={16}/> Buscar produto<input value={query} placeholder="Ex.: buquê" onChange={e=>{setQuery(e.target.value);setIndex(1);}}/></label>
          <label>Categoria<select value={category} onChange={e=>{setCategory(e.target.value);setIndex(1);}}><option value="">Todas</option>{categories.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
          <label>Situação<select value={status} onChange={e=>{setStatus(e.target.value);setIndex(1);}}><option value="">Todas</option><option value="available">Disponível</option><option value="unavailable">Indisponível</option></select></label>
          <label>Vitrine<select value={showcase} onChange={e=>{setShowcase(e.target.value);setIndex(1);}}><option value="">Todas</option><option value="featured">Destaques</option><option value="best">Mais vendidos</option><option value="promo">Promoções</option></select></label>
          <label><ArrowDownUp size={15}/> Ordenação<select value={order} onChange={e=>{setOrder(e.target.value);setIndex(1);}}><option value="name">Nome A–Z</option><option value="priceAsc">Menor preço</option><option value="priceDesc">Maior preço</option><option value="date">Data mais recente</option></select></label>
          <label>Preço mínimo (R$)<input type="number" min="0" step=".01" value={minPrice} onChange={e=>{setMinPrice(e.target.value);setIndex(1);}}/></label>
          <label>Preço máximo (R$)<input type="number" min="0" step=".01" value={maxPrice} onChange={e=>{setMaxPrice(e.target.value);setIndex(1);}}/></label>
          <label>Cadastrado a partir de<input type="date" value={since} onChange={e=>{setSince(e.target.value);setIndex(1);}}/></label>
          <button className="button secondary" onClick={()=>{setQuery('');setCategory('');setStatus('');setShowcase('');setMinPrice('');setMaxPrice('');setSince('');setIndex(1);}}>Limpar filtros</button>
        </div>{productList(matches.slice((current-1)*12,current*12))}<footer className="paging"><span>{matches.length} produtos · Página {current} de {total}</span><div><button className="button secondary" aria-label="Página anterior" disabled={current === 1} onClick={()=>setIndex(current-1)}><ArrowLeft size={16}/></button><button className="button secondary" aria-label="Próxima página" disabled={current === total} onClick={()=>setIndex(current+1)}><ArrowRight size={16}/></button></div></footer></section>)}
        {page === 'Categorias' && <CategoryList items={categories} products={products} save={items=>apply('categories',items,setCategories,'Categorias salvas neste navegador.')}/>}
        {page === 'Armazenamento' && <StoragePage/>}
        {page === 'Configurações' && <section className="panel form-panel"><h2>Identidade e atendimento</h2><form onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);const values: Settings={name:String(d.get('name')).trim(),email:String(d.get('email')).trim(),phone:String(d.get('phone')).trim(),address:String(d.get('address')).trim(),hours:String(d.get('hours')).trim()};if(values.name)apply('settings',values,setSettings,'Configurações salvas neste navegador.');}}>
          <div className="form-grid"><label>Nome da loja<input name="name" defaultValue={settings.name} required maxLength={100}/></label><label>E-mail de atendimento<input name="email" type="email" defaultValue={settings.email} maxLength={150}/></label><label>WhatsApp<input name="phone" type="tel" defaultValue={settings.phone} maxLength={30}/></label><label>Endereço<input name="address" defaultValue={settings.address} maxLength={200}/></label><label className="wide">Horário de funcionamento<textarea name="hours" defaultValue={settings.hours} rows={3} maxLength={300}/></label></div><button className="button primary">Salvar configurações</button></form></section>}
      </div>
    </main>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App/>);
