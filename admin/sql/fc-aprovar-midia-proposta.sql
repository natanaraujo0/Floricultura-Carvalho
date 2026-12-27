-- PROPOSTA PARA REVISÃO. NÃO EXECUTAR NESTA ETAPA.
-- Esquema informado pelo proprietário:
-- fc_privado.midias_aprovadas(
--   id uuid NOT NULL DEFAULT gen_random_uuid(),
--   miniatura text NOT NULL,
--   principal text NOT NULL,
--   miniatura_bytes integer NOT NULL,
--   principal_bytes integer NOT NULL
-- ).
-- Só o endpoint autorizado pode chamar a RPC com a credencial service_role,
-- mantida exclusivamente no servidor. Ele valida o administrador e confirma
-- hashes e bytes publicados por HTTPS antes de chamar esta função.
-- Ela não altera produtos, variações, Storage, RLS ou permissões das tabelas da loja.

-- 1) Pré-verificações somente leitura. Revise todas as saídas antes do DDL.
SELECT table_schema, table_name, column_name, data_type, udt_name,
       is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'fc_privado'
  AND table_name = 'midias_aprovadas'
ORDER BY ordinal_position;

SELECT c.conname, c.contype, c.convalidated,
       pg_catalog.pg_get_constraintdef(c.oid) AS definicao
FROM pg_catalog.pg_constraint AS c
WHERE c.conrelid = 'fc_privado.midias_aprovadas'::regclass
ORDER BY c.contype, c.conname;

SELECT schemaname, indexname, indexdef
FROM pg_catalog.pg_indexes
WHERE schemaname = 'fc_privado'
  AND tablename = 'midias_aprovadas'
ORDER BY indexname;

SELECT id, count(*) AS registros
FROM fc_privado.midias_aprovadas
GROUP BY id
HAVING count(*) > 1;

SELECT principal, miniatura, count(*) AS registros
FROM fc_privado.midias_aprovadas
GROUP BY principal, miniatura
HAVING count(*) > 1;

SELECT id, principal, miniatura, miniatura_bytes, principal_bytes
FROM fc_privado.midias_aprovadas
WHERE principal IS NULL OR miniatura IS NULL
   OR principal !~ '^[0-9a-f]{64}$'
   OR miniatura !~ '^[0-9a-f]{64}$'
   OR miniatura_bytes NOT BETWEEN 1 AND 61440
   OR principal_bytes NOT BETWEEN 1 AND 307200;

SELECT p.oid::regprocedure AS funcao,
       p.prosecdef AS security_definer,
       pg_catalog.pg_get_functiondef(p.oid) AS definicao
FROM pg_catalog.pg_proc AS p
JOIN pg_catalog.pg_namespace AS n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'fc_aprovar_midia';

-- 2) DDL sugerido. Não execute antes de revisar as saídas acima e o backup.
BEGIN;

DO $preflight$
DECLARE
  v_table regclass := pg_catalog.to_regclass('fc_privado.midias_aprovadas');
  v_id_type oid;
  v_thumb_type oid;
  v_principal_type oid;
  v_thumb_bytes_type oid;
  v_principal_bytes_type oid;
  v_id_not_null boolean;
  v_thumb_not_null boolean;
  v_principal_not_null boolean;
  v_thumb_bytes_not_null boolean;
  v_principal_bytes_not_null boolean;
  v_id_default text;
