# Controles de destaque do futuro painel

## Cadastro e edição

| Controle | Campo | Efeito |
| --- | --- | --- |
| Exibir selo DESTAQUE | `is_featured` | Exibe o selo dourado e coloca o produto antes dos demais em sua categoria no ordenamento padrão. |
| Exibir em Mais vendidos | `is_best_seller` | Inclui o mesmo ID na seleção Mais vendidos, preservando a categoria original. |

No cadastro, inicie os dois controles desmarcados. Na edição, inicialize cada controle com o valor gravado para aquele produto. Envie ambos como booleanos na gravação do mesmo registro, inclusive `false` ao desmarcar. A edição de um controle não muda o outro nem a categoria. Os campos têm padrão `false` também no banco.

O controle é um contrato para o futuro painel, que ainda não faz parte da vitrine. O frontend público mantém leitura somente para registros disponíveis. Restrinja as escritas do painel a administradores autorizados por uma política específica, sem expor credenciais privadas nem conceder escrita nos papéis públicos.

## Ordem e tráfego

No modo com os campos novos, os produtos com selo vêm primeiro no ordenamento padrão de cada categoria. Produtos com a mesma marcação mantêm a ordem por ID. A ordenação ocorre na consulta paginada existente, antes da aplicação do limite, para que um destaque de uma página posterior apareça na primeira. Na aba Mais vendidos, a seleção independente continua usando `is_best_seller = true`. Os filtros de preço escolhidos pelo cliente continuam funcionando como antes.

A configuração `VITE_CATALOG_BEST_SELLER_FIELD=1` passa a exigir as duas colunas. Ative-a somente após aprovar e verificar o esquema, testar a migração dos IDs antigos e gerar os redirecionamentos e o sitemap correspondentes.

## Dados simulados na prévia

A demonstração local começa com os IDs 13 e 36 com selo e os IDs 13, 19 e 39 em Mais vendidos. O ID 36, um chocolate, passa para a primeira posição de Chocolates mesmo sem entrar em Mais vendidos. O ID 39 aparece em Mais vendidos sem receber selo. O ID 13 reúne as duas marcações. Deixe `selos=` ou `mais-vendidos=` vazio na URL para desmarcar apenas o conjunto correspondente. A demonstração não envia pedidos nem consulta o Supabase.
