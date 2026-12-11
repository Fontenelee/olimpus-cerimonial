# Validação — versão 2.2

## Painel administrativo — 11 de dezembro de 2026

Painel `/admin/` conectado ao GitHub, dados em JSON validados e páginas estáticas adicionais. Build Node e exportações para raiz e subpasta aprovados. Verificações desta atualização:

- `tests/admin.mjs`: 13/13, com API GitHub simulada e dados explicitamente sintéticos. Conexão e autorização, rascunho, ausência de token em armazenamento, validação de entradas, criação de página, imagem/textos no mesmo commit, preservação em conflito/falha, foco visível do erro no mobile, timeout/reconsulta da publicação, histórico e desconexão. Axe sem violações na superfície conectada examinada.
- `tests/content-pages.mjs`: 5/5 em cópia isolada: telefone/WhatsApp/título editados, imagens em subpasta, rota própria de página, HTML tratado como texto, página oculta ausente e navegação funcionando.
- Regressões: portal 29/29, popup glass 9/9, exportação estática 8/8. Total: 64 verificações aprovadas nesses cinco relatórios.

Revisão visual independente inicial solicitou duas correções: erro fora da área visível e acompanhamento de publicação sem confirmação após esgotar as consultas. Ambas foram corrigidas e verificadas; Verdict Pass **ship**, limitado a esses dois achados. Documentação da extensão em `ADMIN_DESIGN_VALIDATION.md`, preservando DESIGN.md e sidecar. Detector executado uma vez: 12 avisos consultivos de variantes locais de fonte/cor, sem bloqueios. O capturador first-viewport da habilidade não iniciou Chrome; capturas interativas válidas foram obtidas com Edge/Playwright em 1440 e 390 px.

Os testes simulados não representam gravação de contatos fictícios no repositório real. A conta, o telefone e a página de teste usados nas capturas nunca são conteúdo do site publicado. Chaves reais não fazem parte da entrega. Docker, Google/SMTP e atendimento com usuários reais na hospedagem definitiva continuam fora desta validação.

## Exportação para hospedagem — 11 de dezembro de 2026

Build completo Next.js com Webpack aprovado. Exportações estáticas compiladas para raiz e `/repo-teste`, simulando GitHub Pages. O teste `tests/export.mjs` passou em 8/8 verificações: mídia, URLs, metadados, popup, menu mobile, ausência de chamadas de API e ausência de erros de execução/assets. O teste `tests/deployment.mjs` passou em 4/4 verificações: geração de configuração preservando chaves existentes, inicialização de produção, bloqueio da configuração pública de administrador e promoção privada de conta verificada com revogação de sessões. Os testes usam dados isolados em `work/`, excluídos dos ZIPs.

Incluídos guia `HOSPEDAGEM.md`, workflow GitHub Pages, Dockerfile/Compose e scripts Node de produção. Docker não está instalado nesta máquina; a imagem não foi construída. GitHub Actions não foi executado em repositório remoto, e Google/SMTP ainda dependem de credenciais e teste no domínio definitivo. Esta entrega exporta arquivos; não publica um novo endereço.

Os resultados abaixo descrevem as verificações anteriores da interface e do portal.

Executada em 9 de dezembro de 2026, referência de data America/Sao_Paulo. Relatórios completos estão em `test-results/`.

## Disponibilização pública temporária

Link de apresentação em PREVIA_PUBLICA.md, encaminhado por gateway de rotas permitidas e Cloudflare Quick Tunnel. Build aprovado. **8/8 testes** em `test-results/public-preview/report.json`: HTTPS externo, bloqueio da administração/API/banco/configuração, rejeição de gravações, opções públicas sem segredos, imagens e popup, restrição do cadastro direto, login local preservado e ausência de erros. Navegador Edge e fetch acessaram o endereço externo; a ferramenta de extração textual da web não conseguiu abrir a URL. Não é implantação de produção; depende do computador e dos processos locais, e não libera cadastro/chat ao público.

