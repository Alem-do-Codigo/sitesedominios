# Arquitectura Blokix v1

## Componentes

- **Painel:** React/Vite em Cloudflare Pages; usa apenas `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Dados:** Supabase Auth, Postgres com RLS, Storage privado no bucket fixo `uploads`, Edge Functions e Cron.
- **Sites publicados:** um projecto Cloudflare Pages Direct Upload por site. O painel ocupa outro projecto. Rever este modelo aos 70 sites.
- **Schema:** fonte declarativa em `supabase/schemas/*.sql`; migrations geradas/revistas e testes pgTAP em `supabase/tests/`.

## Edge Functions

Existem exactamente sete:

1. `admin-invite` — convida um cliente e cria o seu projecto.
2. `admin-users` — lista campos Auth permitidos, atualiza contactos e promove clientes a administradores.
3. `configure-domain` — cria/configura Pages, zona e domínios e devolve os nameservers.
4. `publish-site` — gera e publica uma versão completa do site.
5. `rollback-site` — repõe um deployment anterior válido do mesmo projecto.
6. `submit-form` — valida e guarda submissões públicas.
7. `publish-scheduled` — publica conteúdo vencido através do Cron autenticado.

## Administração e autorização

Os papéis `admin` e `client` vivem apenas em `app_metadata`. Antes de listar contas, atualizar contactos de terceiros ou promover um cliente, `admin-users` confirma novamente no Auth que o actor continua a ser administrador. O browser recebe apenas campos Auth permitidos e nunca recebe a secret key.

A página pública `/register` reutiliza o formulário de autenticação e chama `auth.signUp` com nome, email e palavra-passe. O Supabase exige confirmação de email. O trigger `private.handle_new_user` cria o perfil, atribui `app_metadata.role = client` a novas contas sem papel explícito e cria idempotentemente o primeiro projeto, `O meu site`, após a confirmação do email. O trigger cobre o `INSERT` já confirmado e o primeiro `UPDATE` de `email_confirmed_at`; ignora convites (`invited_at`) e contas com papéis protegidos. Os metadados enviados pelo utilizador nunca atribuem privilégios. A migration recupera clientes públicos já confirmados sem projetos e preserva quem já tem um. A interface dá uma resposta neutra para emails já registados.

O próprio utilizador pode editar o seu perfil através dos grants/RLS existentes. A edição administrativa de `full_name`, `company_name` e `phone` passa por `admin-users`; o RLS impede alterações diretas a perfis de terceiros. O painel também envia a recuperação de password do Supabase e promove `client -> admin` com confirmação. Não permite despromoção nem eliminação. Uma eliminação segura teria primeiro de remover o projecto publicado no Cloudflare Pages e todos os objectos `uploads/{projectId}/` no Storage; apagar apenas `auth.users` deixaria recursos externos órfãos.

## Fluxo de publicação

1. Validar acesso e adquirir o lock do projecto.
2. Ler um snapshot consistente, gerar todos os ficheiros e validar limites.
3. Calcular o hash do conteúdo; devolver o deployment existente se nada mudou.
4. Garantir o projecto Pages e registar a tentativa.
5. Pedir o `upload-token`, consultar `check-missing`, enviar os assets em falta para `upload`, confirmar com `upsert-hashes` e criar o `deployment` com o manifesto completo.
6. Marcar sucesso ou falha sem expor a resposta do fornecedor e libertar o lock.

Cada publicação é integral e atómica. Os limites são 500 ficheiros, 25 MiB por ficheiro e 50 MiB no total. Os metadados são validados antes dos downloads e os bytes reais antes da publicação. Downloads e hashes são processados sequencialmente; cada lote de envio contém no máximo 25 MiB de dados brutos. O corpo JSON do upload é transmitido por blocos, preservando o payload Cloudflare e os hashes BLAKE3/SHA-256. Os deployments guardam estado e permitem rollback; um rollback cria uma nova tentativa e só aceita um deployment bem-sucedido do mesmo projecto.

## Vídeo

A secção `video` guarda a fonte e opções no JSON de conteúdo existente; o Hero guarda o vídeo e a imagem alternativa nas propriedades de fundo, incluindo os overrides mobile. Não há nova tabela nem coluna. A interpretação das fontes e o runtime dos players são partilhados entre React e o HTML estático. As referências da galeria são caminhos permanentes do projeto, resolvidos para URLs temporárias no painel e para assets do site na publicação.

Ficheiros usam o player nativo. YouTube usa a IFrame API oficial para controlar mute/autoplay, com um único carregamento do script e destruição das instâncias removidas; Vimeo usa parâmetros documentados do iframe e conserva o hash de vídeos não listados. URLs externas não são descarregadas pelo backend. O fundo do Hero usa apenas vídeo nativo, com fallback de imagem, pausa/reprodução e respeito por movimento reduzido. A prévia HTML mantém o sandbox; limitações de identificação/origem do YouTube nesse contexto não são resolvidas retirando o isolamento.

## Definições globais e consentimento

`projects.site_settings` contém a configuração de apresentação, os documentos legais e os identificadores GA4/Meta. O grant de atualização inclui apenas esta coluna e os campos título/descrição já existentes; as RLS de proprietário/administrador mantêm-se. O painel usa `updated_at` na condição de gravação para detetar conflitos. Imagens são referidas pelo caminho permanente dentro do projeto e resolvidas para URLs temporários apenas no painel.

A normalização e validação partilhadas definem o contrato consumido pelo painel e pela publicação. O snapshot autoritativo da Edge Function inclui as definições; o gerador aplica-as a páginas e artigos, com o mesmo caminho para publicação manual e agendada. A publicação valida os identificadores, cores, tipos e referências de media. O HTML dos documentos legais é sanitizado com uma lista de formatação textual e ligações permitidas, sem conteúdo incorporado nem código executável.

O runtime de consentimento é incluído no site estático. Não depende da API Supabase nem envia um registo de consentimento para o servidor. Guarda a decisão por projeto/origem, com prazo de 180 dias e revisão ligada à política de cookies e IDs configurados. GA4 usa consentimento básico e mantém as opções publicitárias Google negadas; Meta depende da categoria marketing. Revogar bloqueia novas inicializações/eventos e remove os cookies próprios acessíveis. A pré-visualização nunca ativa estes SDKs. Scripts personalizados continuam fora desta garantia.

O CI e a validação das migrations comparam todas as migrations com o schema declarativo através de `supabase db diff --local --use-migra`, que lê os `schema_paths` existentes e constrói bases temporárias isoladas. Uma diferença nos schemas `public`, `private`, `auth` ou `storage` faz a validação falhar. Não são usados comandos experimentais, nem são reescritas ou aplicadas migrations para corrigir divergências.

Os ficheiros declarativos contêm apenas estrutura. A criação do bucket `uploads` permanece na migration baseline e na configuração local de Storage em `supabase/config.toml`; não se repete o `INSERT` em `supabase/schemas`.

O schema declarativo também declara o job de publicação agendada, gerido pela extensão `pg_cron`, com o mesmo comando da migration correspondente. Os dados de configuração do bucket e o estado/periodicidade desse job são validados por pgTAP, pois o diff compara estrutura.

## Domínios e formulários

Um domínio começa em `pending_dns`, passa a `active` quando zona, apex e `www` estão activos, e fica em `error` se a configuração falhar. A troca dos nameservers no registrador é sempre humana.

`configure-domain` permite ao proprietário configurar o primeiro domínio e verificar a ligação. Valida o acesso ao projeto e reutiliza o lock de publicação, impedindo configurações e publicações concorrentes. Uma zona Cloudflare já existente só pode ser retomada pelo cliente quando o domínio e o `zone_id` correspondem ao alojamento guardado do seu projeto; outras associações exigem suporte. O `zone_id` e os nameservers são guardados antes de associar apex/www, permitindo repetir a operação após uma falha do fornecedor.

A troca de um domínio já associado continua reservada ao administrador: o fluxo existente não remove bindings antigos no Pages. O suporte deve resolver essas associações antes da troca. A validação rejeita IPs, labels DNS inválidas e nomes demasiado longos antes de reservar o domínio. Uma falha temporária de verificação preserva o estado de um domínio já ativo. Não há alterações de schema ou permissões de escrita direta em `project_hosting`, nem suporte novo a subdomínios por CNAME.

Os formulários públicos não recebem uma chave Supabase. `submit-form` valida origem e schema, rejeita o honeypot, limita o corpo a 64 KiB e aplica 10 pedidos por 10 minutos por formulário/origem anonimizada. Não aceita anexos.

## Limites de âmbito

O v1 não inclui Queue, Express, Vercel, Hostinger, FTP, MySQL, runtime Docker, loja, Stripe, anexos, email ou webhooks. Estes componentes só devem ser acrescentados perante uma necessidade medida e aprovada.
