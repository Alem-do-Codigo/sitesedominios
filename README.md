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

A criação e a confirmação de remoção de páginas usam diálogos. Fontes primária/secundária, oito cores persistentes por projecto, definições avançadas e notificações persistentes não fazem parte deste alinhamento: requerem uma decisão sobre dados e persistência antes de serem implementadas.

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
