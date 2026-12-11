# SEO da Floricultura Carvalho

## Catálogo estático

O arquivo `seo/catalog.json` contém os dados públicos usados no HTML e no sitemap. Ele não inclui preços nem dados de pedidos. O React continua consultando o catálogo real para exibir preços, variantes e disponibilidade. A inclusão ou remoção de produtos e alterações de nome, descrição ou foto exigem atualizar a exportação e gerar um novo build para refletir no Google.

1. Depois de cadastrar, editar ou desativar produtos, abra o SQL Editor do Supabase e execute a consulta somente de leitura abaixo. Copie o valor da coluna `catalogo_publico` e salve-o como `catalogo-publico.json` fora do repositório. O arquivo deve começar com `[` e terminar com `]`.

```sql
select coalesce(jsonb_agg(to_jsonb(produto) order by produto.id), '[]'::jsonb) as catalogo_publico
from (
  select id, nome, categoria, descricao, imagem_url, disponivel
  from public.produtos
  where disponivel is true
) as produto;
```

2. Na cópia do redesign, execute os comandos abaixo. O primeiro atualiza o catálogo estático e os redirecionamentos da Vercel a partir do arquivo local. O build gera o sitemap e as páginas. Nenhum dos comandos consulta o Supabase.

```powershell
node scripts/update-seo-catalog.mjs "C:\caminho\catalogo-publico.json"
npm run build
```

3. Na prévia local, abra `/sitemap.xml` e confira a contagem (uma URL para a home e uma por produto disponível). Confira o link antigo e a página canônica de um item recém-incluído. A atualização só chega ao domínio oficial em uma publicação autorizada. Evite republicar o catálogo a partir de exportações antigas.

## Publicação e Search Console

1. No projeto Vercel, confirme que as variáveis de sistema são expostas ao build. O build só remove `noindex` quando recebe `VERCEL=1` e `VERCEL_ENV=production`. A prévia fica com `noindex, nofollow` e o robots.txt deixa o robô ler essa instrução. Se expuser uma prévia na internet, use a proteção de acesso do provedor quando disponível.
2. Na versão oficial, confira a página principal e pelo menos um produto. As URLs canônicas devem usar `https://floriculturacarvalho.com.br`, o robots.txt deve declarar o sitemap e as páginas oficiais não devem trazer `noindex`, inclusive em cabeçalhos.
3. Confirme a propriedade de domínio `floriculturacarvalho.com.br` no Search Console. Se for necessário validar por DNS, obtenha o TXT pelo painel e aplique-o somente com autorização. Se já houver uma propriedade verificada, use-a.
4. Após uma publicação autorizada, envie `https://floriculturacarvalho.com.br/sitemap.xml` e use a Inspeção de URL na home e em uma página de produto. Confira o HTML renderizado, a canônica selecionada, o rastreamento e os relatórios de páginas. Valide o tipo `Florist` no teste de resultados avançados.
5. Confira se nome, endereço e telefone coincidem com o Perfil da Empresa no Google. Complete horários ou outros campos apenas com informações confirmadas.

Links antigos de produtos da exportação pública redirecionam para `/produto/ID`. Produtos cadastrados depois da exportação continuam abrindo no formato legado `/?produto=ID` até a próxima atualização. Nenhuma etapa de DNS, publicação ou verificação externa é executada pelo build.
