-- Apply after SQL 09. Requires explicit production authorization.
begin;
set local lock_timeout = '3s';

alter table fc_privado.produtos_arquivados add column disponivel_antes boolean;

create or replace function public.fc_arquivar_produto(alvo bigint, base text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  disponivel_atual boolean;
begin
  if not fc_privado.eh_administrador() or alvo in (13,15,18,19,38,39) then
    raise exception 'Acesso negado ou produto histórico protegido.' using errcode = '42501';
  end if;
  select p.disponivel into disponivel_atual from public.produtos p where p.id = alvo for update;
  if not found then
    raise exception 'Produto não encontrado.' using errcode = 'P0002';
  end if;
  if exists (select 1 from fc_privado.produtos_arquivados a where a.produto_id = alvo) then
    return to_jsonb(true);
  end if;
  if base is null or fc_privado.revisao_produto(alvo) is distinct from base then
    raise exception 'A revisão mudou. Reabra o produto.' using errcode = '40001';
  end if;
  if exists (select 1 from fc_privado.rascunhos_catalogo d where d.produto_id = alvo and not d.publicado) then
    raise exception 'Conclua ou descarte o rascunho antes de arquivar.' using errcode = '23514';
  end if;
  update public.produtos p set disponivel = false where p.id = alvo and p.disponivel is distinct from false;
  insert into fc_privado.produtos_arquivados (produto_id, arquivado_por, disponivel_antes)
    values (alvo, auth.uid(), disponivel_atual);
  return to_jsonb(true);
end;
$$;

create or replace function public.fc_editor_catalogo(alvo bigint, rascunho uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  resposta jsonb;
begin
  if not fc_privado.eh_administrador() then
    raise exception 'Acesso administrativo exigido.' using errcode = '42501';
  end if;
  if alvo is not null and exists (select 1 from fc_privado.produtos_arquivados a where a.produto_id = alvo) then
    return null;
  end if;
  resposta := fc_privado.fc_editor_catalogo(alvo, rascunho);
  if alvo is null and rascunho is null then
    resposta := jsonb_set(resposta, '{produtos}', (
      select coalesce(jsonb_agg(p.item order by p.ord), '[]'::jsonb)
      from jsonb_array_elements(resposta->'produtos') with ordinality p(item, ord)
      where not exists (
        select 1 from fc_privado.produtos_arquivados a where a.produto_id = (p.item->>'id')::bigint
      )
    ));
    resposta := resposta || jsonb_build_object('arquivados', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id::text, 'nome', p.nome, 'revisao', a.arquivado_em,
        'restaura_disponivel', coalesce(a.disponivel_antes, false),
        'protegido', p.id in (1,13,15,18,19,38,39)
      ) order by a.arquivado_em desc, p.id), '[]'::jsonb)
      from fc_privado.produtos_arquivados a join public.produtos p on p.id = a.produto_id
    ));
  end if;
  return resposta;
end;
$$;

create function public.fc_gerenciar_arquivo(alvo bigint, revisao timestamptz, acao text, confirmacao text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  arquivo fc_privado.produtos_arquivados%rowtype;
begin
  if not fc_privado.eh_administrador() or alvo in (13,15,18,19,38,39)
    or (acao = 'excluir' and alvo = 1) then
    raise exception 'Acesso negado ou produto histórico protegido.' using errcode = '42501';
  end if;
  if acao is null or acao not in ('restaurar','excluir') or alvo is null or revisao is null
    or (acao = 'excluir' and confirmacao is distinct from 'EXCLUIR') then
    raise exception 'Ação ou confirmação inválida.' using errcode = '22023';
  end if;

  perform 1 from public.produtos p where p.id = alvo for update;
  select * into arquivo from fc_privado.produtos_arquivados a where a.produto_id = alvo for update;
  if not found or arquivo.arquivado_em is distinct from revisao then
    raise exception 'O arquivo mudou. Reabra a listagem.' using errcode = '40001';
  end if;

  delete from fc_privado.produtos_arquivados a where a.produto_id = alvo;
  if acao = 'restaurar' then
    update public.produtos p set disponivel = coalesce(arquivo.disponivel_antes, false) where p.id = alvo;
  else
    if exists (select 1 from fc_privado.rascunhos_catalogo d where d.produto_id = alvo and not d.publicado) then
      raise exception 'Existe um rascunho ativo. Restaure o produto e conclua ou descarte o rascunho.' using errcode = '23514';
    end if;
    delete from fc_privado.rascunhos_catalogo d where d.produto_id = alvo;
    delete from public.variacoes_produtos v where v.produto_id = alvo;
    delete from public.produtos p where p.id = alvo;
  end if;
  return true;
end;
$$;
revoke all on function public.fc_gerenciar_arquivo(bigint,timestamptz,text,text) from public, anon, authenticated, service_role;
grant execute on function public.fc_gerenciar_arquivo(bigint,timestamptz,text,text) to authenticated;
commit;
