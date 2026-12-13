import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ROSE_TIERS } from '../src/data/flowerRules';
import { catalogAdminRpc, readCatalog, uploadProductPhoto, type CatalogRow } from './auth';
import { ProductList, protectedLinks } from './ProductList';
import { ArchivedProducts, type ArchivedProduct } from './ArchivedProducts';
import { PhotoPicker } from './PhotoPicker';
import { staticProductPhoto } from '../src/data/staticProductPhoto';
import { clean, money } from './model';

const mediaUpload = import.meta.env.VITE_ADMIN_MEDIA_UPLOAD === '1';
type Variation = {quantidade: number; cor: string; preco: number};
interface Details {
  nome: string | null; descricao: string | null; preco: number | null; promocao: number | null;
  categoria_id: string | null; midia_id: string | null; disponivel: boolean;
  destaque: boolean; mais_vendido: boolean; variacoes: Variation[];
}
type Saved = {id: string; versao: number; dados: Details; base?: string; produto_id?: string};
type ProductRevision = {base: string; dados: Details; rascunho: Saved | null};
type Overview = {
  produtos: {id: string; nome: string; protegido: boolean; disponivel: boolean}[];
  categorias: {id: string; nome: string; nome_exibicao?: string | null}[];
  midias: {id: string; principal: string}[];
  rascunhos: {id: string; nome: string}[];
  arquivados?: ArchivedProduct[];
};
type Result = {rascunho: string; versao: number; produto_id: string | null};
type Editor = {rascunho: string; versao: number; id: string | null; base: string | null; dados: Details};
const empty: Details = {nome:'', descricao:'', preco:null, promocao:null, categoria_id:null,
  midia_id:null, disponivel:true, destaque:false, mais_vendido:false, variacoes:[]};
const blank = (): Editor => ({rascunho:crypto.randomUUID(),versao:0,id:null,base:null,dados:empty});

