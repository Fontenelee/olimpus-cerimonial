# Configuração do login e atendimento

## Google

Preencha `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` em `.env.local` com credenciais OAuth de aplicação web da sua conta Google Cloud. Configure consentimento e usuários de teste enquanto o aplicativo estiver em testes. O redirecionamento é a origem de `BETTER_AUTH_URL` seguida de `/api/auth/callback/google`, por exemplo `http://127.0.0.1:3000/api/auth/callback/google` para a prévia, se aceita na configuração do seu projeto. Use a mesma origem no navegador; `localhost` e `127.0.0.1` são origens distintas. Reinicie o servidor após alterar as credenciais.

Após autenticar com Google, a pessoa completa CPF e telefone antes de conversar. Não há vinculação automática com conta de senha de mesmo e-mail. O fluxo Google real está pendente de configuração e teste. Referência: [Google no Better Auth](https://better-auth.com/docs/authentication/google).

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
