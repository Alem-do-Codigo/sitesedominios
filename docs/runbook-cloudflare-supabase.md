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

1. O cliente abre **Configurações → Domínio próprio**, introduz o domínio principal (por exemplo `minhaempresa.pt`) e carrega em **Configurar domínio**. O administrador também pode usar a administração existente.
2. Confirmar o estado `DNS pendente` e copiar os nameservers devolvidos. A configuração inclui o domínio principal e `www`.
3. Antes da mudança, confirmar que os registos DNS existentes, incluindo MX/TXT do email, estão preservados na zona Cloudflare. O titular altera manualmente os nameservers no registrador.
4. Aguardar propagação e carregar em **Verificar ligação** até o estado ser `Ativo`. Publicar novamente o site para atualizar os endereços gerados com o domínio ativo.
5. Se ficar `error`, corrigir permissões/token ou conflito do domínio e repetir; não alterar DNS automaticamente.

O cliente só pode configurar projetos próprios. A substituição de um domínio existente e a associação de zonas Cloudflare que ainda não estão ligadas ao seu projeto exigem suporte. Antes de uma substituição administrativa, resolver os bindings apex/www antigos no Pages e preservar o DNS necessário; o endpoint não os remove automaticamente. Se uma falha ocorrer entre criar a zona e guardar o seu `zone_id`, o suporte deve validar a associação antes da recuperação. Um projeto ocupado por publicação/configuração devolve um erro para tentar novamente, sem iniciar outra operação.

### Validar a configuração pelo cliente

Os testes `supabase/functions/tests/configure-domain.test.mjs` cobrem propriedade do projeto, metadados falsificados, domínios inválidos, zonas reservadas, troca de domínio, duplicados, bloqueios e recuperação de falhas. Executar `npm test`, `npm run typecheck:edge` e `npm run build`; o lint dos ficheiros alterados deve passar e o lint global deve respeitar o baseline do CI.

Para testar o painel sem serviços reais, iniciar o Vite num terminal PowerShell dedicado, usando apenas valores fictícios:

```powershell
$env:VITE_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:VITE_SUPABASE_PUBLISHABLE_KEY = 'test-public-key'
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort
```

Noutro terminal, na raiz do projeto:

```powershell
New-Item -ItemType Directory -Force output/playwright | Out-Null
npx --yes --package @playwright/cli playwright-cli -s=domain-test open http://127.0.0.1:5174/login
npx --yes --package @playwright/cli playwright-cli -s=domain-test run-code --filename tests/configure-domain.browser.mjs
npx --yes --package @playwright/cli playwright-cli -s=domain-test close
```

O teste simula Auth, dados e configuração, verifica pendente/ativo/erro e o estado em Publicação, e guarda capturas a 390, 768 e 1440 px em `output/playwright`. Não incluir as capturas nem os logs temporários de `.playwright-cli` nos commits. No final, parar o Vite e fechar o terminal com as variáveis fictícias.

Validação em 2026-09-08: testes automáticos, build, TypeScript e cenário de navegador passaram; os ficheiros alterados passaram o lint. O lint global mantém dívida existente dentro do baseline do CI. A ativação com DNS real e a emissão do certificado continuam por validar num domínio de teste autorizado; os testes simulados não comprovam esses passos.

### Disponibilizar ou retirar esta funcionalidade

Publicar a Edge Function atualizada antes do painel que expõe a configuração ao cliente, pelos workflows existentes e após autorização. Esta funcionalidade não exige migrations. Para retirar o acesso, reverter a interface e repor a restrição administrativa na função; isso não remove domínios, zonas ou registos já criados. A remoção desses recursos é uma operação separada, com validação e autorização do titular.

## 5. Definições globais, documentos e cookies

Disponibilizar pela ordem: migration de `projects.site_settings`, Edge Functions de publicação, painel e republicação dos sites. Cada passo remoto segue os workflows existentes e exige autorização; guardar no painel não republica automaticamente. Os projetos existentes começam sem identificadores de rastreio, documentos, favicon ou WhatsApp configurados. Não é feita importação do sistema antigo.

