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

## Verificação

```powershell
npm test
npm run typecheck:edge
npm run build
supabase db lint --local
supabase test db
```

O lint global tem dívida conhecida, acompanhada na [issue #8](https://github.com/Alem-do-Codigo/sitesedominios/issues/8). O CI fixa o baseline actual de 105 erros e 15 avisos e falha se algum valor aumentar.

- [Arquitectura](docs/architecture.md)
- [Runbook Cloudflare e Supabase](docs/runbook-cloudflare-supabase.md)
