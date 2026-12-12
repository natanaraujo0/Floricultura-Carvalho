# Comparação e SQL para aprovação

As duas leituras públicas da API retornaram os quatro produtos disponíveis e nenhuma variação pública vinculada aos quatro IDs. A contagem é da API pública e deve ser conferida também no painel autenticado antes de consolidar. Na tabela pública de produtos, a quantidade de rosas não é um campo de cadastro desses itens. No site, os quatro têm preço fixo e seletor de unidades; nenhum oferece seletor de quantidade de rosas.

| ID | Nome | Categoria | Preço | Cor na vitrine | Descrição cadastrada |
| --- | --- | --- | --- | --- | --- |
| 13 | buquê vermelho com rosas amorosas | Buquês especiais | R$ 99,99 | Branca, Rosa, Vermelha ou Cores variadas | buquê vermelho com elegância que a sua amada merece |
| 15 | buquê vermelho com rosas amorosas | Mais vendidos | R$ 99,99 | Sem escolha de cor | buquê vermelho com a elegância que sua amada merece |
| 38 | Buquê vermelho desejo | Mais vendidos | R$ 129,99 | Sem escolha de cor | Rosas que traduzem a paixão e encantam o coração. |
| 39 | Buquê vermelho desejo | Buquês especiais | R$ 129,99 | Branca, Rosa, Vermelha ou Cores variadas | Rosas que traduzem a paixão e encantam o coração. |

Todos mantêm o cartão opcional de até 140 caracteres. O ID 13 tem um espaço final no nome. As categorias cadastradas em 38 e 39 também têm um espaço final. Cada par usa caminhos diferentes para a foto original. Dentro de cada par, o manifesto aponta para a mesma miniatura e o mesmo WebP principal. Nenhum arquivo do Storage precisa ser apagado ou substituído.

## SQL separado para aprovação

1. [01-criar-is-best-seller.sql](01-criar-is-best-seller.sql) adiciona as colunas booleanas `is_featured` e `is_best_seller`, ambas com padrão falso. Não altera as políticas ou permissões.
2. [02-marcar-destaques-propostos.sql](02-marcar-destaques-propostos.sql) é a proposta condicionada à confirmação de que 19 e 18 são o mesmo produto. Confere categoria, preço e disponibilidade dos seis registros, além de descrição e ausência de variações de 18 e 19, antes de marcar **13, 18 e 39**. Entre os IDs do plano, retira 15, 19 e 38 apenas de Mais vendidos. O selo continua independente. O SQL não altera categorias nem disponibilidade e não exclui registros.
3. Mantenha `VITE_CATALOG_BEST_SELLER_FIELD` desligado durante esta preparação. Após autorização, valide o esquema em ambiente de teste e o acesso público ao novo campo, mantendo RLS e os papéis públicos somente leitura. O modo novo deve reutilizar a consulta atual de Mais vendidos e a projeção das listagens, sem nova consulta para o selo.

## Condição para consolidar

A loja aprovou pedir a cor antes da finalização. Com o modo novo ligado, 15 → 13, 19 → 18 e 38 → 39. A equivalência comercial do último par foi confirmada pelo proprietário. A vitrine mantém a linha, as unidades e o cartão; usa os preços atuais, que são iguais nos pares conferidos; e mantém a pendência de cor ao recarregar. O WhatsApp e a cópia do pedido são liberados quando as cores obrigatórias forem escolhidas e as validações normais de disponibilidade e recebimento passarem. Os favoritos são convertidos para o ID principal e deduplicados.

## Conferência no painel antes de qualquer SQL

1. Entre no projeto da loja no Supabase e abra **Table Editor → public → variacoes_produtos**.
2. Em **Filter**, selecione a coluna **produto_id**, o operador **equals (igual a)** e digite **13**. Use `produto_id`, a referência ao produto; a coluna `id` identifica apenas a variação.
3. Anote **cor**, **quantidade_rosas** e **preco** de todas as linhas. Se não aparecer nenhuma, anote “sem variações”. Limpe o filtro e repita para **15**, **38** e **39**. Basta ler os dados no editor.
4. Compare 13 com 15 e 38 com 39. A leitura pública não retornou nenhuma linha para esses quatro IDs. Se o painel mostrar uma variação, especialmente com preço ou quantidade diferente, pare a ativação e revise o mapeamento de opções.

## Prévia com catálogo real e campos criados

A leitura pública retornou 38 produtos disponíveis com `is_featured` e `is_best_seller` booleanos. Na conferência após o SQL 02 executado pelo proprietário, 13, 18 e 39 estavam em Mais vendidos. Nenhum produto estava marcado com selo. O modo novo está ligado apenas no build servido pela prévia local. Para recompilá-lo no PowerShell na cópia do redesign, use `$env:VITE_CATALOG_BEST_SELLER_FIELD='1'` antes de `npm run build`.