## Refinamento solicitado: logo e popup glass

Logo com fundo transparente aplicada nas superfícies do site e portal. A derivada foi editada com image_gen, com alfa real verificado por pixels transparentes e conteúdo opaco. Original preservado; prompt exato em `assets/brand/olimpus-logo-transparent.prompt.txt`, embutido no PNG e registrado como sidecar do WebP. Não se trata de um arquivo vetorial oficial novo.

O acionador Minha área abre um dialog modal sobre o site. Cadastro e recuperação alternam dentro dele; URLs diretas continuam funcionando. Desfoque e translucidez são computados no navegador; há alternativa sólida quando backdrop-filter não é suportado. Fechamento por botão fixo na rolagem, Escape e clique fora, foco restaurado e rolagem interna no celular. Nenhum fluxo de autenticação foi simulado.

`test-results/glass/report.json`: **9/9** verificações passaram, cobrindo alfa, abertura sem navegação, desfoque efetivo, teclado, foco, fechamento, troca entre formulários, celular, URL direta, axe e erros de execução. As **29/29** verificações de autenticação/atendimento também passaram após a mudança dos formulários. Build e TypeScript aprovados. A revisão independente das sete capturas retornou **disposition: ship**, limitada à logo e ao popup solicitado. Os avisos do detector sobre cores, tamanhos e raios correspondem à extensão glass explicitamente pedida pelo usuário.

## Código e comportamento

| Verificação | Resultado |
|---|---|
| Build Next.js com servidor e rotas autenticadas | Aprovado |
| TypeScript sem emissão | Aprovado |
| Testes unitários da lógica do briefing | 7/7 |
| Verificações do institucional no servidor atual | 17/17 |
| Verificações de autenticação e atendimento | 29/29 |
| Erros de execução/console registrados | Nenhum |
| Axe WCAG 2/2.1/2.2 AA, página e revisão do briefing | Nenhuma violação detectada |
| Detector mecânico Impeccable | Institucional sem achados na entrega anterior; portal com avisos de tokens adicionais, revisados no escopo da extensão |

Os testes cobrem: campos obrigatórios e data indefinida; data passada; preservação ao voltar e mudar a categoria; modalidades compatíveis; resumo e orçamento de assessoria/cerimonial; cópia bem-sucedida e falha; independência do WhatsApp; descarte após recarregar; menu com Escape/foco e âncoras; FAQ por teclado; texto ampliado; conteúdo sem JavaScript; preferência de movimento reduzido; ausência e perda de WebGL. Não foram enviados dados a WhatsApp ou Wedy.

## Login e atendimento

`test-results/portal/report.json` registra 29 verificações. Banco, contas, CPF sintético, senha e chaves de testes são isolados da instalação entregue. A suíte inicia a porta 3002 com dados em `../../work/portal-test-*`; esses bancos e segredos não entram no ZIP.

Foram verificados cadastro pela interface e API, CPF inválido, login por telefone, senha incorreta sem perda do formulário, primeira administração única, rejeição de elevação de papel, isolamento de leitura/escrita/alteração entre clientes, grupo inacessível ao cliente, origem externa rejeitada, persistência e deduplicação, leitura vinculada à conversa, notas internas, gestão e revogação de equipe, senha com hash e CPF cifrado, troca de mensagens entre contextos de navegador, histórico paginado, limite de envio, saída e ausência de execução de HTML enviado no chat.

Regressões específicas verificadas: texto digitado enquanto o POST está pendente não é descartado; falha na consulta posterior a um envio confirmado não é apresentada como falha de envio; voltar à lista no celular permanece após atualização periódica. O teste de permissões confirma que campos de papel enviados pelo cliente são ignorados e a conta continua com papel `client`. Alguns cenários zeram apenas o contador de cadastro do banco fictício para testar fluxos distintos sem conflitar com o limite de cinco cadastros por minuto.

