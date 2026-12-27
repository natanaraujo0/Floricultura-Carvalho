# Publicação local e integração futura das imagens

## Fluxo local

- O navegador converte uma foto para miniatura WebP de até 60 KiB e imagem principal de até 300 KiB, e calcula SHA-256.
- A demonstração grava os arquivos em `assets/catalog/<sha256>.webp`, sem sobrescrever arquivos existentes.
- O receptor local aceita somente `127.0.0.1` e valida RIFF/WebP, tamanho e hash. O segundo envio do mesmo arquivo é reconhecido como duplicado.
- Dados simulados ficam em `localStorage` e prévias em IndexedDB. Não são enviados ao Supabase.
- Os arquivos gravados localmente entram no diretório de estáticos do Vite. Não são publicados na Vercel.

## Endpoint HTTPS preparado

`admin/api/admin/static-media.ts` é uma função Node.js para o projeto Vercel com raiz `admin`. Ela verifica origem, sessão por `fc_admin_status`, formato, limites e hashes. Em seguida cria os dois blobs, um único Git tree/commit e atualiza a branch configurada sem `force`; valida arquivos repetidos sem sobrescrever conteúdo divergente; por fim chama `fc_aprovar_midia` e devolve o UUID ao editor.

O servidor usa o Git Data REST API para inserir ambos os arquivos atomicamente em `assets/catalog/`. O painel não recebe o token do GitHub. Só haverá um commit por par novo; uma repetição idêntica não cria outro commit. Uma colisão ou conteúdo divergente no caminho calculado é recusada.

Depois do commit, o endpoint baixa cada arquivo do domínio público, confere status 200, tipo `image/webp`, tamanho e SHA-256 dos bytes recebidos. Só então chama `fc_aprovar_midia`. Se o build da loja ainda não publicou os arquivos, a resposta fica pendente e a aprovação não ocorre; se os bytes diferirem, a tentativa é recusada. O editor conserva o par para nova tentativa manual. Não há polling. A nova tentativa não cria outro commit quando o par já existe.

A autenticação administrativa usa a sessão da pessoa que está no painel e chama `fc_admin_status`. Só depois dessa verificação o servidor usa a credencial `service_role` para a RPC de aprovação. O SQL revoga `EXECUTE` de `PUBLIC`, `anon` e `authenticated` e concede somente a `service_role`; essa credencial nunca entra no bundle do navegador.

## Configuração externa necessária para ativação

Nenhuma variável foi configurada nesta etapa. O painel agora tem dependências próprias em `admin/package.json`, lockfile pnpm e saída `admin/dist`. Configure um projeto Vercel separado com Root Directory `admin`, Build Command `pnpm run build`, Output Directory `dist` e habilite o acesso a arquivos fora da raiz para compilar módulos em `../src` e ler o manifesto e as imagens em `../assets`. Associe o subdomínio `admin.floriculturacarvalho.com.br`.

O build administrativo instala seu conjunto separado de React, Vite, TypeScript, ícones e `@supabase/auth-js`. Ele não inclui as dependências de Tailwind do site público. O endpoint TypeScript fica em `admin/api/admin/static-media.ts`, fora da saída estática `admin/dist` e é compilado como função Vercel.

Variáveis públicas do build do painel:

- `VITE_ADMIN_STATIC_MEDIA_ENDPOINT=https://admin.floriculturacarvalho.com.br/api/admin/static-media`
- `VITE_ADMIN_SUPABASE_URL`
- `VITE_ADMIN_SUPABASE_PUBLISHABLE_KEY`
- `VITE_ADMIN_CATALOG_RPC=1`

Variáveis somente de servidor:

- `FC_ADMIN_ORIGIN`
- `FC_PUBLIC_ASSET_ORIGIN=https://floriculturacarvalho.com.br`
- `FC_SUPABASE_URL`
- `FC_SUPABASE_PUBLISHABLE_KEY`
- `FC_SUPABASE_SERVICE_ROLE_KEY`
- `FC_GITHUB_OWNER`
- `FC_GITHUB_REPO`
- `FC_GITHUB_BRANCH`
- `FC_GITHUB_TOKEN`

O token GitHub deve ser fine-grained, limitado a um repositório e à permissão `Contents: write`. A chave `service_role` e o token GitHub são segredos de servidor: não devem usar prefixo `VITE_`, entrar no bundle do navegador ou ficar em arquivo versionado.

`FC_GITHUB_BRANCH` precisa apontar para a branch cujo build serve `https://floriculturacarvalho.com.br/assets/catalog/`. Se essa for `main`, cada par novo cria um commit nessa branch e a integração GitHub/Vercel inicia um build/deploy. Isso não acontece nesta etapa. Antes de configurar a branch de produção, é necessária autorização explícita para essa automação e uma revisão das cotas de build/deploy da Vercel.

O Root Directory `admin` precisa manter habilitada a opção Vercel de incluir arquivos fora da raiz no build, pois o painel importa código compartilhado e lê manifestos do diretório pai. Sem isso, o build isolado falha.

O SQL proposto, ainda não executado, fica em `admin/sql/fc-aprovar-midia-proposta.sql`. Ele confere as cinco colunas reais, valida hashes/tamanhos, propõe constraints e índices únicos para `id` e para o par de hashes, e registra ambos os tamanhos na RPC. A RPC não pode ser chamada pelo navegador; somente o papel `service_role` pode executá-la. A autenticação do administrador é conferida pelo endpoint antes de usar essa credencial no servidor.

## Limites e comportamento de falha

- Até a função estar ativada no Supabase e o endpoint hospedado configurado, somente o fluxo local de demonstração funciona. Ele não aprova mídia nem associa foto a produto real.
- Nenhuma foto vai para o Supabase Storage. O catálogo público continuará recebendo os WebP estáticos da Vercel.
- Se o commit estático funcionar e a chamada de aprovação ao Supabase falhar, os arquivos ficam como órfãos não associados; repetir o envio é idempotente e tenta novamente o registro. Se o domínio ainda responder 404, a RPC de aprovação nem é chamada.
- O endpoint confirma o commit na branch, não a conclusão do build da Vercel. A branch precisa estar ligada ao domínio público e o processo de deploy precisa terminar antes que os arquivos novos estejam disponíveis no domínio.
- O RPC atual não grava `variacoes_produtos`. As 20 variações existentes não são alteradas; gravar novas variações ainda depende de uma API/SQL separada aprovada.
