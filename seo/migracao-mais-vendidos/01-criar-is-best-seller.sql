-- PROPOSTA PARA APROVAÇÃO. Executar separadamente da marcação dos produtos.
-- Se alguma das colunas já existir, o comando falha e a transação não é aplicada.
begin;
set local lock_timeout = '5s';

alter table public.produtos
  add column is_featured boolean not null default false,
  add column is_best_seller boolean not null default false;

commit;
