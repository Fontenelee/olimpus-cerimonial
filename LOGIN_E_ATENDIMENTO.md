# Configuração do login e atendimento

## Meu perfil

Em **Meu perfil**, o cliente entra ou cria sua conta. Após completar o cadastro, pode preencher os nomes de exibição, uma foto para cada pessoa e a história do casal. Os dados do cônjuge são opcionais. Use apenas imagens autorizadas em JPG, PNG ou WebP de até 10 MB cada. Clique no círculo para trocar a imagem ou em **Remover foto** para retirá-la. Finalize em **Salvar perfil**.

Os nomes de exibição, as fotos e a história ficam no perfil da própria conta. O nome do cadastro continua o mesmo. Tipo de evento, data, cidade e previsão de convidados também aparecem em **Sobre o evento** na conversa com a equipe. Conversas, cursos e pagamentos ficam acessíveis a partir do perfil.

A equipe entra pelo mesmo menu e segue para o atendimento. Apenas administradores acessam o editor local do site, a gestão de cursos e o gerenciamento da equipe. Em **Meu perfil** no GitHub Pages, a prévia usa dados fictícios e não salva alterações ao sair da página.

## Ativar o Google no computador

O site do GitHub Pages abre uma demonstração. O login e o cadastro pelo Google funcionam no projeto completo com o servidor e credenciais próprias da Olimpus. A chave do GitHub edita o conteúdo do site e não participa do login dos clientes.

