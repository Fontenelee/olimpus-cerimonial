---
name: Olimpus Cerimonial
description: Arquitetura de momentos, em preto, prata e branco editorial.
colors:
  dark: "#0b0b0d"
  surface: "#19191c"
  light: "#f5f3ef"
  silver: "#d4d2cf"
  ink: "#202023"
  muted: "#5c5b60"
  muted-dark: "#b8b6b2"
  line: "#d6d3cd"
  line-dark: "#353539"
  black: "#000"
  paper-section: "#eae7e1"
  field-border: "#929096"
  placeholder: "#6d6b70"
  focus: "#73737b"
  choice-focus: "#8f8f99"
  link-hover: "#717179"
  dark-hover: "#313135"
  error: "#a02531"
  success: "#365847"
  auth-glass: "rgb(27 29 32 / 80%)"
  auth-backdrop: "rgb(7 9 12 / 42%)"
  auth-border: "rgb(255 255 255 / 26%)"
  auth-fallback: "#24262b"
  auth-text: "#f8f6f1"
  auth-heading: "#fffdf8"
  auth-muted: "#c7c9ce"
  auth-field: "rgb(255 255 255 / 8%)"
  auth-field-border: "#898c94"
  auth-placeholder: "#bfc1c7"
  auth-button: "#eeece7"
  auth-button-ink: "#17191c"
  auth-error-bg: "#532a2a"
  auth-error-text: "#ffe2de"
  auth-success-bg: "#224431"
  auth-success-text: "#e4f5e9"
typography:
  auth-title:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "38px"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  auth-body:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.65
  auth-control:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.75
  display:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "clamp(44px, 5.2vw, 76px)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "clamp(36px, 3.8vw, 54px)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "29px"
    fontWeight: 500
    lineHeight: 1.05
  body:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 500
  caption:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    letterSpacing: "0.14em"
  button:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  auth-dialog: "20px"
  auth-dialog-mobile: "16px"
  auth-field: "7px"
  field: "5px"
  control: "6px"
  briefing: "8px"
spacing:
  auth-inset: "12px 40px 24px"
  auth-inset-mobile: "8px 24px 20px"
  auth-field-gap: "14px"
  field-inset: "12px"
  button-inset: "15px 23px"
  briefing-inset: "36px"
  field-gap: "22px"
  section: "clamp(64px, 8.3vw, 120px)"
  section-mobile: "68px"
components:
  auth-dialog:
    backgroundColor: "{colors.auth-glass}"
    textColor: "{colors.auth-text}"
    rounded: "{rounded.auth-dialog}"
    width: "min(520px, calc(100% - 40px))"
  auth-field:
    backgroundColor: "{colors.auth-field}"
    textColor: "{colors.auth-heading}"
    rounded: "{rounded.auth-field}"
    padding: "{spacing.field-inset}"
  auth-button:
    backgroundColor: "{colors.auth-button}"
    textColor: "{colors.auth-button-ink}"
    rounded: "{rounded.control}"
    padding: "12px 18px"
  auth-button-hover:
    backgroundColor: "{colors.auth-heading}"
    textColor: "{colors.auth-button-ink}"
  button-primary:
    backgroundColor: "{colors.light}"
    textColor: "{colors.dark}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "{spacing.button-inset}"
  button-primary-hover:
    backgroundColor: "{colors.silver}"
    textColor: "{colors.dark}"
  button-dark:
    backgroundColor: "{colors.dark}"
    textColor: "{colors.light}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "{spacing.button-inset}"
  button-dark-hover:
    backgroundColor: "{colors.dark-hover}"
    textColor: "{colors.light}"
  field:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "{spacing.field-inset}"
    width: "100%"
  briefing:
    backgroundColor: "{colors.light}"
    rounded: "{rounded.briefing}"
    padding: "{spacing.briefing-inset}"
  stage-choice-selected:
    backgroundColor: "{colors.silver}"
    textColor: "{colors.dark}"
    rounded: "{rounded.control}"
    padding: "10px 18px"
