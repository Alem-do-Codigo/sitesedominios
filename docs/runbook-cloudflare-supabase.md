# Runbook Cloudflare Pages + Supabase

## 1. Preparar o Supabase

1. Rever `supabase/schemas/*.sql` e as migrations versionadas.
2. Localmente, executar `supabase start`, `supabase migration up --local`, `supabase db lint --local` e `supabase test db`. Nunca usar `supabase db reset --local` neste fluxo.
3. No GitHub, criar o Environment `production`, restringi-lo à branch `main`, exigir aprovação de um reviewer e adicionar os secrets `SUPABASE_ACCESS_TOKEN` e `SUPABASE_DB_PASSWORD`.
4. Aplicar migrations remotas apenas pelo workflow **Deploy Supabase migrations**. O workflow valida primeiro as migrations numa base local. Um push para `main` que altere `supabase/migrations/**` aplica as pendentes; a execução manual começa com `dry_run=true` e só aplica quando essa opção for explicitamente desactivada.
5. Em Auth, permitir novos registos por email, manter **Confirm email** ativo e configurar o Site URL para o domínio de produção do painel. Autorizar exatamente os redirects `https://<dominio-do-painel>/login` e `https://<dominio-do-painel>/update-password`. A página pública é `/register`; a confirmação regressa a `/login` e cria o primeiro projeto `O meu site`. Estas definições do projeto alojado não são aplicadas pela alteração de `supabase/config.toml`.
6. Criar a conta interna inicial e definir `app_metadata.role=admin` através das ferramentas administrativas do Supabase. Nunca guardar o papel em `user_metadata`.
7. Em hosted, `@supabase/server@1.4.1` recebe automaticamente `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEYS` e `SUPABASE_SECRET_KEYS`.
8. Para execução local, definir `SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY`. Como `publish-scheduled` usa `auth: 'secret:cron'`, definir também `SUPABASE_SECRET_KEYS={"cron":"sb_secret_..."}`.
9. Criar um token Cloudflare restrito à conta usada pelo Blokix, com apenas `Cloudflare Pages: Edit`, `Zone: Edit` e `DNS: Edit`. Adicionar `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` e `FORM_RATE_LIMIT_SALT` aos secrets das Edge Functions, por exemplo com `supabase secrets set --env-file D:\segredos\blokix-functions.env`.
10. No Vault, criar `project_url` com o URL do projecto Supabase e `edge_cron_key` com o valor da secret key Supabase nomeada `cron`.
11. Publicar as sete funções pelo workflow **Deploy Supabase functions**: `admin-invite`, `admin-users`, `configure-domain`, `publish-site`, `rollback-site`, `submit-form` e `publish-scheduled`. Um push para `main` que altere `supabase/functions/**` ou `supabase/config.toml` valida todas as funções e publica-as em conjunto; para a primeira publicação ou recuperação operacional, executar o mesmo workflow manualmente a partir de `main`.

Não guardar valores reais no repositório nem usar chaves `anon`/`service_role` como configuração v1.

## 2. Criar o painel no Cloudflare Pages

No painel Cloudflare, criar um projecto Pages ligado ao Git com:

- repositório: `Alem-do-Codigo/sitesedominios`;
- branch de produção: `main`;
- comando de build: `npm run build`;
- directório de saída: `dist`;
- variáveis de produção: `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.

Não copiar variáveis de produção para previews. O painel consome um projecto Pages.

## 3. Publicar sites

Cada site recebe um projecto Pages **Direct Upload**, criado pelas Edge Functions. Não ligar esses projectos ao Git. O fluxo usa `upload-token`, `check-missing`, `upload`, `upsert-hashes` e, por fim, cria o deployment com o manifesto. Rever o modelo de um projecto por site aos 70 sites.

## 4. Activar um domínio

1. Um administrador chama `configure-domain` para o projecto e domínio correctos.
2. Confirmar o estado `pending_dns` e copiar os nameservers devolvidos.
3. O titular altera manualmente os nameservers no registrador.
4. Aguardar propagação e repetir a configuração/verificação até o estado ser `active`.
5. Se ficar `error`, corrigir permissões/token ou conflito do domínio e repetir; não alterar DNS automaticamente.

## 5. Rollback

1. No histórico, escolher um deployment com estado `success` do mesmo projecto.
2. Executar o rollback e confirmar que surge uma nova tentativa com trigger `rollback` e estado `success`.
3. Validar o URL Pages e o domínio público.
4. Se falhar, o deployment actualmente publicado permanece activo; corrigir a causa e repetir ou publicar novamente o conteúdo actual.

## 6. Diagnóstico rápido

- `hosting_not_configured`: confirmar os dois secrets Cloudflare.
- `Failed to send a request to the Edge Function`: confirmar no separador Network se a função devolve `sb-error-code: NOT_FOUND`; nesse caso, validar o Environment `production`, o secret `SUPABASE_ACCESS_TOKEN` e executar **Deploy Supabase functions**.
- Cron não autorizado: confirmar a secret nomeada `cron`, `SUPABASE_SECRET_KEYS` e o Vault `edge_cron_key`.
- `pending_dns`: confirmar no registrador os nameservers indicados e aguardar propagação.
- Publicação rejeitada: confirmar os limites de 500 ficheiros, 5 MiB por ficheiro e 50 MiB total.
- Formulário rejeitado: confirmar domínio activo/origem, schema, tamanho máximo de 64 KiB e rate limit.
- Antes de activar formulários públicos, testar a função no Supabase alojado: alterar manualmente `cf-connecting-ip` não pode evitar o limite de 10 pedidos em dez minutos. Se conseguir, manter os formulários desactivados até a plataforma fornecer um endereço de origem confiável; a função ignora `x-forwarded-for` enviado pelo cliente.

## 7. Administrar utilizadores

- Os clientes podem criar a própria conta em `/register`, confirmando o email antes de entrar e receber o projeto inicial `O meu site`. O convite do painel continua disponível para criar uma conta com o primeiro projeto; administradores não definem nem transmitem passwords de clientes.
- Guardar papéis apenas em `app_metadata`. A promoção disponível é unidireccional: `client -> admin`.
- Editar perfis de terceiros apenas por `admin-users`; o acesso autenticado direto fica limitado ao próprio perfil.
- Usar a recuperação de password do painel, que redirecciona para `/update-password`.
- Não apagar clientes directamente na Auth. A remoção só pode ser adicionada quando limpar primeiro Cloudflare Pages e o prefixo do projecto no Storage de forma idempotente; a Zone Cloudflare não deve ser apagada sem prova de que pertence exclusivamente ao Blokix.
