# Olimpus Cerimonial — site, painel e atendimento

Consulte [Login e atendimento](LOGIN_E_ATENDIMENTO.md) para configurar o Google e [Cursos e pagamentos](CURSOS.md) para administrar o catálogo e conferir os pedidos.

Versão 2.4. Consulte o [guia de cursos e pagamentos](CURSOS.md). A [demonstração interativa](https://fontenelee.github.io/olimpus-cerimonial/cursos-demonstracao/) usa dados fictícios. O portal completo oferece biblioteca protegida, liberação por cliente, cursos avulsos e pacotes com pagamento particular e integração configurável com o Asaas.

 Site institucional em português, painel de conteúdo conectado ao GitHub e área de relacionamento com cadastro, login, uma conversa privada por lead/cliente e grupo interno da equipe. Next.js App Router, React, TypeScript, Better Auth e SQLite. O atendimento completo precisa de servidor Node. A exportação estática publica o institucional e o painel de conteúdo.

## Administrar o site publicado

Abra [o painel administrativo](https://fontenelee.github.io/olimpus-cerimonial/admin/) para editar contatos, textos, fotos, serviços, privacidade e páginas adicionais. Use sua chave restrita do GitHub, conforme [PAINEL_ADMINISTRATIVO.md](PAINEL_ADMINISTRATIVO.md). O conteúdo editável agora fica em `src/content/site-data.json`. O painel preserva rascunhos, verifica conflitos e acompanha a publicação. O portal de clientes/equipe permanece separado.

## Hospedar ou enviar ao GitHub

Siga [HOSPEDAGEM.md](HOSPEDAGEM.md) para hospedagem Node.js, Docker, GitHub Pages ou FTP. Este projeto inclui os comandos de produção, configuração inicial de segredos e workflow de publicação institucional no Pages. Login e chat exigem Node.js 24 com armazenamento persistente. Os ZIPs não incluem dados pessoais nem segredos da instalação local.

## Primeiro acesso nesta entrega

Com a prévia em execução, abra **http://127.0.0.1:3000/configurar-equipe**. Cadastre seus próprios dados e senha e clique em **Configurar minha conta como administradora**. Essa configuração só funciona uma vez, na instalação local. Não existem senhas padrão nem contas de demonstração na instalação entregue.

O botão **Meu perfil**, no site, abre login em popup de vidro fosco sobre a página. Cadastro e recuperação alternam na mesma janela. O botão fechar, Escape e clique fora fecham o popup; o foco retorna ao acionador. As URLs diretas usam o mesmo visual. Clientes com sessão ativa podem editar o perfil do casal em `/area/perfil/`. A equipe segue para o atendimento.

Depois, entre em **http://127.0.0.1:3000/entrar**. Leads e clientes se cadastram em **http://127.0.0.1:3000/cadastro**. Cada conta recebe sua própria conversa com a Olimpus; tornar-se cliente preserva a mesma conversa. Clientes não acessam conversas de outras pessoas nem o grupo da equipe.

Em **Gerenciar equipe**, a administração adiciona o e-mail de um integrante já cadastrado. A pessoa precisa entrar novamente para receber acesso. Remover um integrante encerra suas sessões e retira o acesso interno. A conta removida continua sendo de cliente, sem acesso ao histórico do grupo.

O endereço 127.0.0.1 funciona apenas neste computador. Foi disponibilizado um link temporário de apresentação pública, descrito em [PREVIA_PUBLICA.md](PREVIA_PUBLICA.md). Nesse link o cadastro/chat ficam bloqueados; a instalação local conserva essas funções. Ainda não há hospedagem permanente.

## Instalar a partir do ZIP

Ambiente validado: Windows, Node.js 24.22.3 e Microsoft Edge/Chromium. Instale Node 24 com npm; o banco usa `node:sqlite`.

```sh
npm ci
npm run configurar:local
npm run build
npm run preview
```

O comando de configuração cria `.env.local` com segredos aleatórios e preserva uma configuração existente. O banco `data/olimpus.sqlite` nasce no primeiro acesso. Mantenha o terminal aberto; Ctrl+C encerra a prévia. `ABRIR_PREVIA.cmd` inicia o servidor quando dependências, configuração e build já existem. Não abra HTML por `file://`.

Na pasta local desta entrega, dependências e build já estão preparados. O ZIP contém código, não `node_modules`, `.next`, bancos ou segredos. A antiga pasta `out/`, se presente, pertence à prévia institucional anterior e não contém login/atendimento.

## Funcionalidades e limites

- Cadastro com nome, CPF, telefone, e-mail e senha de pelo menos 12 caracteres; entrada por e-mail ou telefone.
- CPF validado por dígitos verificadores, cifrado no banco e exibido mascarado. Isso não comprova identidade nem posse do telefone.
- Conversas persistentes com mensagens de texto, histórico paginado, leitura e contagem de não lidas.
- Painel da equipe com busca, filtro por etapa, dados do evento e notas internas invisíveis ao cliente.
- Grupo exclusivo do cerimonial e gestão de integrantes pela administração.
- Interface responsiva e rascunhos preservados ao trocar de conversa enquanto a página está aberta.

As conversas atualizam a cada 2,5–3,5 segundos com a página visível. Mensagens ficam no banco do computador, não no celular. Não há integração com WhatsApp, anexos, áudio, chamadas ou push. Não há criptografia ponta a ponta: a equipe autorizada e a administração do servidor podem acessar o histórico.

Google e recuperação de senha têm integração no código, mas **permanecem indisponíveis sem credenciais próprias**. Nenhum fluxo real Google ou SMTP foi validado. O e-mail adicional permite identificação e futura recuperação. Em modo local o cadastro dispensa confirmação por e-mail. Guarde a senha em um gerenciador. Consulte [LOGIN_E_ATENDIMENTO.md](LOGIN_E_ATENDIMENTO.md).

## Desenvolvimento e verificação

```sh
npm run dev
npm run typecheck
npm test
npm run build
npm run test:portal
npm run test:glass
```

`test:portal` inicia servidor separado na porta 3002, cria contas fictícias e banco isolado em `../../work/portal-test-*` e usa Edge headless. Não reutiliza dados da instalação nem envia mensagens externas. Relatórios/capturas: `test-results/portal/`. Para testar o institucional, mantenha a prévia na porta 3000 e execute `npm run test:e2e`. Veja [VALIDACAO.md](VALIDACAO.md).

## Organização e manutenção

- `src/app/`: institucional, privacidade, páginas autenticadas e API.
- `src/components/portal/`: formulários, atendimento, grupo e gestão da equipe.
- `src/lib/server/`: autenticação, banco, autorização e proteção de CPF; uso exclusivo no servidor.
- `src/lib/portal-validation.ts`: validações de cadastro, evento e mensagem.
- `src/content/site.ts`: textos, contatos, serviços, perguntas e fotos institucionais.
- `src/lib/briefing.ts`: briefing público e resumo.
- `assets/`: originais; `public/`: variantes para o navegador; `ASSETS_MANIFEST.json`: origem, dimensões e créditos.
- `PRODUCT.md`, `DESIGN.md`, `DIRECTION.md`, `PORTAL_BRIEF.md`: contexto de manutenção.

Edite conteúdo institucional em `src/content/site.ts` e composição em `src/app/page.tsx`. O WhatsApp conserva o link oficial `https://wa.me/message/VJPE2LYVIWRNO1`; nenhum número foi inventado. O briefing público continua em memória, descartado ao recarregar. Copiar e abrir WhatsApp são ações independentes; o visitante precisa colar e enviar. Wedy é um canal externo sem sincronização.

Preserve originais em `assets/`, atualize o manifesto e execute `npm run assets` ao mudar imagens. A logo recebida tem 150 × 150 px e permanece preservada. Por solicitação do usuário, foi criada uma versão derivada com fundo transparente por edição de imagem; o prompt e a origem estão em `assets/brand/olimpus-logo-transparent.prompt.txt`. As duas fotos do casal são do mesmo casamento, crédito **@fotosrapha_**. A foto do brinde é pequena. Formaturas permanecem sob consulta, sem inventar fotos, pacotes ou estrutura.

`ColumnScene.tsx` usa Three.js/React Three Fiber sob demanda. Celular, movimento reduzido, economia de dados e indisponibilidade de WebGL recebem fallback raster da própria cena. Fontes locais: Cormorant Garamond e Manrope; licenças em `assets/licenses/`.

## Dados e futura publicação

Faça backup consistente do banco e preserve `OLIMPUS_DATA_KEY` em armazenamento seguro separado. Não compartilhe `.env.local`, `data/` ou backups. O ZIP de código os exclui. Rascunhos não enviados ficam somente na memória do navegador.

Para publicar, será necessário configurar hospedagem Node com armazenamento persistente, HTTPS, origem oficial, SMTP, Google OAuth se desejado, backups e procedimentos de privacidade/retenção. Desative `OLIMPUS_LOCAL_MODE`. A primeira conta administradora deve ser criada localmente antes da migração segura do banco. Não use hospedagem puramente estática ou a antiga pasta `out/`.

O site permanece sem indexação até haver domínio e autorização de publicação. Atualize domínio, canonical, robots, sitemap e privacidade nessa etapa. Logo maior, fotos adicionais, retrato identificado e informações comerciais de formaturas continuam pendentes.