---

# Design System: Olimpus Cerimonial

## Overview

**Creative North Star: "Arquitetura de momentos"**

Monocromia, espaço editorial, serifas, prata acetinada e fotografias em cores naturais definem o sistema. A identidade preserva a logo original e apresenta o cerimonial com serenidade e cuidado, deixando as imagens reais conduzir a emoção.

A profundidade vem da alternância tonal, das linhas finas e da escultura prateada. A interface permanece legível e utilizável quando efeitos e movimento não estão disponíveis. Esta documentação registra a direção já estabelecida em DIRECTION.md e a implementação de src/app/globals.css e src/components; não introduz uma nova identidade.

Por pedido explícito do usuário, o acesso ganhou uma extensão localizada de vidro escuro/prateado e a logo exibida perdeu o fundo preto. O material do popup está em src/app/auth-glass.css e nos componentes AuthFrame, AuthPopup e AuthPanel; esta exceção não redefine as superfícies editoriais nem o painel de conversas.

**Key Characteristics:**

- Monocromia com prata acetinada.
- Serifas expressivas e texto funcional em Manrope.
- Fotografias reais com proporções preservadas.
- Superfícies planas, linhas finas e espaço editorial.
- Movimento discreto com alternativa estática.

## Colors

A paleta combina preto profundo, branco aquecido e prata; cores semânticas ficam restritas às respostas da interface.

### Primary

- **Prata acetinada — silver:** ênfase em itálico, seleção, controles escolhidos sobre fundo escuro e material da coluna.
- **Preto profundo — dark:** hero, blocos escuros e botões em superfícies claras.

### Neutral

- **Branco editorial — light:** página, formulários e CTA claro.
- **Tinta — ink:** leitura em superfícies claras.
- **Cinza de leitura — muted / muted-dark:** texto secundário em fundos claros / escuros.
- **Linhas — line / line-dark:** divisores claros / escuros, sem elevação artificial.
- **Papel de seção — paper-section:** blocos de eventos, processo e contato.
- **Preto absoluto — black:** cabeçalho e rodapé, em continuidade com a logo.
- **surface:** variável disponível na raiz; não é atualmente aplicada a uma superfície de componente.

Os tokens field-border, placeholder, focus e choice-focus sustentam estados de formulário. error e success são feedback funcional, não acentos promocionais. O código mantém tons locais de papel em ilustrações e molduras; não se trata de uma nova paleta de marca.

Os tokens auth-* de cor pertencem apenas ao acesso: auth-glass e auth-backdrop separam janela e página; auth-border define a borda translúcida; auth-fallback mantém leitura sem desfoque. auth-text, auth-heading e auth-muted formam a hierarquia clara; auth-field, auth-field-border e auth-placeholder sustentam os campos; auth-button e auth-button-ink definem a ação principal. Os pares auth-error-* e auth-success-* são respostas funcionais dentro do vidro.

## Typography

**Display Font:** Cormorant Garamond, com Georgia e serif como fallbacks CSS.
**Body Font:** Manrope, com Arial e sans-serif como fallbacks CSS.

Os arquivos WOFF2 são locais, carregados em src/app/layout.tsx por next/font/local com display swap. Cormorant Garamond dispõe de peso 500 normal e itálico; Manrope de 400, 500 e 600 normal. O ajuste de métricas usa Times New Roman para Cormorant e Arial para Manrope. Não especificar pesos de arquivo inexistentes.

A serifada cria expressão e pausas; Manrope sustenta navegação, descrições e formulários. Os títulos usam text-wrap: balance; parágrafos usam text-wrap: pretty.

### Hierarchy

