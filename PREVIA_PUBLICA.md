# Link público temporário

https://firefox-latina-alien-rising.trycloudflare.com

Prévia pública de apresentação aberta a qualquer pessoa com o link. Site, imagens, conteúdo comercial e popup glass estão disponíveis. Cadastro, login e atendimento não estão habilitados nesse endereço. A tela informa essa limitação e não permite preencher dados pessoais. A instalação local continua funcional.

O link depende deste computador ligado, conectado à internet, com os três processos ativos: servidor Next na porta 3000, gateway `scripts/public-preview.mjs` na porta 3003 e Cloudflare Quick Tunnel. Encerrar qualquer um interrompe o acesso. Reiniciar o túnel gera outro endereço; este link não é domínio nem hospedagem permanente.

O gateway só encaminha páginas públicas e arquivos estáticos explicitamente permitidos. Não encaminha cookies, sessões ou credenciais. Administração, banco, arquivos locais, APIs privadas e métodos de gravação são bloqueados. A configuração inicial da equipe só pode ser feita diretamente em `http://127.0.0.1:3000/configurar-equipe`.

Verificação: 8/8 testes de acesso público, bloqueios, imagens, popup, cadastro público indisponível, preservação do login local e ausência de erros. Relatório: `test-results/public-preview/report.json`. O navegador Edge e requisições HTTPS acessaram o endereço externo com sucesso; a ferramenta de leitura textual da web não conseguiu abri-lo.

Para disponibilização permanente e uso real de cadastro/chat pela internet, é necessária hospedagem apropriada ao servidor e banco, origem HTTPS estável e configuração de serviços de autenticação/e-mail. O modo local não foi enfraquecido para simular essa implantação.

Referência: [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), destinados a prévias temporárias sem garantia de disponibilidade.