export default function CatalogEditor() {
  const [overview, setOverview] = useState<Overview>();
  const [catalog, setCatalog] = useState<Record<string, CatalogRow>>();
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [editor, setEditor] = useState<Editor>();
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState<{thumbnail: Blob; detail: Blob; preview: string}>();
  const [media, setMedia] = useState('');
  const [variations, setVariations] = useState<Variation[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const operation = useRef<{encoded:string; id:string} | undefined>(undefined);
  const inFlight = useRef(false);

  async function readOverview() {
    setOverview(await catalogAdminRpc<Overview>('fc_editor_catalogo',{alvo:null,rascunho:null}));
  }
  useEffect(() => { void readOverview().catch(e => setError(e.message)); }, []);
  useEffect(() => {
    if (!overview) return;
    const controller = new AbortController();
    void readCatalog(controller.signal).then(rows => {
      if (!controller.signal.aborted) {
        setCatalog(Object.fromEntries(rows.map(row => [row.id, row])));
        setCatalogFailed(false);
      }
    }).catch(() => { if (!controller.signal.aborted) setCatalogFailed(true); });
    return () => controller.abort();
  }, [overview]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.preview); }, [photo]);

  function choose(data: Editor | undefined) {
    setEditor(data);
    setVariations(data?.dados.variacoes ?? []);
    setCategoryName('');
    setDirty(false);
    setPhoto(undefined);
    setMedia(data?.dados.midia_id ?? '');
  }
  async function run(action: () => Promise<unknown>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true); setError(''); setMessage('');
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Operação não concluída.'); }
    finally { inFlight.current = false; setBusy(false); }
  }

  function open(id: string, draft: boolean) {
    void run(async () => {
      if (draft) {
        const saved = await catalogAdminRpc<Saved | null>('fc_editor_catalogo',{alvo:null,rascunho:id});
        if (!saved) throw new Error('Rascunho encerrado. Atualize a lista.');
        choose({rascunho:id,versao:saved.versao,id:saved.produto_id ?? null,base:saved.base ?? null,dados:saved.dados});
      } else {
        const product = await catalogAdminRpc<ProductRevision | null>('fc_editor_catalogo',{alvo:id,rascunho:null});
        if (!product) throw new Error('Produto não encontrado.');
        const draft = product.rascunho;
        choose({rascunho:draft?.id ?? crypto.randomUUID(),versao:draft?.versao ?? 0,id,
          base:draft ? draft.base ?? null : product.base,dados:draft?.dados ?? product.dados});
      }
    });
  }

  async function send(action: 'salvar' | 'publicar' | 'descartar', details?: Details, current = editor) {
    if (!current) return;
    const pedido = {acao:action,rascunho:current.rascunho,versao:current.versao,
      produto_id:current.id,base:current.base,...(details ? {dados:details} : {})};
    const encoded = JSON.stringify(pedido);
    if (operation.current?.encoded !== encoded) operation.current = {encoded,id:crypto.randomUUID()};
    const result = await catalogAdminRpc<Result>('fc_gravar_catalogo',{pedido:{...pedido,operacao:operation.current.id}});
    operation.current = undefined;
    if (details) {
      const saved = {...current,versao:result.versao,dados:details};
      setEditor(saved);
      setMedia(details.midia_id ?? '');
      setPhoto(undefined);
      setDirty(false);
      setMessage('Rascunho salvo. Confira os dados antes de publicar.');
      return saved;
    } else {
      choose(undefined);
      setMessage(action === 'publicar' ? 'Publicação concluída.' : 'Rascunho descartado.');
      await readOverview();
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const category = String(data.get('categoria') ?? '');
    const tiered = clean(overview?.categorias.find(c => c.id===category)?.nome ?? '')==='buques';
    void run(async () => {
      if (photo && data.has('disponivel') && !tiered && variations.length) {
        throw new Error('A vitrine não suporta essas variações. Retire as opções ou mantenha o produto indisponível.');
      }
      const midia = photo ? await uploadProductPhoto(photo.thumbnail, photo.detail) : media || null;
      const saved = await send('salvar',{
        nome:String(data.get('nome')).trim(), descricao:String(data.get('descricao')).trim(),
        categoria_id:category, preco:tiered ? ROSE_TIERS[0].price : data.get('preco') ? Number(data.get('preco')) : null,
        promocao:!tiered && data.get('promocao') ? Number(data.get('promocao')) : null,
        midia_id:midia, disponivel:data.has('disponivel'),
        destaque:data.has('destaque'), mais_vendido:data.has('mais_vendido'), variacoes:tiered ? [] : variations,
      });
      if (photo && saved) await send('publicar', undefined, saved);
    });
  }

  function archive(id: string, name: string, revision?: string) {
    if (protectedLinks.has(id) || overview?.produtos.find(product => product.id === id)?.protegido) return;
    void run(async () => {
      let base = revision;
      let currentName = name;
      if (!base) {
        const product = await catalogAdminRpc<ProductRevision | null>('fc_editor_catalogo', {alvo: id, rascunho: null});
        if (!product) throw new Error('Produto não encontrado.');
        if (product.rascunho) throw new Error('Conclua ou descarte o rascunho antes de excluir.');
        base = product.base;
        currentName = product.dados.nome ?? name;
      }
      if (!base) throw new Error('Não foi possível confirmar a revisão do produto.');
      if (!window.confirm('Arquivar "' + currentName + '"? Ele sairá da vitrine e da lista. O registro e as imagens serão preservados.')) return;
      const done = await catalogAdminRpc<boolean>('fc_arquivar_produto', { alvo: id, base });
      if (done !== true) throw new Error('A exclusão não foi confirmada.');
      choose(undefined);
      setMessage('Produto arquivado.');
      await readOverview();
    });
  }

  function manageArchive(row: ArchivedProduct, action: 'restaurar' | 'excluir', confirmation = '') {
    if (protectedLinks.has(row.id) || (action === 'excluir' && (row.protegido || confirmation !== 'EXCLUIR'))) return;
    void run(async () => {
      const ok = await catalogAdminRpc<boolean>('fc_gerenciar_arquivo', {
        alvo: row.id, revisao: row.revisao, acao: action, confirmacao: confirmation,
      });
      if (ok !== true) throw new Error('A alteração do arquivo não foi confirmada.');
      setMessage(action === 'restaurar' ? 'Produto restaurado.' : 'Cadastro excluído definitivamente. Os arquivos de imagem foram preservados.');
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
        setPhoto({thumbnail, detail, preview: URL.createObjectURL(thumbnail)});
        setDirty(true);
      } finally { review.dispose(); }
    });
  }

  const [selected, setSelected] = useState('');
  useEffect(() => { setSelected(editor?.dados.categoria_id ?? ''); }, [editor?.rascunho]);
  const tiered = clean(overview?.categorias.find(c => c.id===selected)?.nome ?? '')==='buques';
  const data = editor?.dados;
  const unsupportedPublication = Boolean(data?.disponivel && data.variacoes.length && !tiered);
  const rows = overview?.produtos.map(product => ({
    ...catalog?.[product.id],
    ...product,
    id: Number(product.id),
    categoria: catalog?.[product.id]?.categoria ?? '',
  })) ?? [];
  const mediaNames = new Map(rows.flatMap(row => {
    const url = staticProductPhoto(row.imagem_url ?? undefined);
    return url ? [[url.slice(-69, -5), row.nome] as const] : [];
  }));
  return <section className="panel form-panel">
    <div className="section-head"><h2>Catálogo administrativo</h2>
      {!editor && <button className="button primary" disabled={busy || !overview} onClick={() => choose(blank())}>Novo produto</button>}
      {editor && <button className="button secondary" disabled={busy} onClick={() => void run(async () => { choose(undefined); await readOverview(); })}>Voltar ao catálogo</button>}
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {message && <p className="notice" role="status">{message}</p>}
    {!editor && overview && <>
      {overview.rascunhos.length > 0 && <ul className="simple-list">
        {overview.rascunhos.map(d => <li key={d.id}><span>{d.nome} · Rascunho</span>
          <button className="button secondary" disabled={busy} onClick={() => open(d.id,true)}>Editar rascunho</button></li>)}
      </ul>}
      {catalogFailed && <p role="alert" className="error">Não foi possível atualizar os preços, as categorias e as miniaturas.</p>}
      {!catalog && !catalogFailed ? <p role="status">Carregando produtos…</p> :
        <ProductList rows={rows} busy={busy} edit={id => open(id, false)} archive={row => archive(String(row.id), row.nome)}/>}
      {overview.arquivados && <ArchivedProducts rows={overview.arquivados} busy={busy} onAction={manageArchive}/>}
    </>}
    {editor && data && <form key={editor.rascunho} onSubmit={save} onChange={() => setDirty(true)}>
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
        <section className="wide upload">
          <h2>Foto do produto</h2>
          {mediaUpload && <PhotoPicker disabled={busy} onPick={prepare}/>}
          {photo ? <div className="product-name form-actions">
            <span className="photo-cell"><img src={photo.preview} alt="Prévia da foto selecionada" width={64} height={64}/></span>
            <button type="button" className="button secondary" onClick={() => setPhoto(undefined)}>Remover seleção</button>
          </div> : <label>Usar uma foto existente<select value={media} onChange={e => {setMedia(e.target.value); setDirty(true);}}>
            <option value="">{editor.id ? 'Manter foto atual' : 'Nenhuma selecionada'}</option>
            {media && !overview?.midias.some(m => m.id === media) && <option value={media}>Foto enviada</option>}
            {overview?.midias.map((m, index) => <option key={m.id} value={m.id}>{mediaNames.get(m.principal) ?? 'Foto ' + (index + 1)}</option>)}
          </select></label>}
        </section>
        <div className="checks">
          <label><input name="disponivel" type="checkbox" defaultChecked={data.disponivel}/> Disponível</label>
          <label><input name="destaque" type="checkbox" defaultChecked={data.destaque}/> Destaque</label>
          <label><input name="mais_vendido" type="checkbox" defaultChecked={data.mais_vendido}/> Mais vendido</label>
        </div>
      </fieldset>
      <div className="form-actions">
      <button className="button primary" disabled={busy}>{photo ? 'Salvar produto' : 'Salvar rascunho'}</button>
      {editor.id && !protectedLinks.has(editor.id) && <button type="button" className="button secondary"
        disabled={busy || dirty || editor.versao > 0 || !editor.base} onClick={() => { if (editor.id) archive(editor.id, data.nome ?? '', editor.base ?? undefined); }}>Arquivar produto</button>}
      {editor.versao > 0 && <>
        {unsupportedPublication && !dirty && <p role="status">A vitrine não suporta essas variações. Retire as opções ou mantenha o produto indisponível.</p>}
        <button type="button" className="button secondary" disabled={busy || dirty || unsupportedPublication}
          onClick={()=>void run(()=>send('publicar'))}>{data.disponivel ? 'Publicar rascunho' : 'Salvar como indisponível'}</button>
        <button type="button" className="button secondary" disabled={busy}
          onClick={()=>void run(()=>send('descartar'))}>Descartar rascunho</button>
      </>}
      </div>
    </form>}
  </section>;
}
