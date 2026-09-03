# Blokix v1 — Cloudflare Pages + Supabase

Issue de referência: GitHub #7.

## Resultado

- O painel e cada site de cliente correm em Cloudflare Pages.
- Supabase fornece Auth, Postgres, Storage privado, Edge Functions e Cron.
- Um projecto Pages Direct Upload por site; rever o modelo aos 70 sites.
- Sem Express, Hostinger, Vercel, FTP, MySQL, Docker de aplicação ou Queue no v1.
- Sem loja, Stripe, anexos ou notificações de formulário.
- Acesso de clientes apenas por convite de um administrador Blokix.

## Entregas

1. Configuração Supabase e schemas declarativos em `supabase/schemas/*.sql`, com migrations revistas e RLS por proprietário.
2. Edge Functions `admin-invite`, `configure-domain`, `publish-site`, `rollback-site`, `submit-form` e `publish-scheduled`.
3. Publicação integral e atómica em Cloudflare Pages, com locks, hash idempotente e limites de 500 ficheiros, 5 MiB por ficheiro e 50 MiB no total.
4. Formulários públicos validados por origem/schema, honeypot, limite de 64 KiB e rate limit; sem chave Supabase no site.
5. Painel com chave publishable, histórico/rollback e estados de domínio; remoção completa do backend e módulos legados fora do v1.
6. CI, documentação de arquitectura, DNS/secrets/rollback, changelog e `.env.example`.

## Aceitação

- Base vazia recriável pelos schemas/migrations sem `db reset` automático.
- Testes RLS impedem acesso cruzado, promoção de papel e escrita anónima directa.
- Testes Edge cobrem autenticação, idempotência, concorrência, limites, falha segura, rollback e formulário hostil.
- Build e testes verdes; lint global não piora face ao baseline consolidado de 105 erros e 15 avisos, acompanhado na issue #8.
- Nenhum segredo no Git; projectos cloud, schema remoto e DNS só são alterados após validação explícita do ambiente.

## Sequência

1. Schema declarativo/RLS e migrations.
2. Edge Functions e publicação Cloudflare.
3. Painel e remoção do legado.
4. Documentação, CI, auditoria de segurança e validação integrada.
