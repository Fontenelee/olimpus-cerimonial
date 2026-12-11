# Área de relacionamento — escopo confirmado

Modo Operate. A identidade existente permanece; a interface de atendimento usa Manrope para controles, boa densidade e contraste preto/prata.

Refinamento solicitado: remover o fundo preto da logo e abrir login como popup com glass effect. A versão derivada transparente substitui a imagem exibida; o original permanece em assets. O popup usa dialog modal nativo, vidro escuro/prateado, desfoque do site ao fundo, fechamento por botão/Escape/fundo e restauração de foco. Login, cadastro e recuperação trocam dentro da janela. URLs diretas continuam disponíveis no mesmo visual. A preferência explícita do usuário por vidro e popup prevalece sobre as restrições genéricas de decoração do sistema; demais superfícies continuam intactas.

Pedido do usuário: cadastro com nome, CPF, telefone e senha, alternativa Google e atendimento dentro do site para reduzir a dependência do aparelho celular. Respostas confirmadas: uma conversa privada por lead/cliente; um grupo interno exclusivo da equipe; preparar versão local, sem serviços contratados.

Implementação: banco SQLite persistente, autenticação Better Auth, e-mail adicional para recuperação, painel de conversas, envio de texto, histórico paginado, não lidas, leitura, dados do evento, etapas de relacionamento, notas internas, grupo da equipe e gestão de integrantes pela administração.

Limites operacionais: login Google e recuperação/validação de e-mail dependem de credenciais próprias; não se simulam esses fluxos. Sem anexos, áudio, chamadas ou avisos push nesta versão. A atualização ocorre a cada 2,5–3,5 segundos com a página visível. Não é uma conexão com o WhatsApp. O servidor local escuta apenas em 127.0.0.1. A primeira conta administradora é configurada uma única vez na instalação local; não há credenciais padrão.

Privacidade: CPF cifrado AES-256-GCM e índice de unicidade HMAC, senha com hash pela biblioteca, cookies HttpOnly, autorização no servidor por conversa e papel, grupo interno bloqueado ao cliente, histórico e dados não incluídos no ZIP. A identidade civil e posse do telefone não são verificadas apenas pelo cadastro.

Verificação: testes separados de isolamento de contas, papéis, CSRF, persistência, deduplicação, limite de envio, revogação e uso em dois navegadores. Capturas e axe em desktop/mobile. Não enviar mensagens externas para testar.
