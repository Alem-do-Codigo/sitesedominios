# Widget Vídeo, YouTube/Vimeo e fundo do Hero

Plano autorizado em 2026-09-11. Implementação local na branch `feat/widget-video`, sem publicação, push ou migrations remotas.

## Contrato e comportamento

- Nova secção `type: "video"`, com `data.videoUrl`, `data.autoplay` (false), `data.loop` (false), `data.muted` (false) e `data.controls` (true). A fonte pode ser um caminho permanente de media do projeto, URL HTTPS direta, YouTube ou Vimeo.
- `src/utils/video.js` pertence à tarefa Players e exporta `VIDEO_MIME_TYPES` (`video/mp4`, `video/webm`, `video/ogg`) e `parseVideoSource(value, { projectId, fileOnly = false } = {})`. Devolve `null` para fonte vazia/inválida; para fonte válida devolve `{ type: 'file' | 'youtube' | 'vimeo', url, videoId?, hash? }`. `url` conserva o caminho durável para ficheiros da galeria. Não usar URLs temporárias como dados persistentes.
- Hero: `style.backgroundType: 'video'`, `style.backgroundVideoUrl`, `style.backgroundVideoAutoplay` (true), e `style.backgroundImage` como alternativa obrigatória. Respeitar os overrides responsivos existentes em `style.mobile`.
- Widget disponível no catálogo, árvore e canvas. Fonte substituível/removível. Player imediato, sem gate de carregamento. Controlos nativos configuráveis para ficheiros; nos embeds são sempre visíveis. Sem controlos nativos, fornecer botão acessível de reproduzir/pausar.
- Autoplay configurável e sem som quando ligado; bloqueio do navegador mantém Play disponível. Ficheiros mantêm a proporção original; embeds usam 16:9. Placeholder no editor sem fonte; secção vazia omitida da publicação.
- YouTube: API oficial, script único por página, mute antes de play, cleanup dos players, nocookie, loop com playlist do mesmo ID. Vimeo: parâmetros documentados, dnt, preservar hash de unlisted. Erros detetáveis mostram mensagem e ligação para origem. Não aceitar HTML de iframe nem hosts falsos como fornecedores.
- Hero: ficheiros nativos apenas, mute/loop, object-fit cover, sobreposição e conteúdo acima do vídeo, botões clicáveis; autoplay configurável; imagem quando desligado/bloqueado/falha e botão reproduzir/pausar. Movimento reduzido impede autoplay de fundo.
- Reutilizar a interpretação e runtime entre React e HTML estático. Escapar atributos/dados. Não relaxar o sandbox da prévia HTML; erros YouTube nesse contexto encaminham para a prévia normal.

## Upload e publicação

- Limite de 25 MiB (26214400 bytes) por ficheiro; manter 50 MiB no total e 500 ficheiros por publicação. Limites aplicam-se ao bucket e a todos os assets publicados, não a URLs externas.
- Galeria: pré-validar o lote completo antes de qualquer upload; filtro MIME específico do seletor de vídeo sem mudar os restantes seletores. Reutilizar `mediaRefs.js` para validação de uploads e caminhos.
- Nova migration gerada pelo CLI para atualizar apenas `storage.buckets.file_size_limit` de `uploads`. Manter privado; atualizar `supabase/config.toml`; atualizar teste de bucket já existente em `supabase/tests/database/rls.sql`; não criar schema SQL ou tabelas adicionais.
- Atualizar limites e mensagens do publicador; downloads/hashes sequenciais; batch de 25 MiB brutos. Preservar algoritmos e MIME. Validar metadados antes dos downloads e bytes reais antes de publicar.
- Galeria é copiada para Cloudflare Pages. URLs diretas, YouTube e Vimeo ficam na origem, sem download no backend. Sem R2, Stream, bibliotecas de vídeo ou alterações de permissões.

## Responsabilidades sem sobreposição