BEGIN
  IF v_table IS NULL THEN
    RAISE EXCEPTION 'A tabela fc_privado.midias_aprovadas não existe.';
  END IF;

  SELECT (SELECT a.atttypid FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'id'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT a.atttypid FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'miniatura'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT a.atttypid FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'principal'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT a.atttypid FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'miniatura_bytes'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT a.atttypid FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'principal_bytes'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT a.attnotnull FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'id'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT a.attnotnull FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'miniatura'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT a.attnotnull FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'principal'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT a.attnotnull FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'miniatura_bytes'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT a.attnotnull FROM pg_catalog.pg_attribute AS a
          WHERE a.attrelid = v_table AND a.attname = 'principal_bytes'
            AND a.attnum > 0 AND NOT a.attisdropped),
         (SELECT pg_catalog.pg_get_expr(d.adbin, d.adrelid)
          FROM pg_catalog.pg_attrdef AS d
          JOIN pg_catalog.pg_attribute AS a
            ON a.attrelid = d.adrelid AND a.attnum = d.adnum
          WHERE d.adrelid = v_table AND a.attname = 'id'
            AND a.attnum > 0 AND NOT a.attisdropped)
    INTO v_id_type, v_thumb_type, v_principal_type, v_thumb_bytes_type,
         v_principal_bytes_type, v_id_not_null, v_thumb_not_null,
         v_principal_not_null, v_thumb_bytes_not_null,
         v_principal_bytes_not_null, v_id_default;

  IF v_id_type IS DISTINCT FROM 'uuid'::regtype
     OR v_thumb_type IS DISTINCT FROM 'text'::regtype
     OR v_principal_type IS DISTINCT FROM 'text'::regtype
     OR v_thumb_bytes_type IS DISTINCT FROM 'integer'::regtype
     OR v_principal_bytes_type IS DISTINCT FROM 'integer'::regtype
     OR v_id_not_null IS DISTINCT FROM true
     OR v_thumb_not_null IS DISTINCT FROM true
     OR v_principal_not_null IS DISTINCT FROM true
     OR v_thumb_bytes_not_null IS DISTINCT FROM true
     OR v_principal_bytes_not_null IS DISTINCT FROM true
     OR v_id_default IS NULL
     OR v_id_default NOT ILIKE '%gen_random_uuid%'
  THEN
    RAISE EXCEPTION 'Colunas, tipos, NOT NULL ou default de id diferem do esquema confirmado.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM fc_privado.midias_aprovadas
    WHERE principal IS NULL OR miniatura IS NULL
       OR principal !~ '^[0-9a-f]{64}$'
       OR miniatura !~ '^[0-9a-f]{64}$'
       OR miniatura_bytes NOT BETWEEN 1 AND 61440
       OR principal_bytes NOT BETWEEN 1 AND 307200
  ) THEN
    RAISE EXCEPTION 'Há hashes ou tamanhos inválidos; revise os registros antes do DDL.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM fc_privado.midias_aprovadas
    GROUP BY id HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Há ids repetidos; resolva a duplicidade antes do DDL.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM fc_privado.midias_aprovadas
    GROUP BY principal, miniatura HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Há pares de hashes repetidos; resolva a duplicidade antes do DDL.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_proc AS p
    JOIN pg_catalog.pg_namespace AS n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'fc_aprovar_midia'
  ) THEN
    RAISE EXCEPTION 'Já existe uma função public.fc_aprovar_midia; revise a definição antes de continuar.';
  END IF;
END;
$preflight$;

-- CHECKs protegem a integridade da tabela mesmo além da validação da RPC.
DO $checks$
DECLARE
  v_hash_def text;
  v_size_def text;
BEGIN
  SELECT pg_catalog.pg_get_constraintdef(c.oid) INTO v_hash_def
  FROM pg_catalog.pg_constraint AS c
  WHERE c.conrelid = 'fc_privado.midias_aprovadas'::regclass
    AND c.conname = 'fc_midias_aprovadas_hashes_sha256_chk';
  IF v_hash_def IS NULL THEN
    ALTER TABLE fc_privado.midias_aprovadas
      ADD CONSTRAINT fc_midias_aprovadas_hashes_sha256_chk
      CHECK (principal ~ '^[0-9a-f]{64}$' AND miniatura ~ '^[0-9a-f]{64}$');
  ELSIF v_hash_def NOT ILIKE '%principal%^[0-9a-f]{64}$%'
     OR v_hash_def NOT ILIKE '%miniatura%^[0-9a-f]{64}$%' THEN
    RAISE EXCEPTION 'A constraint fc_midias_aprovadas_hashes_sha256_chk existe com definição diferente.';
  END IF;

  SELECT pg_catalog.pg_get_constraintdef(c.oid) INTO v_size_def
  FROM pg_catalog.pg_constraint AS c
  WHERE c.conrelid = 'fc_privado.midias_aprovadas'::regclass
    AND c.conname = 'fc_midias_aprovadas_tamanhos_webp_chk';
  IF v_size_def IS NULL THEN
    ALTER TABLE fc_privado.midias_aprovadas
      ADD CONSTRAINT fc_midias_aprovadas_tamanhos_webp_chk
      CHECK (miniatura_bytes BETWEEN 1 AND 61440
         AND principal_bytes BETWEEN 1 AND 307200);
  ELSIF NOT (
    (v_size_def ILIKE '%miniatura_bytes%>= 1%'
      AND v_size_def ILIKE '%miniatura_bytes%<= 61440%'
      AND v_size_def ILIKE '%principal_bytes%>= 1%'
      AND v_size_def ILIKE '%principal_bytes%<= 307200%')
    OR (v_size_def ILIKE '%miniatura_bytes BETWEEN 1 AND 61440%'
      AND v_size_def ILIKE '%principal_bytes BETWEEN 1 AND 307200%')
  ) THEN
    RAISE EXCEPTION 'A constraint fc_midias_aprovadas_tamanhos_webp_chk existe com definição diferente.';
  END IF;
END;
$checks$;

-- Uma chave id única e um índice único do par tornam gravações e retries seguros.
DO $indexes$
DECLARE
  v_id_unique boolean;
  v_pair_unique boolean;
  v_id_att smallint;
  v_thumb_att smallint;
  v_principal_att smallint;