Para confirmar o fluxo, guardar configurações, recarregar o painel e gerar/publicar um site de teste autorizado. Verificar favicon e documentos em páginas e artigos, fontes Primary/Secondary, paleta do editor e ligação WhatsApp. Confirmar que uma segunda sessão não consegue sobrescrever silenciosamente uma versão mais recente. O formulário de configuração indica a necessidade de recarregar quando há conflito.

Na pré-visualização da página, **Pré-visualizar publicação** abre o HTML gerado num iframe isolado, com media temporária e GA4/Meta desativados. Esta vista permite verificar os widgets globais sem publicar; a navegação React existente continua disponível ao fechar o diálogo.

No navegador, usar um perfil sem preferências guardadas: antes de escolher ou ao rejeitar, não pode haver carregamento de GA4/Meta. Autorizar só estatística deve carregar apenas GA4; só marketing deve carregar apenas Meta. Reabrir preferências, revogar e confirmar bloqueio de novos eventos e remoção de cookies próprios acessíveis. Verificar SDK lento, preferências expiradas, política alterada e armazenamento indisponível. Os campos de código personalizado não são geridos por este mecanismo.

O consentimento é guardado no navegador durante 180 dias, por projeto e origem; mudar entre domínio próprio, www e pages.dev pode exigir uma nova escolha. Esta entrega não inclui arquivo central de consentimentos, CMP, GTM ou importação/redação de documentos legais.

Executar `npm test`, `npm run build`, `npm run typecheck:edge` e lint. Se Deno não estiver no PATH, usar `npx --yes deno check --node-modules-dir=none` com os mesmos sete entrypoints do script `typecheck:edge`. Com Docker ativo, executar `npx supabase migration up --local`, `npx supabase db lint --local` e `npx supabase test db`; nunca fazer reset para esta alteração.

Com o Vite e os valores fictícios da secção 4, executar os cenários de navegador em sessões separadas:

```powershell
npx --yes --package @playwright/cli playwright-cli -s=settings-test open http://127.0.0.1:5174/login
npx --yes --package @playwright/cli playwright-cli -s=settings-test run-code --filename tests/project-settings.browser.mjs
npx --yes --package @playwright/cli playwright-cli -s=settings-test close
npx --yes --package @playwright/cli playwright-cli -s=consent-test open http://127.0.0.1:5174/login
npx --yes --package @playwright/cli playwright-cli -s=consent-test run-code --filename tests/cookie-consent.browser.mjs
npx --yes --package @playwright/cli playwright-cli -s=consent-test close
```

Estes testes usam API e SDKs simulados: comprovam a persistência/conflito no painel e os pedidos/inicializações permitidos pelo consentimento, sem enviar dados a Google/Meta. Um smoke test num site autorizado deve confirmar a receção dos eventos nos fornecedores. As capturas ficam em `output/playwright/`. Para o lint local, excluir worktrees e artefactos temporários se existirem (`--ignore-pattern '.worktrees/**' --ignore-pattern 'output/**' --ignore-pattern '.playwright-cli/**'`); o CI usa um checkout limpo.

Validação local em 2026-09-08: 12 testes frontend e 73 Edge, typecheck das sete funções, build e cenários de navegador. O lint mantém dívida anterior dentro do limite do CI. Após a indisponibilidade inicial do Docker, `migration up --local`, lint SQL e 56 testes pgTAP passaram, incluindo o bucket privado e o agendamento. Não foi feito reset.

Para verificar a paridade, executar `npx supabase db diff --local --use-migra --schema 'public,private,auth,storage' --output-format text`. O CLI usa os `schema_paths` do projeto e compara bases temporárias construídas a partir das migrations e do schema. O CI exige SQL de diferenças vazio. Manter a lista de schemas entre aspas também no PowerShell; não é necessário ativar funcionalidades experimentais.

Para retirar a funcionalidade, reverter painel e funções preservando `site_settings`. Um site já publicado conserva o seu HTML até ser republicado ou reposto um deployment anterior. Retirar identificadores e republicar desativa o rastreio configurado; não apagar configurações ou migrations como forma de rollback.