| Tarefa | Agente | Modelo | Dependências | Estado |
|---|---|---|---|---|
| Catálogo, controlos e galeria | Implementer (`video_editor_impl`) | GPT-5.6 Sol | Contrato definido | Concluído; cenário de editor passou |
| Players, fundo e HTML publicado | Implementer (`video_players_impl`) | GPT-5.6 Sol | Contrato definido | Concluído; reprodução real passou |
| Limites, migration e publicação | Implementer (`video_limits_impl`) | GPT-5.6 Sol | Limites definidos | Concluído; SQL, limites e memória validados |
| Diagnóstico da fixture e reprodução real | Debugger (`video_decode_debug`) | GPT-5.6 Sol | Players | Concluído; WebM válido e pausa confirmada |
| Validação integrada | Test runner (`video_browser_tests`) e principal | GPT-5.6 Terra e principal | Implementação | Cenários browser e build passaram |
| Revisão final | Reviewer (`video_final_review`) | GPT-5.5 | Implementação validada | Concluída; poster e pausa no resize corrigidos e validados |

| Tarefa | Ownership |
|---|---|
| Editor | `SectionBuilder.jsx`, `MediaGallery.jsx`, `mediaRefs.js`, testes de upload/editor |
| Players | `video.js`, runtime e componente de vídeo necessários, `SectionRenderer.jsx`, `componentRenderers.js`, `htmlGenerator.js`, `PublicPreview.jsx` se necessário, testes de parsing/runtime/renderização |
| Limites | `supabase/config.toml`, nova migration, `publish-core.js`, `publication.js`, `cloudflare.js`, testes Edge/SQL, medição de memória |
| Principal | documentação, revisão, integração, coordenação dos testes |

## Validação e entrega

- Testes focados RED antes da implementação: parsing/hosts/protocolos/injeção/hash Vimeo; renderização/persistência; upload/limites/ordem do pipeline.
- Browser com APIs simuladas: adicionar/trocar/remover/guardar/reabrir, fontes, múltiplos players, autoplay/loop/som/pausa/bloqueios, desktop/mobile/teclado, Hero/fallback/reduced motion/CTAs; regressão de seleção de imagens.
- Aceitar 25 MiB, rejeitar 25 MiB + 1 byte, rejeitar total superior a 50 MiB antes de download; testar MIME e caminhos públicos sem signed URLs.
- Medir memória do pipeline com um vídeo de 25 MiB e conjunto próximo de 50 MiB, sem Cloudflare real.
- `npm test`, lint (distinguir baseline existente), build, typecheck Edge, migration up local, SQL lint e testes da base local. Nunca db reset.
- Atualizar README, arquitetura/runbook e changelog. Entrega remota exige publicador e bucket atualizados antes do painel; conservar dados/migrations se for necessário retirar UI.

## Evidência local

- 19 testes frontend, 86 Edge e 3 testes Deno de hashes passaram. Verificação de tipos das sete Edge Functions passou.
- Migration aplicada apenas à base local, lint SQL e os 36 testes pgTAP de `rls.sql` passaram; stack local Blokix parada com dados preservados. As suites SQL de configurações/registo, sem alterações nesta entrega, não foram repetidas.
- Build passou. Lint global: 97 erros e 14 avisos, igual ao baseline anterior; sem novos problemas.
- Browser Chrome: criação/substituição/remoção/gravação/reabertura, reprodução WebM real, teclado, autoplay, Hero desktop/mobile, movimento reduzido e lifecycle dos fornecedores simulados passaram. Regressão de resize confirma poster desktop restaurado e pausa/posição preservadas para a mesma fonte e opções. Ambos os cenários passaram também no runner documentado. Capturas locais em `output/playwright`.
- Memória do processo Deno com downloads, hashes e codificação do Request: cerca de 95,7 MiB RSS para ficheiro de 25 MiB e 121,0 MiB RSS para publicação de 50 MiB. Transporte simulado; publicação representativa alojada fica para a entrega autorizada.
- Alterações organizadas em commits atómicos locais. Sem push, PR, migration remota ou publicação. Sequência remota e reprodução dos testes documentadas no runbook.
