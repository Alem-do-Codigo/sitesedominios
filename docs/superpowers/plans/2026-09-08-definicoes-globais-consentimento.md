# Definições globais e consentimento — plano aprovado

## Objetivo

Recuperar no projeto novo fontes/cores globais, favicon, WhatsApp, documentos legais e consentimento funcional para GA4/Meta. Não importar dados antigos, introduzir CMP/GTM nem controlar scripts personalizados.

## Contrato e execução

- `projects.site_settings`: JSONB com defaults neutros, migration incremental, grant específico e RLS existentes.
- `src/utils/projectSettings.js`: defaults, normalização e validação partilhados; referências de imagens permanentes e restritas ao projeto.
- Configuração em cartões no painel, com gravação condicionada por `updated_at` e mensagem para republicar.
- Fontes nos tokens Primary/Secondary, cores como atalhos, favicon e WhatsApp em páginas/artigos; três textos legais ligados aos modais/formulários.
- Sanitização DOMPurify no painel e sanitize-html na publicação; apenas formatação textual e links seguros.
- Consentimento com aceitar/rejeitar/personalizar, estatística e marketing inicialmente negados, 180 dias, revisão ao mudar política/IDs, revogação e botão permanente.
- GA4 Basic Mode apenas após estatística; Meta apenas após marketing. Sem SDKs no editor/pré-visualizações; evitar eventos duplicados e inicializações tardias após revogação.

## Responsabilidades

| Tarefa | Agente | Modelo | Dependências | Estado |
|---|---|---|---|---|
| Contrato, migration e testes de dados | Implementer | GPT-5.6 Sol | Nenhuma | Implementado; migration e 56 testes SQL validados localmente |
| Painel e editores | Frontend Visual + Implementer | GPT-5.6 Luna + Sol | Contrato fechado | Implementado e validado |
| Publicação e consentimento | Implementer | GPT-5.6 Sol | Contrato fechado | Implementado e validado |
| Revisão de segurança | Security | GPT-5.5 | Implementação integrada | Sem bloqueios reportados |
| Coordenação, testes de navegador e documentação | Principal | GPT-6 | Entregas anteriores | Validação local concluída |

## Validação e disponibilização

Testar persistência/conflito/isolation, páginas/artigos, media inválida, documentos maliciosos e SDKs antes/após cada escolha. Confirmar 390/768/1440 px, teclado/foco, expiração e falha de armazenamento. Executar testes frontend/Edge/pgTAP, typecheck, build e lint respeitando a dívida existente.

Aplicar localmente com `supabase migration up --local`, sem reset. Remotamente: migration → Edge Functions → painel → republicação. Push/PR/operações remotas requerem autorização específica. Rollback preserva a coluna e os dados; os sites estáticos exigem republicação ou rollback próprio.

## Decisões de integração

- A verificação antiga do CI comparava o schema atual com o texto da primeira migration. Passa a comparar o estado declarativo com todas as migrations através de `db diff --use-migra`, sem comandos experimentais e sem reescrever história.
- Uma única dependência nova para sanitização de HTML, `sanitize-html`, com versão fixa. Não há parser HTML artesanal nem dependência de consentimento externa.
- O preview React mantém a navegação existente; a opção “Pré-visualizar publicação” usa o gerador num iframe isolado da sessão, com rastreio desativado, para verificar também favicon, cookies e WhatsApp.
- Os testes de navegador simulam API e SDKs. A receção real de eventos nos fornecedores e o rollout remoto exigem um site de teste autorizado.
