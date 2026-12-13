-- Apply once in an authorized window. Existing grants and objects are unchanged.
begin;
set local lock_timeout = '3s';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fc-fotos-catalogo', 'fc-fotos-catalogo', true, 307200, array['image/webp']);

-- Public downloads use the public object endpoint. Browser roles cannot use the
-- object API to list or mutate this bucket, even if a broader policy is added.
create policy fc_fotos_somente_servidor on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'fc-fotos-catalogo')
  with check (bucket_id <> 'fc-fotos-catalogo');

create table fc_privado.fotos_upload (
  hash text primary key check (hash ~ '^[a-f0-9]{64}$'),
  bytes integer not null check (bytes between 1 and 307200)
);
alter table fc_privado.fotos_upload enable row level security;
revoke all on table fc_privado.fotos_upload from public, anon, authenticated, service_role;

create function public.fc_registrar_foto_upload(
  ator uuid, thumb text, main text, thumb_bytes integer, main_bytes integer, concluir boolean
) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  midia uuid;
  pendentes jsonb;
begin
  if not exists (select 1 from fc_privado.administradores a where a.usuario_id = ator and a.habilitado) then
    raise exception 'Acesso administrativo exigido.' using errcode = '42501';
  end if;
  if thumb !~ '^[a-f0-9]{64}$' or main !~ '^[a-f0-9]{64}$'
    or thumb_bytes not between 1 and 61440 or main_bytes not between 1 and 307200
    or thumb is null or main is null or thumb_bytes is null or main_bytes is null
    or concluir is null or (thumb = main and thumb_bytes <> main_bytes) then
    raise exception 'Par de imagens inválido.' using errcode = '22023';
  end if;

  -- Each unique hash occupies the budget only once, even with concurrent saves.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('fc-fotos-catalogo', 0));
  select id into midia from fc_privado.midias_aprovadas
    where miniatura = thumb and principal = main
      and miniatura_bytes = thumb_bytes and principal_bytes = main_bytes;
  if midia is not null then
    return pg_catalog.jsonb_build_object('id', midia);
  end if;

  if not concluir then
    insert into fc_privado.fotos_upload (hash, bytes)
      select distinct f.hash, f.bytes from (values (thumb, thumb_bytes), (main, main_bytes)) f(hash, bytes)
      on conflict (hash) do nothing;
    if (select coalesce(sum(bytes), 0) from fc_privado.fotos_upload) > 52428800 then
      raise exception 'Limite de 50 MiB para novas fotos.' using errcode = '54000';
    end if;
  end if;

  if exists (
    select 1 from (values (thumb, thumb_bytes), (main, main_bytes)) f(hash, bytes)
    where not exists (select 1 from fc_privado.fotos_upload r where r.hash = f.hash and r.bytes = f.bytes)
  ) then
    raise exception 'Reserva inválida.' using errcode = '23514';
  end if;

  select coalesce(pg_catalog.jsonb_agg(f.hash), '[]'::jsonb) into pendentes
  from (select distinct * from (values (thumb, thumb_bytes), (main, main_bytes)) as fotos(hash, bytes)) f
  where not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'fc-fotos-catalogo' and o.name = f.hash || '.webp'
      and o.metadata ->> 'size' = f.bytes::text and o.metadata ->> 'mimetype' = 'image/webp'
  );
  if not concluir then
    return pg_catalog.jsonb_build_object('enviar', pendentes);
  end if;
  if pendentes <> '[]'::jsonb then
    raise exception 'O armazenamento não confirmou as duas imagens.' using errcode = '23514';
  end if;

  insert into fc_privado.midias_aprovadas (miniatura, principal, miniatura_bytes, principal_bytes)
    values (thumb, main, thumb_bytes, main_bytes) returning id into midia;
  return pg_catalog.jsonb_build_object('id', midia);
end;
$$;
revoke all on function public.fc_registrar_foto_upload(uuid,text,text,integer,integer,boolean) from public, anon, authenticated, service_role;
grant execute on function public.fc_registrar_foto_upload(uuid,text,text,integer,integer,boolean) to service_role;
commit;