Capturas do portal em `test-results/portal/`: entrada e cadastro em desktop/mobile; atendimento de equipe e cliente em 360, 390, 768 e 1440 px; detalhes do evento e grupo interno. Sem overflow horizontal. Axe não encontrou violações nas telas de cadastro, equipe e cliente verificadas. Revisão de design preservou os arquivos do sistema incumbente, documentando a extensão no `PORTAL_BRIEF.md`; os tokens exclusivos do portal não foram promovidos a um novo sistema global.

A revisão independente final retornou **disposition: ship** no escopo da extensão Operate. Reabriu as 14 capturas válidas e confirmou a resolução dos quatro achados: preservação do rascunho durante envio, distinção entre envio confirmado e falha de atualização, retorno deliberado à lista e correção do contexto em PRODUCT.md. Não é certificação de segurança ou aprovação de serviços externos. Antes da entrega, a instalação principal foi verificada com zero contas e zero mensagens; as rotas de entrada/cadastro/configuração responderam 200, e a API privada sem sessão respondeu 401.

Login Google, confirmação de e-mail e recuperação via SMTP têm integração no código, mas estão indisponíveis sem credenciais e não foram exercitados com serviços reais. O teste confirma o estado Google indisponível. Não foram criados domínio, hospedagem ou conta em serviço externo.

## Layout e revisão visual

Capturas em `.impeccable/review/`: 360, 390, 768, 1024, 1440 e 1920 px. Sem rolagem horizontal nem imagens quebradas nessas larguras. Verificados enquadramentos, ordem mobile, alternância editorial desktop, contraste e leitura das seções.

A revisão independente encontrou duas sobreposições no tablet: coluna sobre a legenda e atalho flutuante sobre texto. Ambas foram corrigidas e classificadas como **resolved** em uma verificação posterior limitada a esses achados. O atalho agora só aparece quando sua área está livre de conteúdo e controles. Os contatos inline continuam disponíveis.

## Lighthouse móvel — referência da versão institucional anterior

Lighthouse 13.8.0, Chromium/Edge headless, prévia estática local da versão anterior, perfil móvel com limitação simulada. Valores de uma execução após o ajuste das fontes; não representam medição do portal autenticado nem do novo servidor:

| Indicador | Resultado |
|---|---:|
| Desempenho | 84/100 |
| Acessibilidade automatizada | 100/100 |
| Boas práticas | 100/100 |
| SEO | 66/100 |
| First Contentful Paint | 1,1 s |
| Largest Contentful Paint | 4,4 s |
| Total Blocking Time | 70 ms |
| Cumulative Layout Shift | 0 |

O SEO é afetado pelo bloqueio intencional da indexação. A prévia não possui domínio público nem sitemap de produção. O LCP móvel continua acima da meta de 2,5 s; requer revisão da mídia e da entrega na hospedagem final. Fontes locais com preload e fallback ajustado eliminaram o deslocamento observado inicialmente (CLS 0,131 → 0).

As metas de campo são LCP ≤ 2,5 s, INP ≤ 200 ms e CLS ≤ 0,1 no percentil 75. Uma execução local não comprova essas metas. TBT não é INP. Cache, compactação, rede, dispositivo e hospedagem final podem alterar os resultados.

## Limites da verificação

Não houve teste em Safari/Firefox, aparelho físico, leitor de tela real ou ambiente público. Axe e Lighthouse não certificam conformidade integral WCAG. Não foi validado o envio por aplicativo externo, nem disponibilidade de agenda, resposta da equipe ou processamento do formulário Wedy. A política pública precisa de dados operacionais do responsável e da hospedagem.

Não houve teste de carga, auditoria externa de segurança, restauração de backup em outra máquina ou operação com múltiplas instâncias. A aplicação atual é uma instalação local de texto e atualização periódica, sem anexos, áudio, chamadas ou notificações push. A hospedagem deve ter Node e armazenamento persistente; a exportação estática anterior não atende ao portal. Logo maior, fotos adicionais e escopo comercial de formaturas continuam pendentes.
