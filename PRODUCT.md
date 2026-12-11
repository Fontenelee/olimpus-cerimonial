# Olimpus Cerimonial
<!-- impeccable:product-schema 1 -->
## Platform
web
## Stack
Next.js App Router, React e TypeScript. Site público e painel de conteúdo publicados como exportação estática no GitHub Pages; o painel grava diretamente no repositório autorizado pela API do GitHub. O portal de clientes e atendimento usa servidor Node.js 24 e SQLite persistente: sua entrega continua local, pendente de hospedagem própria. Decisões técnicas rotineiras delegadas pelo usuário.
## Users
Pessoas planejando casamentos e representantes de turmas interessados em formaturas, em Brasília e demais localidades a consultar. No portal com servidor, leads e clientes usam uma conversa individual com a Olimpus; integrantes autorizados atendem os contatos e participam de um grupo interno. A proprietária e pessoas autorizadas no repositório GitHub administram o conteúdo público pelo painel on-line.
## Product Purpose
Apresentar a empresa, mostrar fotografias reais e manter o relacionamento com leads e clientes dentro do site, reduzindo a dependência do aparelho celular para o atendimento.
## Capabilities and Constraints
Painel de conteúdo em `/admin/`, conectado a `Fontenelee/olimpus-cerimonial`, branch `main`: contatos, textos principais, fotos/logo, serviços, etapas, perguntas, privacidade e até 20 páginas adicionais dentro do visual existente. A conexão exige chave GitHub restrita ao repositório, com Contents: Read and write, mantida somente na memória da aba. Rascunhos locais, importação/exportação JSON, revisão antes de publicar, histórico e recuperação como novo rascunho; conflitos impedem sobrescrever uma versão mais recente. Textos e imagens são salvos em um commit, com acompanhamento separado da publicação pelo GitHub Pages. A página de conexão é pública; a autorização de escrita é do GitHub. Exportações ZIP são cópias do momento da geração e não recebem futuras alterações automaticamente. Mudanças estruturais ou de integração permanecem no código.

No portal com servidor: cadastro com nome, CPF, telefone, e-mail e senha; acesso por e-mail ou telefone. Better Auth, CPF cifrado e senha com hash; cookies de sessão e autorização no servidor. Uma conversa privada por lead/cliente, grupo exclusivo da equipe, mensagens de texto persistentes, histórico paginado, leitura, etapas, dados do evento e notas internas. Administração adiciona e remove integrantes já cadastrados. Google e recuperação por e-mail implementados, mas indisponíveis até receberem credenciais oficiais; não simular funcionamento. A hospedagem persistente desse portal ainda está pendente: o servidor local escuta apenas em 127.0.0.1, a primeira conta administradora é criada pelo responsável e não há usuário padrão. GitHub Pages não executa cadastro ou chat. Não há áudio, anexos, chamadas ou notificações push. Atualização periódica com a página visível. Sem rastreadores. Briefing público opcional em três etapas continua apenas em memória; copiar resumo e abrir WhatsApp são ações independentes. Formaturas sob consulta. Não inventar pacotes, preços, testemunhos, experiência ou disponibilidade.
## Brand Commitments
Logo original preservada. Identidade preta, prata e branco; Cormorant Garamond e Manrope. Conceito e estrutura editorial especificados no briefing, incluindo imagem e texto alternados.

Refinamento explícito do usuário: exibir logo sem fundo preto e login em popup glass effect. Usar a derivada transparente, conservar o original e limitar vidro/desfoque à autenticação; preservar o restante da identidade.
## Evidence on Hand
Logo 150 × 150, duas fotos verticais de Gustavo e Rafa do mesmo evento com crédito @fotosrapha_, foto pequena de brinde. Manifesto e referências fornecidos.
## Accessibility & Inclusion
Objetivo WCAG 2.2 AA, teclado, foco, redução de movimento, navegação sem efeitos.
## Decisões em aberto
Domínio próprio e hospedagem persistente do portal de atendimento, credenciais Google/SMTP, procedimentos de privacidade e retenção, escopo de formaturas, logo maior, acervo adicional e telefone comercial definitivo. Essas pendências não bloqueiam o site público e o painel no GitHub Pages nem o portal local com senha. Cada superfície registra seu modo no próprio briefing; portal e painel usam Operate em PORTAL_BRIEF.md e ADMIN_BRIEF.md, respectivamente.