- **Display:** título principal com a escala do frontmatter; ênfase itálica no mesmo peso. No tablet, clamp(44px, 5.7vw, 64px); no mobile, clamp(44px, 10.3vw, 64px), entrelinha 1.02; a partir de 1600px, 76px.
- **Headline:** títulos de seção; no mobile o editorial usa 40px, eventos 45px, contato 42px e introdução do processo 41px.
- **Title:** base de subtítulos; serviços usam 31px no desktop e 30px no mobile; menu mobile usa 34px/1.2.
- **Body:** base definida no frontmatter. Descrições editoriais e de contato terminam a cascata em 16px, inclusive no mobile. Editorial tem entrelinha 1.9 (1.85 no mobile) e largura máxima 55ch; contato, 44ch. Descrição do hero usa entrelinha 1.8 e 400px de largura máxima, passando a 45ch no mobile.
- **Label:** rótulos de campos. Legendas de seção são maiúsculas; etiqueta do hero usa 11px com tracking 0.15em, passando a 9px e 0.1em no mobile.
- **Notas em itálico:** Cormorant 500, 28px/1.25, reduzindo para 26px no mobile.

No popup de acesso, auth-title mantém a serifa e auth-body usa Manrope; os campos usam auth-control. Até 600px, o título passa a 34px e os campos a 16px. Rótulos permanecem em 12px/500. A troca entre login, cadastro e recuperação preserva essa hierarquia, sem introduzir uma família tipográfica.

## Layout

O contêiner principal usa width: min(1280px, calc(100% - 112px)), centralizado. Até 1099px a largura passa a calc(100% - 64px); até 767px, calc(100% - 40px). O cabeçalho tem contêiner próprio de no máximo 1360px e altura de 90px, 80px no tablet e 76px no mobile. Âncoras descontam a altura do cabeçalho mais 24px.

O espaçamento vertical de seção é fluido conforme o frontmatter e usa 68px no mobile. O editorial alterna colunas 1.2fr/1fr e 1fr/1.2fr, com gap clamp(48px, 7.4vw, 110px). Até 1099px, ambas ficam em 1fr/1fr com gap 40px. Até 767px, a composição fica vertical, imagem primeiro e texto depois, gap 36px. O hero tem razão 1.12fr/1fr e gap clamp(40px, 5vw, 80px), reduzido a 32px no tablet; no mobile vira coluna com gap 30px.

Serviços usam três colunas de minmax(0, 1fr), transformadas em lista até 1099px. Processo usa três colunas e se empilha até 767px. Contato usa 0.85fr/1.15fr e se empilha no mobile. Linhas de campos passam de duas colunas para uma até 1099px. Colunas de conteúdo têm min-width: 0 e overflow-wrap: anywhere para acomodar texto longo.

Breakpoints observados: max-width 767px; min-width 768px combinado com max-width 1099px; max-width 1099px; min-width 1100px para navegação/Three.js; min-width 1600px para hero amplo. Não há breakpoint de 640px.

O acesso usa janela centralizada com a largura do componente auth-dialog, altura máxima calc(100dvh - 40px), rolagem interna e overscroll contido. O conteúdo aplica auth-inset; os campos têm gap auth-field-gap. Até 600px, largura e altura máxima descontam 24px da viewport, o conteúdo aplica auth-inset-mobile e os pares de campos ficam em uma coluna. A marca mede 96px, reduzindo a 82px. Esse breakpoint é exclusivo da extensão de acesso; não substitui os breakpoints editoriais acima.

## Elevation & Depth

