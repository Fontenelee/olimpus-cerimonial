# Validação de design — administração de conteúdo

11 de dezembro de 2026. Escopo: extensão Operate de `/admin/` no mundo visual existente da Olimpus. Resultado: compatível com a identidade estabelecida, com escala funcional própria de edição. Não houve redesign nem alteração de `DESIGN.md` ou `.impeccable/design.json`.

## Base e evidência

Leitura de `ADMIN_BRIEF.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `src/components/admin/SiteAdmin.tsx`, `src/app/admin/admin.css`, `PAINEL_ADMINISTRATIVO.md` e referência Impeccable `document.md`. Inspeção visual de `.impeccable/review/admin/contatos-desktop.png`, `contatos-mobile.png` e `revisao-mobile.png`; consulta ao detector em `detector.json` no mesmo diretório. As capturas mostram uma conta de teste e estados de interface: não comprovam, por si só, uma gravação autenticada em produção ou conformidade integral WCAG.

## Continuidade visual

- Superfície `--light`, tinta `--ink`, preto `--dark`, linhas `--line`, texto secundário `--muted` e papel da navegação mantêm a monocromia existente. O cabeçalho reaproveita a derivada transparente da logo, sem criar imagem ou identidade nova.
- Manrope e pesos disponíveis 400/500/600 sustentam formulários e ações. Títulos operacionais em sans serif tornam a hierarquia compacta; a expressão editorial em Cormorant continua pertencendo ao site público.
- Campos com raio de 5 px, botões de 6 px, bordas de 1 px e superfícies planas preservam a linguagem de controles. Não há sombra ou vidro no painel. O backdrop do diálogo de revisão escurece o fundo sem introduzir o material de autenticação.
- O desktop apresenta navegação lateral, seção Contatos, ajuda junto aos campos e barra fixa de revisão/publicação. No mobile de 390 px, os campos empilham e a navegação vira uma faixa horizontal rolável; o diálogo de revisão cabe na largura da captura. A captura longa registra a barra fixa na posição da viewport usada, não no fim de todo o documento.

## Variantes locais e detector

O detector contém 12 ocorrências, todas `advisory`: seis de tamanho tipográfico e seis de cor, incluindo valores repetidos. São variantes locais da superfície administrativa, documentadas aqui; não justificam substituir os tokens normativos ou regenerar o sidecar do sistema editorial.

| Variante | Aplicação e compatibilidade |
|---|---|
| 28 / 20 / 17 px | Títulos h1/h2/h3 compactos do editor, com Manrope 600 e entrelinha 1,3. Adequados à leitura de formulários e comparação entre campos no modo Operate. |
| 24 / 19 px | Títulos h1/h2 no mobile; preservam hierarquia e liberam espaço útil em 390 px. |
| 28 px repetido | Título da conexão em mobile; no desktop essa apresentação usa 36 px. |
| `#858388` | Borda de botão no cabeçalho escuro, variação neutra de controle. |
| `#f8e9e7`, `#8e2430`, `#c79d9f` | Fundo, texto e borda de erro/ação destrutiva; vermelho funcional restrito ao feedback, sem acento promocional. |

A escala de apoio usa corpo de 15 px, ajuda de 13 px e rótulos de status de 12–14 px. Ações têm altura mínima de 44 px; campos, 46 px. Breakpoints locais de 1000 e 700 px atendem à navegação e aos formulários do painel e não substituem os breakpoints editoriais documentados.

## Operação e acessibilidade observáveis

O componente usa labels ligados por `htmlFor`, controles nativos, link para pular ao editor, navegação nomeada e `aria-current`. Erros recebem `role="alert"`; avisos e publicação, `role="status"`. A revisão é um `dialog` modal nomeado, com retorno de foco ao acionador. O CSS fornece foco de 3 px com offset de 3 px, também nos uploads, e alternativa sem transições em redução de movimento. As capturas mostram o contorno de foco em campo e diálogo.

O resumo informa seções alteradas e exige a ação Publicar agora. O texto distingue rascunho, commit salvo e publicação concluída; após nova edição, a confirmação anterior é explicitamente identificada como versão anterior. Recarregar, importar, recuperar histórico e remover conteúdo exibem confirmação quando substituem ou descartam o rascunho. Token de conexão e rascunho têm estados separados; o token não integra o objeto persistido ou exportado pelo componente.

## Limites e coerência do produto

O painel oferece edição ampla do conteúdo dentro da estrutura existente: as três modalidades de serviço são editáveis; páginas adicionais usam texto simples e imagem. Ele não é um editor livre de layout. A exportação de rascunho JSON no painel não deve ser confundida com o pacote estático/ZIP de hospedagem. GitHub Pages publica site e painel; cadastro e chat continuam dependentes do serviço Node/SQLite.

`PRODUCT.md` foi atualizado para refletir essa separação e o painel on-line escolhido pelo usuário. O manual distingue conferir textos de conferir as imagens nos respectivos editores. A divergência de microcopy identificada em Conferir conteúdo foi corrigida e a alteração foi confirmada no componente: “Esta é uma revisão dos textos do rascunho. Confira as imagens nos respectivos editores.” A instrução agora corresponde ao conteúdo apresentado nessa área.

## Preservação do sistema

Esta validação registra a extensão sem reescrever o sistema vigente. Hashes SHA-256 dos arquivos preservados na revisão:

- `DESIGN.md`: `4F04F9C8F78872014E0E9C0550F727835C1247AACD49138F86DB9D4739855AF0`.
- `.impeccable/design.json`: `CAF3BC2FD263C9F8C16863F1CEFA9A00E0A9BEF515F1436A78E793C534177B88`.

Nenhum raster foi criado, transformado ou introduzido nesta etapa documental. A proveniência da logo permanece no sistema vigente; imagens enviadas posteriormente pela proprietária são conteúdo editorial sob sua responsabilidade de autoria e crédito.
