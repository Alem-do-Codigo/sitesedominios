# Changelog

## Unreleased

- Publicação apresenta uma mensagem específica quando a página inicial não existe ou entra em conflito com outra `/index`, preservando a proteção das mensagens de erros internos.

- Seleção única de página inicial na lista de páginas, guardada nas definições do projeto sem alterar slugs; a publicação inclui a home em `/`, preserva os URLs existentes e impede apagar a página inicial pelo painel sem escolher outra.

- O construtor inclui a secção Vídeo, com galeria, URL direta, YouTube e Vimeo, autoplay configurável, repetição, som e controlos acessíveis; o conteúdo é preservado na prévia e no HTML publicado.
- O Hero permite vídeo de fundo com imagem alternativa, opções responsivas, pausa/reprodução e respeito pela preferência por movimento reduzido.
- O limite de uploads e assets publicados passa para 25 MiB por ficheiro, mantendo 50 MiB e 500 ficheiros por publicação; uma migration atualiza o bucket privado e o publicador limita os picos concorrentes de processamento.
- O cabeçalho do projeto inclui «Ver site» em todas as secções, abrindo a versão publicada num novo separador e escolhendo o domínio ativo ou o endereço provisório.
- O convite de novos clientes passa para um diálogo aberto pelo botão «Novo cliente», libertando espaço na Administração e preservando o rascunho e os erros de envio.
- O telefone do WhatsApp apresenta o prefixo internacional `+`, usa teclado telefónico e remove a formatação colada, preservando apenas os dígitos no valor guardado e no link.
- Recuperação das definições globais por projeto: fontes, oito cores, favicon, WhatsApp e documentos legais, com referências permanentes de media e deteção de gravações concorrentes.
- Consentimento por categoria para GA4 e Meta Pixel: aceitar, rejeitar, personalizar e revogar; carregamento apenas após autorização, validade de 180 dias e ausência de rastreio no painel/pré-visualizações.
- Publicação aplica as configurações a páginas e artigos, incluindo agendamento; valida os dados e sanitiza os documentos legais antes de gerar o site.
- O CI e o workflow de migrations comparam o schema declarativo com o conjunto das migrations usando o comparador estável `migra`, preservando as migrations históricas. Testes SQL confirmam o bucket privado e o agendamento de publicação.
- Clientes podem configurar o primeiro domínio do seu projeto e verificar a ligação em Configurações, com instruções de nameservers, estados legíveis e erros do serviço. O backend valida propriedade e associações de zonas, serializa a operação com a publicação e mantém trocas de domínio sob controlo administrativo.
- Registo público de clientes em `/register`, com confirmação de email, criação automática do perfil, atribuição do papel de cliente e primeiro projeto `O meu site`; preserva os convites administrativos e não duplica projetos existentes.
- Alinhamento visual do painel: navegação lateral, cabeçalho, áreas de conteúdo, configurações, conta e administração usam uma estrutura e estilos coerentes, preservando os workspaces dos editores.
- A navegação adapta-se a ecrãs pequenos e mantém o acesso a Visão Geral, gestão de conteúdo, Configurações e Sistema.
- Submissões mostram os rótulos dos campos e opções do formulário, mantendo os valores originais como fallback para campos removidos.
- Artigos em rascunho aceitam data vazia; a edição preserva datas de publicação antigas e continua a permitir agendamento futuro.
- Botões de privacidade e termos abrem um diálogo acessível, com estado explícito quando o conteúdo ainda não foi configurado.
- Cabeçalhos e rodapés selecionados são incluídos na publicação, incluindo logótipos de texto; referências circulares são rejeitadas.
- Publicação respeita o SEO guardado, as diretivas de indexação e a exclusão do sitemap, com escape dos metadados HTML.
- Migração do runtime para Cloudflare Pages e Supabase.
- Publicação estática idempotente, agendada e com rollback.
- Formulários públicos validados e limitados, sem expor chaves Supabase.
- Sanitização do HTML editável e bloqueio de URLs executáveis no painel Blokix.
- Remoção do backend e das funcionalidades fora do âmbito v1.
- Aplicação das migrations de produção por GitHub Actions.
- Validação e publicação automática das Edge Functions de produção por GitHub Actions.
- Administração alargada de clientes, projectos, alojamento e domínios, com pesquisa e filtros.
- Gestão segura de utilizadores: lista Auth limitada, edição de contacto, recuperação de password e promoção unidireccional `client -> admin`.
- Revalidação da role administrativa no Auth antes de operações privilegiadas e rejeição da eliminação incompleta de clientes.
