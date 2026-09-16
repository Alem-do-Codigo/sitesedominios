# Blokix

Editor e publicador de sites estáticos com React/Vite, Supabase e Cloudflare Pages.

## Desenvolvimento local

Requisitos: Node.js 22, npm, Deno 2 e Supabase CLI.

```powershell
Copy-Item .env.example .env
npm ci
supabase start
supabase migration up --local
npm run dev
```

O frontend usa `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. O bucket privado tem o nome fixo `uploads`; nunca coloque uma secret key numa variável `VITE_*`.

## Interface do painel

O painel usa uma navegação lateral de 256 px e um cabeçalho de 56 px. Em ecrãs pequenos, a navegação é recolhível. A Visão Geral, as áreas de conteúdo, Configurações e Sistema reutilizam os managers e o menu de utilizador existentes; o painel de clientes/administração e a conta seguem a mesma linguagem visual. Os editores de páginas, secções e formulários mantêm o seu próprio workspace, para não reduzir a área de trabalho do canvas.

No cabeçalho do projeto, **Ver site** abre o site publicado num novo separador e permanece disponível em todas as secções do painel. Usa o domínio próprio quando está ativo e o endereço provisório nos restantes casos; só aparece quando existe uma publicação concluída e um endereço disponível. O cenário `tests/project-view-site.browser.mjs` valida o acesso, os estados de publicação e os tamanhos de ecrã com API simulada, através de `playwright-cli run-code --filename`.

Em **Páginas**, selecione uma única **Página inicial** e clique em **Publicar site**. A seleção é guardada sem publicar, preservando o título, conteúdo e slug; a publicação gera também `index.html` para abrir em `/`. A home anterior mantém o seu URL e é necessário escolher outra antes de apagar a atual. Projetos antigos continuam a reconhecer `home`, `index` ou slug vazio como página inicial até existir uma escolha explícita. O slug `index` (ou vazio) está reservado à raiz: se pertencer a outra página, altere-o antes de publicar uma nova home.

A escolha usa `projects.site_settings.homePageId`, sem migration adicional, e respeita a proteção contra gravações concorrentes. Disponibilize o gerador atualizado nas Edge Functions `publish-site` e `publish-scheduled` juntamente com o painel; depois selecione a home e republique. O cenário de navegador acima também verifica a seleção, persistência, troca, erros e ausência de publicação automática.

Se a página inicial já não existir ou outra página ocupar `index.html`, a publicação devolve `invalid_site` (HTTP 400) com uma indicação para corrigir o problema, antes de enviar ficheiros. Falhas internas continuam a devolver uma mensagem genérica. Esta validação não renomeia automaticamente a antiga `/index`.

Na Administração, **Novo cliente** abre o convite num diálogo com email, nome completo e título do site. Fechar preserva o rascunho; durante o envio, os campos e o fecho ficam bloqueados. Os erros aparecem no diálogo e, após sucesso, este fecha e a lista de projetos é atualizada.

O cenário `tests/admin-invite.browser.mjs` valida este fluxo com API simulada, sem enviar emails. Execute-o via `playwright-cli run-code --filename`, com o Vite e os valores fictícios descritos no [runbook de testes de navegador](docs/runbook-cloudflare-supabase.md).

A criação e a confirmação de remoção de páginas usam diálogos. Em **Configurações**, cada projeto tem fontes primária/secundária, oito cores de atalho, favicon, WhatsApp flutuante, documentos legais e consentimento de cookies para GA4 e Meta Pixel. Guardar não publica: é necessário republicar para atualizar o site. As fontes aplicam-se aos elementos que usam Primary/Secondary; as cores são atalhos e não recolorem conteúdo já configurado.

O telefone do WhatsApp apresenta `+` antes do indicativo internacional e aceita números colados com ou sem formatação. O indicativo tem de ser introduzido pelo utilizador; não é limitado a Portugal nem corrigido automaticamente. O valor guardado e o link usam apenas dígitos.

Os documentos de privacidade, cookies e termos são preenchidos pelo responsável do site. As integrações permanecem bloqueadas até o visitante autorizar a categoria respetiva: estatística para GA4, marketing para Meta. O visitante pode rejeitar os opcionais ou rever a escolha no botão permanente de cookies. A escolha dura 180 dias no mesmo projeto/origem e é renovada quando muda a política de cookies ou os identificadores das integrações. O painel e as pré-visualizações não executam estas integrações. Scripts personalizados e serviços externos não estão abrangidos por este controlo.

A configuração usa `projects.site_settings` e exige a migration das definições globais antes de disponibilizar o painel atualizado. Uma gravação concorrente apresenta conflito em vez de substituir os dados mais recentes. Consulte a sequência de disponibilização e validação no [runbook](docs/runbook-cloudflare-supabase.md).

## Vídeos nas landing pages

Em **Páginas → Editar → Adicionar secção → Vídeo**, escolha um ficheiro da galeria ou introduza uma URL HTTPS direta, YouTube ou Vimeo. O widget permite configurar reprodução automática, repetição e som. O autoplay começa sem som; se o navegador o impedir, o visitante pode usar Play. Os players externos mantêm os controlos do fornecedor e não exigem um clique intermédio para carregar.

No **Hero**, o tipo de fundo **Vídeo** aceita ficheiros da galeria ou URLs diretas e exige uma imagem alternativa. O fundo permite iniciar/pausar a reprodução, mantém os botões do Hero acessíveis e respeita a preferência por movimento reduzido. YouTube e Vimeo estão disponíveis no widget, não como fundo.

Os uploads aceitam até **25 MiB por ficheiro**; cada publicação mantém o limite de **50 MiB e 500 ficheiros**, incluindo HTML e todos os ficheiros de media do projeto. Os vídeos da galeria são copiados para a Cloudflare Pages; vídeos externos continuam na origem. Aumentar o limite exige primeiro atualizar o bucket e o publicador conforme o [runbook](docs/runbook-cloudflare-supabase.md).

Os vídeos YouTube/Vimeo devem permitir incorporação no domínio publicado. Preserve o link completo dos vídeos Vimeo não listados, incluindo o hash de privacidade. Estes fornecedores são carregados diretamente e não são geridos pelo consentimento de GA4/Meta; os modos de privacidade usados nos players não garantem ausência de cookies.

## Registo de clientes

O login inclui uma ligação para `/register`. O cliente indica nome, email e palavra-passe e confirma o email antes de entrar. Após a confirmação, a conta recebe o primeiro projeto, `O meu site`. No Supabase local, o registo por email está ativo e a confirmação é obrigatória; consulte o email de teste no Mailpit do ambiente local. Para produção, aplique primeiro as migrations do registo de clientes e configure Auth/SMTP e os redirects conforme o [runbook](docs/runbook-cloudflare-supabase.md). Alterar `config.toml` não ativa o registo no projeto alojado.

Para validar: criar uma conta de teste, confirmar o email, entrar no painel e confirmar o projeto `O meu site` e a conta como cliente na administração. Verificar também palavras-passe diferentes, email já registado, limite de tentativas e link de confirmação expirado.

O teste de navegador `tests/signup-session.browser.mjs` simula Auth, a API de projetos e uma confirmação com atraso de 5,5 s, verificando que o dashboard apresenta `O meu site` mesmo após o timeout inicial. Executar com o Vite em `http://127.0.0.1:5173` e `VITE_SUPABASE_URL=http://127.0.0.1:54321`, usando uma publishable key fictícia (não requer Supabase ativo):

```powershell
npx --yes --package @playwright/cli playwright-cli -s=signup-test open http://127.0.0.1:5173/register
npx --yes --package @playwright/cli playwright-cli -s=signup-test run-code --filename tests/signup-session.browser.mjs
npx --yes --package @playwright/cli playwright-cli -s=signup-test close
```

## Verificação

```powershell
npm test
npm run typecheck:edge
npm run build
supabase db lint --local
supabase test db
```

O lint global tem dívida conhecida, acompanhada na [issue #8](https://github.com/Alem-do-Codigo/sitesedominios/issues/8). O CI fixa o baseline actual de 105 erros e 15 avisos e falha se algum valor aumentar.

Na validação manual do painel, confirme os breakpoints de 390, 768 e 1440 px; a navegação por teclado do menu (foco e Escape); a troca entre áreas; os diálogos de páginas; e a manutenção da acção de publicar. Não publique em produção durante esta validação.

- [Arquitectura](docs/architecture.md)
- [Runbook Cloudflare e Supabase](docs/runbook-cloudflare-supabase.md)