Issues propostas para acompanhamento (não criadas): **Recuperar definições globais por projeto** e **Consentimento GA4/Meta por categoria**. A primeira cobre persistência, painel e publicação; a segunda depende da primeira e cobre o runtime de consentimento e testes de rede.

## 6. Rollback

1. No histórico, escolher um deployment com estado `success` do mesmo projecto.
2. Executar o rollback e confirmar que surge uma nova tentativa com trigger `rollback` e estado `success`.
3. Validar o URL Pages e o domínio público.
4. Se falhar, o deployment actualmente publicado permanece activo; corrigir a causa e repetir ou publicar novamente o conteúdo actual.

## 7. Diagnóstico rápido

- `hosting_not_configured`: confirmar os dois secrets Cloudflare.
- `Failed to send a request to the Edge Function`: confirmar no separador Network se a função devolve `sb-error-code: NOT_FOUND`; nesse caso, validar o Environment `production`, o secret `SUPABASE_ACCESS_TOKEN` e executar **Deploy Supabase functions**.
- Cron não autorizado: confirmar a secret nomeada `cron`, `SUPABASE_SECRET_KEYS` e o Vault `edge_cron_key`.
- `pending_dns`: confirmar no registrador os nameservers indicados e aguardar propagação.
- Publicação rejeitada: confirmar os limites de 500 ficheiros, 25 MiB por ficheiro e 50 MiB total.
- Formulário rejeitado: confirmar domínio activo/origem, schema, tamanho máximo de 64 KiB e rate limit.
- Antes de activar formulários públicos, testar a função no Supabase alojado: alterar manualmente `cf-connecting-ip` não pode evitar o limite de 10 pedidos em dez minutos. Se conseguir, manter os formulários desactivados até a plataforma fornecer um endereço de origem confiável; a função ignora `x-forwarded-for` enviado pelo cliente.

## 8. Administrar utilizadores

- Os clientes podem criar a própria conta em `/register`, confirmando o email antes de entrar e receber o projeto inicial `O meu site`. O convite do painel continua disponível para criar uma conta com o primeiro projeto; administradores não definem nem transmitem passwords de clientes.
- Guardar papéis apenas em `app_metadata`. A promoção disponível é unidireccional: `client -> admin`.
- Editar perfis de terceiros apenas por `admin-users`; o acesso autenticado direto fica limitado ao próprio perfil.
- Usar a recuperação de password do painel, que redirecciona para `/update-password`.
- Não apagar clientes directamente na Auth. A remoção só pode ser adicionada quando limpar primeiro Cloudflare Pages e o prefixo do projecto no Storage de forma idempotente; a Zone Cloudflare não deve ser apagada sem prova de que pertence exclusivamente ao Blokix.

## 9. Disponibilizar vídeos

Disponibilizar as Edge Functions com o limite de 25 MiB, aplicar a migration `20260911112030_update_uploads_file_size_limit.sql` do bucket `uploads` e só depois disponibilizar o painel que permite ficheiros maiores. Usar os workflows existentes e autorização explícita para cada passo remoto. O bucket permanece privado; não alterar as permissões nem o limite global de Storage para executar esta entrega.

O limite de 50 MiB no publicador é o total de cada site gerado, incluindo HTML e todo o manifesto de media, mesmo ficheiros que não estejam referenciados numa página. O limite global de Storage é por ficheiro e não representa esse total. URLs externas de vídeo e embeds não entram no manifesto nem são copiados para a Cloudflare.

Na validação local, aplicar as migrations pendentes com `npx supabase migration up --local`, executar lint SQL e os testes pgTAP. Confirmar `uploads` privado e `file_size_limit = 26214400`. Não usar reset nem editar migrations anteriores. Executar também os testes de limites do publicador, incluindo 25 MiB, 25 MiB + 1 byte e 50 MiB total; medir o pipeline com uma publicação próxima do limite antes de disponibilizar o aumento.

