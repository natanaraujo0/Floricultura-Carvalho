# Destaques e migração de Mais vendidos

## Modelo a aprovar

Use `is_featured` e `is_best_seller` como booleanos independentes, ambos com padrão falso. O primeiro define selo e prioridade na categoria; o segundo define presença em Mais vendidos. Mantenha a categoria original, o ID e os demais campos do produto. Cada controle altera apenas seu próprio booleano. No painel futuro, use os dois controles no registro existente e permita escrita somente a administradores autenticados com as permissões e políticas adequadas. A vitrine usa leitura pública restrita aos produtos disponíveis.

A vitrine só consulta o campo novo quando o build recebe `VITE_CATALOG_BEST_SELLER_FIELD=1`. Habilite após criar o campo com autorização, conferir que a Data API consegue lê-lo e validar o ambiente de teste. A consulta já usada por Mais vendidos passa a filtrar `is_best_seller=eq.true`. As demais categorias mantêm seus filtros. Os mesmos resultados, por ID, são compartilhados pela vitrine e pelas listagens, sem uma consulta extra para os selos. Sem a configuração, o build mantém a categoria legada até a migração.

## Preservação das referências

1. Confirme a equivalência comercial e técnica antes de consolidar qualquer par. Compare preço em centavos, disponibilidade, descrição, fotos, categoria, cores, quantidade de rosas e variações do banco. Os candidatos são **15 → 13** (Buquê vermelho com rosas amorosas, R$ 99,99) e **38 → 39** (Buquê vermelho desejo, R$ 129,99). Os IDs 13 e 39 são os candidatos a permanecer na categoria original. O catálogo aplica regras de cores pela categoria, então o mesmo nome, preço e foto não provam equivalência.
2. Confirme também a categoria original de cada outro item hoje cadastrado apenas em Mais vendidos. Para esse item, aproveite o próprio registro e preserve seu ID ao transferi-lo para a categoria correta e ativar o destaque.
3. Antes de retirar qualquer cópia da listagem, publique em uma futura prévia autorizada um mapa de IDs antigos para canônicos usado pelo catálogo, pela restauração da sacola e pelos favoritos. Preserve campos salvos, valide cada opção e o preço atual, e faça a migração idempotente. Só una itens equivalentes depois de conferir quantidade, personalizações e mensagem de cartão. Quando uma escolha antiga não tiver equivalente, mantenha seu registro acessível até definir o tratamento.
4. Depois da aprovação, mantenha o registro antigo e seu ID para recuperação. Exclua apenas o alias confirmado das listagens e do sitemap quando a compatibilidade da sacola já tiver sido validada. Os links limpos e os antigos com query devem apontar para o mesmo ID canônico. Valide com redirecionamento temporário antes de promover para 308. Gere novamente as páginas estáticas e o sitemap. Não redirecione entre produtos de fato distintos.
5. Teste com armazenamento antigo, favoritos, abertura direta e checkout. Para reverter antes do redirecionamento permanente, desative a configuração do campo no build e restaure a visibilidade e as categorias a partir do backup, sem excluir registros. Guarde o mapa e o snapshot usados na migração. A promoção para 308 depende de validação porque navegadores e buscadores podem manter o redirecionamento em cache.

A demonstração local utiliza uma cópia de leitura do catálogo com marcações simuladas. As duas cópias ficam fora das listagens apenas nessa demonstração e os links diretos continuam disponíveis. Ela não cria, altera ou exclui registros no Supabase.

Consulte também [os controles do futuro painel](./migracao-mais-vendidos/controles-do-painel.md).