BEGIN
  SELECT a.attnum INTO v_id_att
  FROM pg_catalog.pg_attribute AS a
  WHERE a.attrelid = 'fc_privado.midias_aprovadas'::regclass
    AND a.attname = 'id' AND a.attnum > 0 AND NOT a.attisdropped;
  SELECT a.attnum INTO v_thumb_att
  FROM pg_catalog.pg_attribute AS a
  WHERE a.attrelid = 'fc_privado.midias_aprovadas'::regclass
    AND a.attname = 'miniatura' AND a.attnum > 0 AND NOT a.attisdropped;
  SELECT a.attnum INTO v_principal_att
  FROM pg_catalog.pg_attribute AS a
  WHERE a.attrelid = 'fc_privado.midias_aprovadas'::regclass
    AND a.attname = 'principal' AND a.attnum > 0 AND NOT a.attisdropped;

  SELECT EXISTS (
    SELECT 1 FROM pg_catalog.pg_index AS i
    WHERE i.indrelid = 'fc_privado.midias_aprovadas'::regclass
      AND i.indisunique AND i.indisvalid AND i.indpred IS NULL
      AND i.indnkeyatts = 1 AND i.indkey[0] = v_id_att
  ) INTO v_id_unique;
  IF NOT v_id_unique THEN
    EXECUTE 'CREATE UNIQUE INDEX fc_midias_aprovadas_id_uk ON fc_privado.midias_aprovadas (id)';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM pg_catalog.pg_index AS i
    WHERE i.indrelid = 'fc_privado.midias_aprovadas'::regclass
      AND i.indisunique AND i.indisvalid AND i.indpred IS NULL
      AND i.indnkeyatts = 2
      AND ((i.indkey[0] = v_principal_att AND i.indkey[1] = v_thumb_att)
        OR (i.indkey[0] = v_thumb_att AND i.indkey[1] = v_principal_att))
  ) INTO v_pair_unique;
  IF NOT v_pair_unique THEN
    EXECUTE 'CREATE UNIQUE INDEX fc_midias_aprovadas_par_hash_uk ON fc_privado.midias_aprovadas (principal, miniatura)';
  END IF;
END;
$indexes$;

CREATE FUNCTION public.fc_aprovar_midia(
  p_principal text,
  p_miniatura text,
  p_principal_bytes integer,
  p_miniatura_bytes integer
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_id uuid;
  v_saved_principal_bytes integer;
  v_saved_miniatura_bytes integer;
BEGIN
  -- EXECUTE é limitado a service_role. O endpoint autentica o administrador
  -- e valida os bytes publicados por HTTPS antes de chamar esta RPC.
  IF COALESCE(auth.role(), '') IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Somente o publicador autorizado pode aprovar mídia.' USING ERRCODE = '42501';
  END IF;

  IF p_principal IS NULL OR p_miniatura IS NULL
     OR p_principal !~ '^[0-9a-f]{64}$'
     OR p_miniatura !~ '^[0-9a-f]{64}$'
     OR p_principal_bytes IS NULL
     OR p_miniatura_bytes IS NULL
     OR p_principal_bytes NOT BETWEEN 1 AND 307200
     OR p_miniatura_bytes NOT BETWEEN 1 AND 61440 THEN
    RAISE EXCEPTION 'Hashes ou tamanhos WebP inválidos.' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_principal || ':' || p_miniatura, 0)
  );

  INSERT INTO fc_privado.midias_aprovadas
    (principal, miniatura, principal_bytes, miniatura_bytes)
  VALUES
    (p_principal, p_miniatura, p_principal_bytes, p_miniatura_bytes)
  ON CONFLICT (principal, miniatura) DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    SELECT m.id, m.principal_bytes, m.miniatura_bytes
      INTO v_id, v_saved_principal_bytes, v_saved_miniatura_bytes
    FROM fc_privado.midias_aprovadas AS m
    WHERE m.principal = p_principal AND m.miniatura = p_miniatura;

    IF v_id IS NULL
       OR v_saved_principal_bytes IS DISTINCT FROM p_principal_bytes
       OR v_saved_miniatura_bytes IS DISTINCT FROM p_miniatura_bytes THEN
      RAISE EXCEPTION 'O par já existe com metadados divergentes.' USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN v_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.fc_aprovar_midia(text, text, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fc_aprovar_midia(text, text, integer, integer)
  TO service_role;

COMMENT ON FUNCTION public.fc_aprovar_midia(text, text, integer, integer) IS
  'RPC privada ao servidor: EXECUTE somente para service_role. O endpoint autentica o administrador e valida os bytes no domínio público por HTTPS antes da chamada.';

-- Não concede escrita direta à tabela privada, não altera permissões ou RLS
-- públicas e não toca nos produtos, nas variações ou nos arquivos existentes.
COMMIT;
