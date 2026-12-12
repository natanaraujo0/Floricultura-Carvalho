-- Conferência opcional, somente leitura. Não modifica permissões ou políticas.
select r.rolname as papel, c.relname as tabela,
       has_table_privilege(r.oid, c.oid, 'SELECT') as leitura,
       has_table_privilege(r.oid, c.oid, 'INSERT') as inserir,
       has_table_privilege(r.oid, c.oid, 'UPDATE') as editar,
       has_table_privilege(r.oid, c.oid, 'DELETE') as excluir,
       has_any_column_privilege(r.oid, c.oid, 'INSERT') as inserir_alguma_coluna,
       has_any_column_privilege(r.oid, c.oid, 'UPDATE') as editar_alguma_coluna,
       c.relrowsecurity as rls
from pg_roles r
cross join pg_class c
join pg_namespace n on n.oid = c.relnamespace
where r.rolname in ('anon', 'authenticated')
  and n.nspname = 'public'
  and c.relname in ('produtos', 'variacoes_produtos')
order by c.relname, r.rolname;

select tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('produtos', 'variacoes_produtos')
order by tablename, policyname;
