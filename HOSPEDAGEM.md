# Hospedar o Olimpus

Consulte [Login e atendimento](LOGIN_E_ATENDIMENTO.md) para configurar o Google e [Cursos e pagamentos](CURSOS.md) para administrar o catálogo e conferir os pedidos.

Atualização 2.4 de 22 de dezembro de 2026. Veja [Cursos e pagamentos](CURSOS.md) e [Painel administrativo](PAINEL_ADMINISTRATIVO.md). A área de cursos usa o login do portal. A [demonstração no GitHub](https://fontenelee.github.io/olimpus-cerimonial/cursos-demonstracao/) usa dados fictícios.

O painel edita conteúdo, fotos, contatos e páginas por conexão autorizada ao GitHub. Funciona no GitHub Pages; login/chat dos clientes continuam dependendo de Node. Os ZIPs entregues são cópias desta versão. Depois de editar pelo painel, obtenha a versão atualizada no repositório antes de gerar novas cópias para outra hospedagem.

## Escolha do pacote

| Pacote | Destino | Login e chat |
|---|---|---|
| `olimpus-hospedagem-completa.zip` | Hospedagem Node.js 24, VPS ou Docker com disco persistente | Implementados; precisam de domínio, segredos e SMTP configurados |
| `olimpus-github.zip` | Repositório GitHub com código completo e workflow de Pages | O repositório guarda tudo; Pages publica o site, o editor de conteúdo e a demonstração de cursos |
| `olimpus-estatico-ftp.zip` | Hospedagem comum/FTP na raiz do domínio | Não disponíveis; contatos externos e briefing funcionam |

O ZIP contém código, fotos, logo transparente, fontes, documentação e scripts. Dependências são restauradas com `npm ci`; não se envia `node_modules` de Windows para Linux. Bancos, senhas, arquivos `.env` reais e dados de teste estão excluídos. Faça uma cópia separada e protegida do banco e das mídias antes de migrar.

## Hospedagem completa com Node.js

Requisitos: Node.js 24, npm, HTTPS no domínio, processo Node contínuo, diretório persistente gravável e serviço SMTP. Hospedagem somente PHP/arquivos estáticos não executa o sistema completo. Use uma única instância com este SQLite; não coloque o banco em armazenamento temporário de funções serverless.

1. Extraia o ZIP. A pasta que contém `package.json` é a raiz da aplicação.
2. No terminal dessa pasta, instale e gere a configuração:

```sh
npm ci
npm run configurar:producao -- https://seu-dominio.com
```

3. Edite `.env.production` no servidor. Preencha SMTP e adicione `NEXT_PUBLIC_SITE_URL=https://seu-dominio.com`. O script já cria `BETTER_AUTH_SECRET` e `OLIMPUS_DATA_KEY` aleatórios, sem exibi-los. Preserve as chaves e faça backup; nunca as envie ao GitHub.
4. Defina `OLIMPUS_DATA_DIR` como o diretório persistente. Mantenha `OLIMPUS_LOCAL_MODE=false`.
5. Compile e inicie:

```sh
npm run build
npm start
```

Configuração usual no painel da hospedagem: versão Node `24`; instalação `npm ci`; build `npm run build`; inicialização `npm start`; porta interna `3000` ou valor de `PORT`. O servidor escuta em `0.0.0.0` por padrão. Configure HTTPS e encaminhamento para essa porta no provedor. `npm run preview` continua sendo exclusivamente a prévia local.

O painel pode fornecer variáveis de ambiente em vez de um arquivo. Consulte `.env.production.example`. Não reutilize `.env.local` da prévia no servidor público. Se for migrar um banco em uso no futuro, restaure suas chaves existentes em vez de gerar outras.

## Primeira conta administradora

Com SMTP funcionando, cadastre sua conta em `/cadastro`, confirme o e-mail e complete os dados. Depois, no terminal privado do servidor:

```sh
npm run criar:admin -- --email seu-email@exemplo.com
```

O comando promove apenas uma conta existente, verificada e completa, recusa uma segunda configuração inicial e revoga suas sessões para exigir novo login. Nunca abre uma configuração administrativa pública. A rota `/configurar-equipe` permanece restrita à instalação local.

## Docker / VPS

Alternativa aos comandos de servidor direto:

```sh
npm run configurar:producao -- https://seu-dominio.com
# Preencha SMTP e NEXT_PUBLIC_SITE_URL em .env.production antes do build.
docker compose --env-file .env.production up -d --build
docker compose exec olimpus node scripts/create-admin.mjs --email seu-email@exemplo.com
```

O segundo comando administrativo só deve ser usado depois de cadastrar/verificar sua conta. O Compose publica `127.0.0.1:3000` no host para receber tráfego de um proxy HTTPS e preserva o banco no volume `olimpus-data`. Não remova esse volume ao atualizar. O contêiner executa como usuário sem privilégios de root. Docker não estava instalado nesta máquina, portanto o build da imagem não foi executado aqui; os arquivos foram preparados, e o servidor Node foi testado separadamente.

## Google e recuperação

Preencha `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` se quiser Google. Cadastre o callback `https://seu-dominio.com/api/auth/callback/google` na configuração OAuth. SMTP envia confirmação e recuperação de senha. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` e `SMTP_FROM`, reinicie e teste com sua caixa. O código está pronto; credenciais e entrega externa não fazem parte do ZIP e não foram testadas em uma conta real.

## GitHub: guardar tudo e publicar o institucional

Extraia `olimpus-github.zip`. Crie um repositório vazio e envie **o conteúdo da pasta que contém package.json**, incluindo `.github` e `.gitignore`. Não envie o ZIP como único arquivo.

Pelo GitHub Desktop, adicione essa pasta como repositório local, faça o commit e use Publish repository. Ou, no terminal, após substituir o endereço abaixo pelo seu:

```sh
git init -b main
git add .
git commit -m "Adicionar site Olimpus"
git remote add origin https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
git push -u origin main
```

Para publicar no **GitHub Pages**:

1. Abra o repositório → **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Em **Actions**, abra “Publicar site institucional no GitHub Pages” e execute **Run workflow** na `main`, ou faça um novo push.
4. O endereço aparece no resultado do deploy e em Settings → Pages.

O workflow detecta automaticamente o caminho do repositório, valida o conteúdo, compila o institucional e o painel, inclui `.nojekyll` e publica apenas `dist-pages`. Não publica servidor, banco ou APIs privadas. O projeto já está publicado em `Fontenelee/olimpus-cerimonial`. As instruções de criação de repositório acima são para uma nova instalação; para este site, use o repositório existente. A exportação suporta caminhos de projeto e domínio configurado no Pages; ao mudar repositório ou domínio, atualize também as constantes do painel em `src/lib/cms-github.ts`.

Para hospedar o **sistema completo a partir do GitHub**, conecte esse repositório a um provedor Node com disco persistente, use os comandos da seção Node e configure os segredos no provedor. Pages, por si só, não executa login/chat. [Documentação do Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

## Hospedagem comum por FTP

Extraia `olimpus-estatico-ftp.zip` e envie **todo o conteúdo**, incluindo `_next`, `images`, `brand` e `.nojekyll`, para a raiz pública, normalmente `public_html`. `index.html` deve ficar diretamente nessa raiz. Não envie a pasta do projeto Node nem apenas o HTML. Os links de cadastro mostram uma explicação de que autenticação não está disponível nessa versão.

Esse ZIP foi compilado para a raiz do domínio. Para gerar uma versão estática em uma subpasta ou recompilar após alterações, use o código completo:

```sh
npm ci
npm run build:pages
```

O resultado fica em `dist-pages`. Configure `PAGES_BASE_PATH=/nome-da-subpasta` no ambiente antes do comando para gerar caminhos compatíveis; deixe vazio para a raiz. `PAGES_SITE_URL` define o endereço público nos metadados. No GitHub Actions esses valores são automáticos. A geração usa uma cópia temporária em `work/` e não remove nem altera a API do projeto completo.

O painel incluído no FTP continua conectado ao repositório Olimpus e publica no GitHub Pages. Ele não tem credenciais de FTP e não atualiza automaticamente outra hospedagem. Para FTP, recompile e envie os arquivos após alterar o conteúdo. Para Node, configure recompilação automática no provedor ou execute build/reinício a partir do código atualizado. A autenticação administrativa do painel é do GitHub e não usa as contas de clientes do portal.

## Antes de receber clientes reais

Confira cadastro, confirmação de e-mail, login, recuperação, primeira administração, grupo da equipe e uma conversa entre contas distintas no domínio definitivo. Faça backup consistente do banco com o servidor parado ou pela API SQLite, e proteja separadamente as chaves. Complete os procedimentos de privacidade/retenção e os dados da hospedagem. O projeto ainda mantém `noindex`; depois da revisão pública, altere `metadata.robots` e `src/app/robots.ts` para permitir indexação, se desejado. Sem domínio definido, os metadados do ZIP estático genérico precisam de recompilação com `PAGES_SITE_URL` para representar seu endereço.

Referências técnicas: [Next.js em servidor próprio](https://nextjs.org/docs/app/guides/self-hosting) e [workflows GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