1. Acesse [Clientes no Google Cloud](https://console.cloud.google.com/auth/clients) com a conta que administrará a Olimpus. Selecione ou crie o projeto. Configure o nome, o e-mail de suporte e o público do aplicativo. Durante os testes, inclua as contas que vão experimentar o acesso.
2. Crie um cliente OAuth do tipo **Aplicativo da Web**. Para o teste local, use a origem `http://127.0.0.1:3000` e o endereço de redirecionamento autorizado exato `http://127.0.0.1:3000/api/auth/callback/google`. Evite alternar entre localhost e 127.0.0.1.
3. Salve e baixe o arquivo JSON do cliente. Guarde-o fora do projeto, da pasta de exportação e do GitHub. Não envie o arquivo nem as chaves no chat.
4. Na pasta do projeto completo, com a instalação local já preparada, execute `node scripts/google-local.mjs "CAMINHO_COMPLETO_DO_ARQUIVO.json"`. Substitua o caminho pelo local do arquivo baixado. O utilitário confere o endereço de retorno e grava as duas credenciais apenas no arquivo privado .env.local. Ele preserva as chaves do banco e das sessões. Sem informar um caminho, o utilitário mostra o endereço de retorno esperado.
5. Reinicie o servidor local. Abra [Entrar](http://127.0.0.1:3000/entrar?destino=cursos) e escolha **Continuar com Google**. No primeiro acesso, complete os dados e aceite o aviso de privacidade. A biblioteca abrirá em seguida. Saia e entre novamente para verificar o acesso à mesma conta. Se já tiver uma conta com senha para esse e-mail, use a senha. A plataforma não mescla contas automaticamente.

## Ativar o acesso no site publicado

Instale o pacote completo em um servidor HTTPS com dados persistentes, conforme o guia de hospedagem. Crie um cliente Web de produção no Google Cloud e autorize a origem do portal seguida de `/api/auth/callback/google`. Configure `BETTER_AUTH_URL` com a origem e defina `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` nas variáveis privadas da hospedagem. Reinicie o serviço e valide o acesso antes da divulgação.

Se o site público continuar no GitHub Pages, coloque somente a origem HTTPS pública do portal no arquivo `src/content/portal.json`, no campo `origin`, sem barra final. Depois da publicação, o botão **Meu perfil** oferecerá acesso ao portal hospedado. O arquivo vazio mantém a demonstração. Nunca coloque uma chave nesse arquivo.

O teste local automatizado usa credenciais fictícias. Ele verifica o início do login e do cadastro, o endereço para onde o Google devolve o usuário, o cancelamento e a conclusão de um perfil incompleto. A autorização de uma conta real precisa ser validada com as credenciais do projeto.

Consulte os guias oficiais do [Google](https://developers.google.com/identity/protocols/oauth2/web-server) e do [Better Auth](https://better-auth.com/docs/authentication/google).

## E-mail

Configure um serviço SMTP próprio e remetente autorizado nos campos abaixo de `.env.local`:

```dotenv
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
```

A porta 465 usa TLS desde a conexão; 587 usa a negociação do transporte. Não exponha segredos no código ou em variáveis `NEXT_PUBLIC_*`. Reinicie o servidor e teste entrega/expiração dos links com uma caixa controlada antes de oferecer recuperação. O reset de senha revoga sessões anteriores.

`OLIMPUS_LOCAL_MODE=true`, com origem local, dispensa confirmação de e-mail. Fora desse modo o cadastro exige confirmação, portanto SMTP deve estar funcional. Sem SMTP, a interface informa a indisponibilidade da recuperação. Referência: [E-mail e senha no Better Auth](https://better-auth.com/docs/authentication/email-password).

## Dados, backup e restauração

Mensagens salvas persistem em `data/olimpus.sqlite`. Rascunhos ainda não enviados são perdidos ao fechar/recarregar a página. O computador e o servidor precisam estar ligados. O servidor escuta só em `127.0.0.1`; uso remoto depende de hospedagem.

Pare o servidor antes de copiar a pasta `data/` completa, incluindo eventuais arquivos auxiliares WAL/SHM, ou use backup consistente do SQLite. Preserve `.env.local` em armazenamento protegido separado do ZIP de código. Perder `OLIMPUS_DATA_KEY` impede recuperar CPFs cifrados e muda o índice de unicidade. Não troque a chave numa instalação em uso sem migração. `configurar:local` preserva a configuração existente.

Para restaurar localmente, instale as dependências, restaure banco e as mesmas chaves, compile e inicie. Verifique o acesso com contas autorizadas. Não há contas padrão. É possível testar duas pessoas usando uma janela anônima para cliente e a janela principal para a administração.

Senhas têm hash pelo Better Auth. CPF usa AES-256-GCM e índice HMAC; o portal retorna apenas a máscara. Isso não cifra todo o banco: nome, e-mail, telefone, dados do evento e mensagens ficam disponíveis aos perfis autorizados. Não existe criptografia ponta a ponta das conversas.

## Preparação para hospedagem

Será necessário configurar origem HTTPS oficial, cookies seguros, SMTP, armazenamento persistente e backups. Desative `OLIMPUS_LOCAL_MODE` e migre de forma segura a conta administradora criada localmente. O script de prévia foi preparado para loopback; a hospedagem terá processo e rede próprios. Não publicar como arquivos estáticos.

O limite de autenticação usa contador compartilhado sem cabeçalho de IP confiável. Defina `TRUSTED_IP_HEADER` somente quando um proxy sob seu controle sobrescrever esse cabeçalho; aceitar valores arbitrários do cliente permitiria contornar o limite. Envio de mensagens também tem limite por usuário/rota. Referência: [limites no Better Auth](https://better-auth.com/docs/concepts/rate-limit).

Não estão incluídos: anexos/áudio, chamadas, push, edição/exclusão de conta pelo usuário, exportação de dados e retenção automática. Solicitações de dados exigem procedimento administrativo antes da publicação. Não houve teste de carga, múltiplas instâncias, Safari/Firefox, aparelho físico ou serviço externo. O dimensionamento público permanece pendente.

Ao preparar um servidor próprio com arquivo `.env.production`, o comando `node scripts/google-local.mjs --servidor` mostra o retorno HTTPS esperado. Depois de registrar esse retorno, execute o mesmo comando seguido do caminho do JSON de produção guardado fora do projeto. O utilitário confere o retorno antes de gravar os dados. Não envie o JSON nem os arquivos privados ao GitHub.
