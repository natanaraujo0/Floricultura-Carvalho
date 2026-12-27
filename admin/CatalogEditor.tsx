import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ROSE_TIERS } from '../src/data/flowerRules';
import { catalogAdminRpc } from './auth';
import { clean, money, hashPhoto, getPhoto, putPhoto } from './model';
import { publishStaticPair, type PublishedPair } from './mediaPublication';
import { ArchivedProducts, type ArchivedProduct } from './ArchivedProducts';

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
  const [editor, setEditor] = useState<Editor>();
  const [filter, setFilter] = useState('');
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

  async function readOverview() {
    setOverview(await catalogAdminRpc<Overview>('fc_editor_catalogo',{alvo:null,rascunho:null}));
  }
  useEffect(() => { void readOverview().catch(e => setError(e.message)); }, []);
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

  function open(id: string, draft: boolean) {
    void run(async () => {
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
    if (!window.confirm('Excluir "' + editor.dados.nome + '" da vitrine e da lista? O registro e as imagens serão preservados.')) return;
    const { id, base } = editor;
    void run(async () => {
      const done = await catalogAdminRpc<boolean>('fc_arquivar_produto', { alvo: id, base });
      if (done !== true) throw new Error('A exclusão não foi confirmada.');
      choose(undefined);
      setMessage('Produto removido da vitrine e da lista.');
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
  const matchingProducts = overview?.produtos.filter(p => clean(p.nome).includes(clean(filter))) ?? [];
  const pageCount = Math.max(1, Math.ceil(matchingProducts.length / 12));
  const currentPage = Math.min(filterPage, pageCount);
  const pageProducts = matchingProducts.slice((currentPage - 1) * 12, currentPage * 12);
  return <section className="panel form-panel">
    <div className="section-head"><h2>Catálogo administrativo</h2>
      {!editor && <button className="button primary" disabled={busy || !overview} onClick={() => choose(blank())}>Novo produto</button>}
      {editor && <button className="button secondary" disabled={busy} onClick={() => void run(async () => { choose(undefined); await readOverview(); })}>Voltar ao catálogo</button>}
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {message && <p className="notice" role="status">{message}</p>}
    {!editor && overview && <>
      <label>Buscar produto<input value={filter} onChange={e => {setFilter(e.target.value);setFilterPage(1);}}/></label>
      <ul className="simple-list">
        {overview.rascunhos.map(d => <li key={d.id}><span>{d.nome} · Rascunho</span>
          <button className="button secondary" disabled={busy} onClick={() => open(d.id,true)}>Abrir</button></li>)}
        {pageProducts.map(p=><li key={p.id}>
          <span>{p.nome} · {p.disponivel ? 'Disponível' : 'Indisponível'}</span>
          {p.protegido ? <span>Histórico protegido</span> :
            <button className="button secondary" disabled={busy} onClick={() => open(p.id,false)}>Abrir</button>}
        </li>)}
      </ul>
      <footer className="paging"><span>{matchingProducts.length} produtos · Página {currentPage} de {pageCount}</span><div>
        <button type="button" className="button secondary" aria-label="Página anterior" disabled={currentPage === 1} onClick={() => setFilterPage(currentPage - 1)}>Anterior</button>
        <button type="button" className="button secondary" aria-label="Próxima página" disabled={currentPage === pageCount} onClick={() => setFilterPage(currentPage + 1)}>Próxima</button>
      </div></footer>
      <ArchivedProducts rows={overview.arquivados ?? []} busy={busy} onAction={manageArchive}/>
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
    </form>}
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
  </section>;
}
