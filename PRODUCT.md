# Olimpus Cerimonial
<!-- impeccable:product-schema 1 -->
## Platform
web
## Stack
Next.js App Router, React e TypeScript, com servidor Node.js 24 e SQLite persistente. A área autenticada requer servidor; a entrega atual é local. Decisões técnicas rotineiras delegadas pelo usuário.
## Users
Pessoas planejando casamentos e representantes de turmas interessados em formaturas, em Brasília e demais localidades a consultar. Leads e clientes usam uma conversa individual com a Olimpus. Integrantes autorizados do cerimonial atendem os contatos e participam de um grupo interno.
## Product Purpose
Apresentar a empresa, mostrar fotografias reais e manter o relacionamento com leads e clientes dentro do site, reduzindo a dependência do aparelho celular para o atendimento.
## Capabilities and Constraints
Cadastro com nome, CPF, telefone, e-mail e senha; acesso por e-mail ou telefone. Better Auth, CPF cifrado e senha com hash; cookies de sessão e autorização no servidor. Uma conversa privada por lead/cliente, grupo exclusivo da equipe, mensagens de texto persistentes, histórico paginado, leitura, etapas, dados do evento e notas internas. Administração adiciona e remove integrantes já cadastrados. Google e recuperação por e-mail implementados, mas indisponíveis até receberem credenciais oficiais; não simular funcionamento. Sem domínio/hospedagem contratados: servidor escuta apenas em 127.0.0.1, primeira conta administradora criada pelo responsável, nenhum usuário padrão. Não há áudio, anexos, chamadas ou notificações push. Atualização periódica com a página visível. Sem rastreadores. Briefing público opcional em três etapas continua apenas em memória; copiar resumo e abrir WhatsApp são ações independentes. Formaturas sob consulta. Não inventar pacotes, preços, testemunhos, experiência ou disponibilidade.
## Brand Commitments
Logo original preservada. Identidade preta, prata e branco; Cormorant Garamond e Manrope. Conceito e estrutura editorial especificados no briefing, incluindo imagem e texto alternados.

Refinamento explícito do usuário: exibir logo sem fundo preto e login em popup glass effect. Usar a derivada transparente, conservar o original e limitar vidro/desfoque à autenticação; preservar o restante da identidade.
## Evidence on Hand
Logo 150 × 150, duas fotos verticais de Gustavo e Rafa do mesmo evento com crédito @fotosrapha_, foto pequena de brinde. Manifesto e referências fornecidos.
## Accessibility & Inclusion
Objetivo WCAG 2.2 AA, teclado, foco, redução de movimento, navegação sem efeitos.
## Decisões em aberto
Domínio/hospedagem persistente, credenciais Google/SMTP, procedimentos de privacidade e retenção, escopo de formaturas, logo maior, acervo adicional e telefone para preenchimento automático. Não bloqueiam o uso local com senha. Cada superfície registra seu modo no próprio briefing; o portal usa Operate em PORTAL_BRIEF.md.
