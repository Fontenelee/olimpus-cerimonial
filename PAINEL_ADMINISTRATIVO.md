# Painel administrativo da Olimpus

Consulte [Login e atendimento](LOGIN_E_ATENDIMENTO.md) para configurar o Google e [Cursos e pagamentos](CURSOS.md) para administrar o catálogo e conferir os pedidos.

Versão 2.4 de 22 de dezembro de 2026.

## Gerenciar cursos

Use **Testar cursos** no GitHub para conhecer o [painel de demonstração](https://fontenelee.github.io/olimpus-cerimonial/cursos-demonstracao/?admin=1). Na instalação completa, entre com a conta administradora em **Gerenciar cursos**. É lá que você publica aulas, monta pacotes, registra pagamentos particulares e libera o acesso de cada cliente. A conexão editorial do GitHub serve apenas para conteúdo público. Consulte o [guia de cursos](CURSOS.md).

**Abrir painel:** https://fontenelee.github.io/olimpus-cerimonial/admin/

**Site público:** https://fontenelee.github.io/olimpus-cerimonial/

**Projeto:** https://github.com/Fontenelee/olimpus-cerimonial

Guarde o endereço do painel nos favoritos. O site público e o perfil do cliente não exibem atalhos administrativos. No GitHub Pages, a tela de conexão pode ser aberta pelo endereço direto e a edição exige permissão do GitHub. Na instalação completa, entre em **Meu perfil** com a conta administradora e abra **Administrar site** no menu da equipe. O servidor verifica a função da conta antes de abrir o painel.

## Primeiro acesso

1. Entre na sua conta `Fontenelee` no GitHub.
2. Abra o painel e expanda **Como criar minha chave de acesso**. Clique em **Criar chave no GitHub**.
3. Use um **fine-grained personal access token**. Em **Resource owner**, selecione `Fontenelee`. Em **Repository access**, escolha **Only select repositories** e marque apenas `olimpus-cerimonial`.
4. Em **Repository permissions**, conceda **Contents: Read and write**. A leitura de metadados é incluída pelo GitHub. Não é necessário conceder acesso a outros repositórios nem permissão de administração da conta.
5. Escolha uma validade curta e clique em **Generate token**. Guarde a chave no seu gerenciador de senhas: o GitHub só a mostra na criação.
6. Cole a chave no campo do painel e clique em **Conectar e editar**.

A chave é enviada exclusivamente à API do GitHub e fica somente na memória da aba. Não é incluída no código, no site, nos ZIPs, no rascunho ou no armazenamento do navegador. Ao sair ou recarregar, conecte novamente. Não envie essa chave por chat. Se ela expirar, gere outra; o conteúdo do site permanece salvo.

Referência: [documentação de chaves do GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens).

## O que você pode editar

| Seção | Alterações disponíveis |
|---|---|
| Contatos | Nome, cidade, telefone, e-mail, WhatsApp, Instagram e formulário de proposta |
| Página inicial | Títulos e descrições principais, apresentação da cerimonialista, evento, créditos, casamentos, formaturas, rodapé e nomes do menu |
| Serviços e dúvidas | As três modalidades de assessoria, etapas do atendimento e perguntas frequentes |
| Fotos e logo | Envio ou endereço de logo, fotos principais e foto de formatura; descrição acessível e enquadramento |
| Páginas | Criar, editar, ocultar ou remover até 20 páginas adicionais com título, texto e imagem |
| Privacidade | Títulos, subtítulos e parágrafos da página de privacidade |
| Histórico | Consultar versões e recuperar conteúdo anterior como rascunho |

O painel edita conteúdo dentro do visual atual. Mudanças de estrutura, programação, integrações, senhas de clientes ou desenho do site continuam no código/portal apropriado. A administração do conteúdo usa sua permissão no GitHub; é diferente da administração da equipe no sistema de atendimento.

## Trocar telefone ou WhatsApp

Em **Contatos**, o telefone pode ser digitado com DDD e formatação. Ele aparece no rodapé como link para ligação.

Para WhatsApp, preencha **Número do WhatsApp** somente com números, incluindo país e DDD: por exemplo, `5561999999999` (número ilustrativo). Quando esse campo está preenchido, o painel usa `https://wa.me/NUMERO` nos contatos do site. Se ficar vazio, vale o **Link alternativo do WhatsApp**, incluindo o link comercial já existente. Nenhum número ilustrativo foi colocado no seu site público.

## Publicar

1. Faça as alterações nos campos desejados.
2. Use **Conferir conteúdo** para revisar os textos. As imagens escolhidas aparecem nos respectivos editores.
3. Clique em **Revisar e publicar**, confira as seções alteradas e confirme em **Publicar agora**.
4. O painel salva uma versão no GitHub e acompanha a publicação. **Conteúdo salvo** significa que o arquivo foi gravado; aguarde **Site publicado com sucesso** para abrir o site atualizado.

Uma publicação pode levar alguns minutos. O link **Acompanhar no GitHub** mostra o processamento. Se a publicação falhar, o site anterior continua no ar e o histórico mantém o conteúdo salvo. Nenhuma confirmação de sucesso é simulada.

Se o acompanhamento terminar sem uma confirmação, o painel mostra **Publicação ainda não confirmada**. Use **Verificar publicação novamente** ou consulte o GitHub. Um erro de validação ou gravação recebe foco na tela, mesmo quando você estiver no final de um formulário longo.

## Rascunhos, imagens e histórico

- Os rascunhos ficam neste navegador, quando há espaço disponível. Para guardar uma cópia independente, use **Baixar rascunho**; **Importar rascunho** recupera o arquivo. Não dependa do armazenamento do navegador como único backup.
- Imagens aceitas: JPG, PNG e WebP, até 8 MB por arquivo. O painel converte para WebP e limita a dimensão a 1800 px para reduzir o peso. Um limite adicional controla o tamanho final e o volume de imagens por publicação. PNGs com transparência mantêm o fundo transparente na conversão.
- Imagens e textos são enviados em um único commit. Imagens antigas permanecem no repositório para permitir recuperar versões; removê-las definitivamente exige cuidado com páginas e histórico que ainda as utilizam.
- Uma página nova começa oculta. Preencha seus campos e marque **Publicar página e mostrar no rodapé**. Seu endereço terá o formato `/paginas/nome-da-pagina/`. Alterar o endereço muda o link; ocultar ou remover uma página retira esse endereço na publicação seguinte.
- Texto de páginas é texto simples, com parágrafos separados por linha vazia. HTML não é executado.
- Em **Histórico**, **Recuperar versão** carrega a versão como rascunho. Confira e publique para restaurar. Isso cria uma versão nova, sem apagar o histórico anterior.
- Se alguém alterar o repositório enquanto você edita, o painel recusa sobrescrever a versão mais recente. Baixe seu rascunho, recarregue o conteúdo e reaplique as mudanças desejadas. Importar uma cópia antiga substitui o rascunho inteiro; revise para não desfazer mudanças de outra pessoa.

## Arquivos e outras hospedagens

O conteúdo fica em `src/content/site-data.json`. A lógica de leitura está em `src/content/site.ts`; imagens enviadas ficam em `public/uploads/`. O workflow do GitHub valida o conteúdo e publica a versão estática automaticamente.

O painel está configurado para `Fontenelee/olimpus-cerimonial`, branch `main`, e atualiza o GitHub Pages. Em uma hospedagem Node conectada ao repositório, configure o provedor para recompilar a cada push. Se usar FTP, as alterações no GitHub **não transferem arquivos ao FTP**: recompile `npm run build:pages` e envie a nova pasta de saída. Os ZIPs são cópias do momento da exportação; futuras alterações feitas pelo painel ficam no GitHub.

Cadastro de clientes, Google e chat continuam exigindo servidor Node e suas configurações. O painel de conteúdo funciona no Pages porque salva diretamente no GitHub autorizado.