Não há box-shadow no CSS. A separação usa superfícies tonais, divisores de 1px e molduras editoriais. O painel do briefing se destaca pelo branco e por cantos discretos sobre o papel de seção. O diálogo mobile usa backdrop preto translúcido (#000a); o cabeçalho sticky tem z-index 30, o contato flutuante 20 e o link de salto 100. A profundidade metálica pertence à escultura, não aos controles.

A exceção de acesso usa backdrop-filter blur(28px) saturate(125%) na janela e blur(7px) no backdrop, sem box-shadow. A borda translúcida tem 1px; quando backdrop-filter não é suportado, auth-fallback torna o fundo opaco. A entrada dura 220ms com cubic-bezier(0.16, 1, 0.3, 1), passando de opacity 0.7 e translateY(12px) ao estado final; reduced motion elimina essa animação.

## Shapes

Imagens e blocos editoriais conservam cantos retos. Campos usam o raio field; botões, opções de etapa e contato flutuante usam control; somente o painel de briefing usa briefing. Os controles não são pílulas. Fotografias verticais usam proporção 3/4 e object-fit: contain; o brinde usa 4/3. A ilustração de formatura usa duas elipses finas inclinadas e uma linha vertical, sem simular um evento real.

Somente o acesso usa os raios auth-dialog, auth-dialog-mobile e auth-field. O fechar é um botão circular de 44px, transparente, com hover branco a 12%; sua forma não altera os botões editoriais existentes.

## Components

### Popup de acesso em vidro

Extensão expressamente solicitada, restrita a autenticação. O dialog nativo é aberto por showModal, recebe nome pelo título e torna o restante da página inerte. Login, cadastro e recuperação trocam dentro da janela; a cada troca, a rolagem volta ao início e o título recebe foco programático. Esse título não exibe contorno; controles de teclado mantêm contorno light de 2px e offset 4px.

O botão fechar, Escape e clique fora do retângulo fecham o popup. No site, o foco retorna ao link que abriu a janela; quando esse link não está visível, retorna ao primeiro controle visível entre menu e acesso. Nas URLs diretas, fechar leva à página inicial. Links modificados ou abertos em nova aba preservam a navegação normal; falha ao buscar as opções de autenticação usa a URL direta. Nessas URLs, a mesma janela aparece sobre a fotografia real de Gustavo e Rafa, com crédito @fotosrapha_.

A ação principal usa auth-button e hover auth-button-hover, altura mínima 46px e Manrope 13px/600. Campos usam auth-field, borda auth-field-border e altura mínima 46px. A opção Google tem fundo branco a 6%, borda #8e9197 e altura mínima 48px; desabilitada mantém opacidade 0.55. Serviços indisponíveis continuam explicitamente indisponíveis. Erros e confirmações usam os pares semânticos do acesso. O estado de autofill mantém texto e cursor ink.

### Logo transparente

A arte original continua preservada em assets/brand/olimpus-logo-original.webp. A remoção do fundo foi uma edição por image_gen integrada, solicitada pelo usuário; o PNG derivado com transparência real está em assets/brand/olimpus-logo-transparent.png e o prompt exato e a origem estão em assets/brand/olimpus-logo-transparent.prompt.txt. A versão de entrega de 300px, public/brand/olimpus-logo-transparent.webp, é a marca exibida no site e no popup, com object-fit contain. A derivação remove o fundo preto e preserva a composição da coluna e lettering prateados; não redefine a identidade. Não reintroduzir placa preta na imagem derivada.

### Buttons

CTA sólido, discreto e legível. A base tem min-height 54px, gap 28px e os tokens do frontmatter. O CTA claro ganha fundo silver no hover; o escuro usa dark-hover. A variante outline é transparente com borda #6e6c70. No hero mobile, botões usam 12px, padding 14px 20px e min-height 50px; navegação do formulário usa min-height 48px.

Botões e links têm transição de cor, fundo e borda (0.2s, ease padrão CSS). Botões recebem brightness(0.93) no hover. Desabilitados usam opacidade 0.55 e cursor not-allowed. O foco visível global tem contorno de 2px e offset 5px. Links de texto usam borda inferior, min-height 44px e gap que passa de 18px para 22px no hover.

### Chips

Escolhas são radios nativos visualmente personalizados. Etapas do casamento usam padding 10px 18px e altura mínima 45px; selecionadas recebem prata sobre escuro. Tipo de evento usa raio field, altura mínima 47px, padding 10px 6px, e seleção ink sobre light. O foco do radio é transferido ao rótulo visual com contorno choice-focus de 2px e offset 5px.

### Cards / Containers

Serviços são colunas editoriais separadas por linhas, não cartões elevados. O briefing é um painel com padding 36px, reduzido a 25px no tablet e 24px 20px no mobile. O progresso tem três segmentos de borda superior de 2px; o atual troca line por ink. A FAQ usa details/summary nativos, divisores finos e um sinal de mais que vira menos quando aberto.

### Inputs / Fields

Campos transparentes com borda de 1px, tokens de raio/padding e altura mínima 47px. Texto em 14px, passando a 16px até 767px; textarea mantém resize vertical. Placeholder opaco com cor própria. Erros aparecem em texto de 11px e aplicam a mesma cor à borda via aria-invalid. Feedback de conclusão usa success. O foco usa o contorno global. O resumo tem superfície local #ebe8e2, borda #aaa7a1 e preserva quebras de linha.

### Navigation

Cabeçalho preto sticky com logo original, navegação em Manrope 13px e indicador ativo de 18px por 1px. Até 1099px, navegação abre em dialog de altura 100dvh e largura min(100%, 480px), com links serifados. Há retorno de foco, fechamento por Escape e bloqueio de rolagem enquanto aberto. Uma navegação noscript mantém acesso às seções sem JavaScript.

O atalho de contato tem 48px por 48px em todas as larguras, ícone de 22px, padding 12px e área segura do dispositivo. O componente o oculta quando ocupar conteúdo ou houver diálogo aberto; no mobile também quando o contato contém foco.

### Coluna prateada

A assinatura usa Three.js por @react-three/fiber em src/components/ColumnScene.tsx. A geometria combina fuste cilíndrico (raios 0.53/0.57, altura 2.65, 64 segmentos), 20 caneluras cilíndricas e dois capitéis circulares com anéis toroidais. O grupo inclina -0.22 rad em Z. Material metálico usa metalness de 0.7–0.78 e roughness de 0.27–0.34, com corpo #a4a4a6, caneluras silver e capitéis #c9c7c4. A câmera está em [3.1, 1.3, 5], fov 35; DPR limitado a [1, 1.4].

O componente carrega após 1800ms apenas com largura mínima 1100px, prefers-reduced-motion: no-preference, WebGL2 disponível e sem saveData. O canvas usa frameloop demand; o ponteiro altera X/Y discretamente (fatores 0.07/0.14), sem animação contínua. Não atualiza quando oculto ou fora da área visível. Erro de renderização ou perda de contexto retorna à imagem /images/column-static.webp.

No desktop a área decorativa mede 210px por 252px; entre 768px e 1099px, 100px por 120px. No mobile essa instância é ocultada e uma imagem estática independente de 72px por 86px fica junto às ações, com 74px reservados na largura das ações. A escultura é aria-hidden e não captura eventos de ponteiro. O arquivo estático mantém a assinatura quando a renderização 3D não é usada.

prefers-reduced-motion: reduce desativa animações, transições e rolagem suave. Conteúdo, navegação e contato não dependem da cena.

## Do's and Don'ts

### Do:

- **Do** preservar a logo original e a paleta preta, prata e branca.
- **Do** usar somente os pesos locais de Cormorant Garamond e Manrope disponíveis.
- **Do** manter fotografias reais, créditos e proporções sem distorção.
- **Do** preservar foco visível, teclado e alternativa estática à escultura.
- **Do** manter imagens antes do texto nos blocos editoriais mobile.

### Don't:

- **Don't** substituir fotos do portfólio por eventos gerados ou fictícios.
- **Don't** aplicar sombras aos controles ou transformar listas editoriais em cartões elevados sem uma revisão explícita da direção.
- **Don't** colocar a escultura ou o contato flutuante sobre rostos, texto ou controles.
- **Don't** tornar movimento ou WebGL necessários à leitura e à navegação.