Medição local em 2026-09-11, com Deno e transporte Cloudflare simulado: um ficheiro de 25 MiB atingiu cerca de 95,7 MiB de RSS; 50 MiB no total (1 MiB gerado e media de 25 + 24 MiB) atingiram 121,0 MiB. O teste percorre downloads, hashes e codificação HTTP, cria um `Request` e consome o corpo por blocos, sem serviços externos. Os hashes BLAKE3 e SHA-256 são incrementais e mantêm os resultados anteriores. O JSON do upload também usa streaming; a base64 usa `Uint8Array.toBase64()` quando disponível e um fallback por blocos. Estes valores medem o processo local, não o isolamento das Edge Functions alojadas: confirmar uma publicação representativa no ambiente alojado antes de disponibilizar uploads maiores no painel, respeitando os [limites da plataforma](https://supabase.com/docs/guides/functions/limits).

Para reproduzir a medição sem publicar, executar separadamente `deno run --node-modules-dir=none supabase/functions/tests/publication-memory.bench.js 25` e o mesmo comando com `50`. Os vetores de hash são verificados por `deno test --node-modules-dir=none supabase/functions/tests/publication.deno.test.js`; os restantes testes Edge continuam em `npm run test:edge`.

Com o Vite e as credenciais fictícias da secção 4, executar os dois cenários com Node e Playwright. O cenário de reprodução usa um pequeno WebM gerado localmente e descodificado pelo Chrome; Auth, dados, YouTube e Vimeo são simulados. Não publica nem comprova permissões de incorporação de vídeos reais. O `playwright-cli run-code` não disponibiliza o `Buffer` necessário à fixture binária; usar o runner abaixo, com Chrome instalado. A ferramenta fica em `output/playwright`, sem alterar as dependências da aplicação.

```powershell
npm install --prefix output/playwright --no-save --package-lock=false playwright
$env:PLAYWRIGHT_PACKAGE = Join-Path (Get-Location) 'output/playwright/node_modules/playwright'
@'
const { readFile } = require('node:fs/promises');
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE);
(async () => {
  for (const file of ['tests/video-editor.browser.mjs', 'tests/video-playback.browser.mjs']) {
    const browser = await chromium.launch({ headless: true, channel: 'chrome' });
    try {
      const page = await browser.newPage();
      page.setDefaultTimeout(15000);
      await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
      await page.route('https://unpkg.com/**', r => r.fulfill({ body: '', contentType: 'application/javascript' }));
      await page.goto('http://127.0.0.1:5174', { waitUntil: 'domcontentloaded' });
      const run = new Function(`return (${await readFile(file, 'utf8')}\n)`)();
      console.log(file, await run(page));
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
'@ | node
Remove-Item Env:PLAYWRIGHT_PACKAGE
```

As capturas ficam em `output/playwright`. Os cenários cobrem fontes, gravação/reabertura, autoplay ligado/desligado, pausa, vários players, desktop/mobile, fallback do Hero, movimento reduzido e botões sobre o fundo. Confirmar também a incorporação com vídeos autorizados dos fornecedores antes da entrega remota.

No YouTube, o proprietário tem de permitir incorporação. A [IFrame API oficial](https://developers.google.com/youtube/iframe_api_reference) aplica `mute()` antes do autoplay. No Vimeo, os domínios autorizados devem incluir o domínio público usado pela landing page; para vídeos não listados, conservar o hash do link. São usados os [parâmetros documentados do Vimeo](https://help.vimeo.com/hc/en-us/articles/12426260232977-About-Player-Parameters), mantendo os controlos do fornecedor visíveis. Na prévia HTML isolada, um erro de identificação/origem do YouTube deve encaminhar para a prévia normal da página, preservando o sandbox. Na Cloudflare, verificar a reprodução num site de teste apenas quando a publicação estiver autorizada; o limite por ficheiro segue os [25 MiB de Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/#file-size).

Para retirar a funcionalidade, reverter a interface e republicar apenas quando autorizado. Conservar as fontes guardadas e o limite de 25 MiB enquanto existirem ficheiros maiores; reduzir novamente o limite sem os inventariar pode impedir publicações. Sites já publicados conservam os assets e players até à republicação ou rollback do deployment.
