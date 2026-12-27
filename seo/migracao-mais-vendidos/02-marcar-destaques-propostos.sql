-- PROPOSTA PARA APROVAÇÃO. Executar somente após 01 e nova conferência do catálogo.
-- Coloca 13, 18 e 39 em Mais vendidos após confirmação de 19 → 18.
-- Não altera disponibilidade, categoria, preços, fotos, opções, RLS ou permissões.
-- A equivalência de 19 e 18 foi confirmada pelo proprietário.
begin;
set local lock_timeout = '5s';
set local floricultura.confirmar_19_18 = 'sim';

-- Trava somente os registros conferidos até o fim desta transação.
select id, is_best_seller as mais_vendido_anterior, is_featured as selo_anterior
from public.produtos
where id in (13, 15, 18, 19, 38, 39)
order by id
for update;

do $guard$
begin
  if current_setting('floricultura.confirmar_19_18', true) is distinct from 'sim' then
    raise exception 'Confirme a equivalência dos IDs 19 e 18 antes de executar.';
  end if;

  if (
    select count(*)
    from (
      values
        (13, 'Buquês especiais', 99.99),
        (15, 'Mais vendidos', 99.99),
        (18, 'Buquês especiais', 129.99),
        (19, 'Mais vendidos', 129.99),
        (38, 'Mais vendidos', 129.99),
        (39, 'Buquês especiais', 129.99)
    ) as esperado(id, categoria, preco)
    join public.produtos as p
      on p.id = esperado.id
      and btrim(p.categoria) = esperado.categoria
      and p.preco = esperado.preco
      and p.disponivel is true
  ) <> 6 then
    raise exception 'Catálogo divergente da revisão. Nenhum destaque foi alterado.';
  end if;

  if exists (
    select 1 from public.variacoes_produtos
    where produto_id in (18, 19)
  ) or (select descricao from public.produtos where id = 18)
        is distinct from (select descricao from public.produtos where id = 19) then
    raise exception 'As opções ou descrições de 18 e 19 mudaram. Revise a equivalência.';
  end if;
end;
$guard$;

update public.produtos
set is_best_seller = (id in (13, 18, 39))
where id in (13, 15, 18, 19, 38, 39)
  and is_best_seller is distinct from (id in (13, 18, 39));

select id, nome, categoria, preco, disponivel, is_best_seller, is_featured
from public.produtos
where id in (13, 15, 18, 19, 38, 39)
order by id;

commit;