O snapshot local e o sitemap mantêm 35 produtos e a home, com 15 → 13, 19 → 18 e 38 → 39. A prévia continua com `noindex`. Os três IDs antigos continuam cadastrados e disponíveis no banco, fora das listagens da prévia. Para conferir permissões efetivas e políticas no painel, use o [SQL somente de leitura](03-conferir-permissoes-leitura.sql) se autorizado. Uma resposta HTTP a OPTIONS não comprova permissão de escrita.

## Conferência autenticada concluída pela loja

O proprietário confirmou que os 20 registros de `variacoes_produtos` pertencem ao `produto_id = 1`. Os IDs 13, 15, 38 e 39 não têm linhas nessa tabela. A região primária confirmada do banco é South America (São Paulo), `sa-east-1`. As diferenças de cores dos pares vêm das regras da vitrine por categoria. A confirmação da região primária não comprova onde todos os fornecedores ou subprocessadores tratam dados. A auditoria autenticada confirmou SELECT para anon e authenticated, sem INSERT, UPDATE ou DELETE, inclusive por coluna. O RLS continua ativo, com leitura de produtos disponíveis e leitura pública de variações.

## Par adicional 19 → 18

O ID 18 pertence a Buquês especiais e o 19 a Mais vendidos. Ambos custam R$ 129,99, têm a mesma descrição e apontam para os mesmos WebP. As fotos originais têm URLs diferentes. O 18 exige cor e o 19 não. Verifique se o arranjo entregue e seus componentes são equivalentes antes de seguir.

Depois da confirmação, prepare em uma cópia isolada a exportação canônica com `node scripts/update-seo-catalog.mjs caminho-do-catalogo.json --featured-aliases --confirm-19-18`. Essa opção inclui 19 → 18, prepara os quatro redirecionamentos legados e retira 19 apenas do sitemap e das listagens do modo novo. A aplicação usa o ID 18 para recuperar favoritos e sacolas, solicita a cor faltante e preserva unidades, cartões e o preço de catálogo conferido. Não aplique a consolidação enquanto o produto comercial ainda estiver em dúvida.

## Ordem de ativação com autorização separada

1. Guarde o identificador da publicação ativa e a referência de retorno da loja. Faça backup dos registros do catálogo, dos estados da coluna quando existentes e das regras de redirecionamento. Mantenha o domínio oficial apontado para a publicação atual e o modo novo desativado.
2. Valide em ambiente de teste somente o arquivo 01. Após autorização para executar no banco de produção, confirme que as duas colunas estão presentes, são booleanas, têm padrão falso e não aceitam `NULL`. Confira a leitura pública, o RLS e as permissões existentes. A loja publicada pode seguir operando com as consultas que já usa.
3. Após aprovação separada para a marcação, execute o arquivo 02. Ele prepara 13, 18 e 39 em Mais vendidos após a confirmação explícita de 19 → 18. O selo é controlado de forma independente. Registre os valores anteriores antes de qualquer outra marcação.
4. Com a exportação atual, prepare em uma cópia isolada as páginas e os redirecionamentos de 15 → 13 e 38 → 39 com `node scripts/update-seo-catalog.mjs caminho-do-catalogo.json --featured-aliases`. O comando só escreve arquivos locais. O sitemap resultante usa os IDs principais.
5. Em uma prévia protegida e autorizada, valide `VITE_CATALOG_BEST_SELLER_FIELD=1`, as duas marcações, as sacolas com cor pendente, os favoritos, o WhatsApp e os links antigos. Confirme a canônica e o sitemap. Mantenha a prévia sem indexação. O gerador prepara 308; trate a promoção desse redirecionamento ao domínio oficial como um passo separado, porque ele pode ficar em cache.
6. Somente com nova autorização, publique mantendo o mesmo domínio e monitore erros, pedidos e Search Console. Mantenha os IDs antigos e as fotos no banco e no Storage. Nenhum SQL fornecido desativa ou exclui produtos.

## Reversão

- Antes da troca da publicação, deixe a loja atual ativa e o modo novo desligado. Se a marcação já tiver sido aplicada, reverta apenas os valores alterados a partir do backup. As duas colunas podem permanecer sem uso; a reversão não depende de removê-las.
- Depois da troca, use de preferência um build de retorno do redesign que preserve a leitura do formato de sacola gravado pela migração. Desligue o modo novo, restaure snapshot, sitemap e redirecionamentos juntos e teste o retorno. O script aceita `--without-featured-aliases` usando a exportação de referência. Guarde também a publicação original para contingência. Ela pode não ler os carrinhos gravados no formato novo.
- Se um 308 já tiver sido divulgado, clientes e buscadores podem continuar a segui-lo após a reversão. Preserve o acesso aos IDs principais e mantenha os registros antigos enquanto monitorar o retorno. Não conte com a reversão do 308 para recuperar imediatamente os acessos antigos.

Consulte também [os controles do futuro painel](./controles-do-painel.md).
