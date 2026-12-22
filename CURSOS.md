# Cursos e pagamentos da Olimpus

Versão 2.4 de 22 de dezembro de 2026

## Experimentar no GitHub

Abra a [biblioteca de demonstração](https://fontenelee.github.io/olimpus-cerimonial/cursos-demonstracao/) ou o [painel de cursos de demonstração](https://fontenelee.github.io/olimpus-cerimonial/cursos-demonstracao/?admin=1). A biblioteca do cliente não oferece acesso à administração. Para testar a gestão, use o endereço direto do painel de demonstração. A conta e os preços são fictícios. Ao atualizar a página, você volta ao exemplo inicial. As simulações não criam cobranças nem enviam mensagens. Use apenas materiais de teste.

## Usar as setas e testar o curso

Use as setas de **Voltar** e **Avançar** na barra superior para percorrer as telas visitadas. Em aulas, você também pode selecionar um tópico pelo índice e usar **Próximo tópico**. No editor, os atalhos do índice levam aos campos de cada tópico. Salve o rascunho antes de sair da edição.

Em **Gerenciar cursos**, use **Mostrar** para filtrar publicados, rascunhos ou lixeira. Procure **O cortejo de casamento** e escolha **Visualizar**. A primeira aula contém uma animação original de 36 segundos sem áudio. Os quatro tópicos são exemplos editáveis. O exemplo fica como rascunho e não gera cobranças. Em uma nova instalação local com administrador, use `node scripts/example-course.mjs` para instalar a cópia inicial. O exemplo da demonstração pública é independente do banco local.

Para excluir, use **Excluir curso** na lista ou no editor, confira o nome e confirme em **Mover para a lixeira**. **Cancelar** mantém o curso intacto. O sistema bloqueia a exclusão enquanto houver alunos com acesso ou pedidos pendentes ou em análise. Confira esses vínculos em **Pagamentos**.

A lixeira preserva o material e o histórico. As ofertas com o curso ficam ocultas e pausadas. Para recuperar o conteúdo, selecione **Mostrar → Lixeira → Restaurar curso**. Revise o rascunho antes de publicar e reative as ofertas desejadas.

## Arquivos do curso

1. Entre como administrador, abra **Cursos** e escolha **Arquivos do curso** no curso que deseja editar.
2. Clique em **Adicionar PDFs** ou arraste os arquivos para a área indicada. Cada curso aceita até 20 PDFs de até 25 MB cada.
3. Ajuste os títulos, use as setas para organizar a lista e salve o curso. Para retirar um PDF, clique no **×** ao lado do arquivo, confirme e salve.
4. Na aula, o aluno com acesso pode escolher **Arquivos** e depois **Baixar PDF**. A lista é a mesma em todas as aulas daquele curso.

O curso de exemplo **O cortejo de casamento** inclui o **Guia de ensaio do cortejo**. Na demonstração do GitHub o guia é público e os anexos que você testar ficam temporariamente no navegador. Use o painel local para guardar os materiais dos alunos.

O servidor guarda os arquivos em `data/course-media`. Ao retirar um PDF e salvar, o vínculo com o curso é removido e o aluno perde o acesso por esse curso. A cópia interna permanece no armazenamento. Inclua essa pasta e o banco de dados nos backups privados.

## Navegar e pagar

Em **Meus cursos**, escolha **Ver tópicos** para ir direto à aula desejada. Com mais de um curso na biblioteca, a busca inclui títulos de tópicos. O **Modo leitura** recolhe o índice. Use **Mostrar índice** para voltar à navegação.

No **Catálogo**, selecione a oferta e confira o total e as aulas incluídas. Escolha Pix ou cartão antes de continuar para o Asaas. Se já tiver acesso a parte do pacote, confira o aviso. O preço é o total da oferta. Para um acordo particular, use **Combinar com a equipe**.

Em **Pagamentos**, confira os totais confirmados e em aberto. Os totais abrangem todo o histórico. Os filtros por situação e a busca afetam a lista. Clique no pedido para ver a referência e as aulas incluídas ou retomar uma cobrança pendente. A administração também pode buscar por cliente e registrar pagamentos particulares. O total confirmado soma os pedidos aprovados sem descontar taxas. A revogação manual não altera o valor recebido. Confira o extrato do Asaas para conciliar estornos parciais, contestações e valores líquidos.

Para ativar o acesso com Google, consulte [Login e atendimento](LOGIN_E_ATENDIMENTO.md).

## Usar no computador

1. No projeto completo com Node.js 24, instale as dependências com `npm ci` na primeira vez. Execute `npm run configurar:local` apenas na instalação inicial. Execute `npm run build` e depois `npm run preview`. Para reabrir após desligar o computador, execute apenas `npm run preview` na mesma pasta.
2. Na primeira vez, abra [Configurar equipe](http://127.0.0.1:3000/configurar-equipe) para criar a administração local. Depois, entre com a conta administradora em [Cursos](http://127.0.0.1:3000/area/cursos). A chave de edição do GitHub não concede acesso a contas ou aulas.
3. Para testar como cliente, use outro perfil do navegador e faça o cadastro. Complete telefone e CPF. O cadastro local fica neste computador. Para receber acessos de clientes pela internet, instale a versão completa em um servidor com HTTPS e disco persistente. Na hospedagem siga HOSPEDAGEM.md para criar a primeira administração.

## Criar o conteúdo e vender

1. Em **Cursos**, clique em **Criar curso**. Dê um nome e escreva uma apresentação curta. Títulos e apresentações entram no catálogo quando houver uma oferta ativa. Mantenha o conteúdo exclusivo dentro dos tópicos.
2. Adicione tópicos com explicações, links HTTPS, imagens JPG, PNG ou WebP até 12 MB, vídeos MP4 ou WebM até 300 MB e legendas WebVTT até 1 MB. Envie um arquivo por vez. A descrição vale para o conjunto de mídias do tópico. As faixas VTT aparecem nos vídeos desse tópico. Para legendas diferentes, crie um tópico para cada vídeo.
3. Salve o rascunho e confira em **Visualizar**. Marque **Publicar para clientes com acesso** e salve. Despublicar interrompe o acesso de todos até a republicação.
4. Em **Ofertas**, selecione um curso para venda avulsa ou vários para um pacote. Defina o preço total e ative a oferta. Valor zero indica que o pagamento será combinado em particular. Desativar a oferta preserva os acessos anteriores. Alterar a composição também preserva os cursos de pedidos já feitos.
5. Para fechar por fora, abra a conversa e clique em **Liberar cursos para este cliente** ou procure a pessoa em **Liberar acesso**. Confira o nome e o e-mail. Escolha a oferta ou marque os cursos. Se recebeu em particular, marque **Já recebi o pagamento por fora** e registre o valor efetivamente recebido. Sem essa opção, o acesso fica registrado como parte do contrato ou cortesia. A observação é interna. Confirme a liberação.
6. Em **Pagamentos**, acompanhe os pedidos. Revogar retira o acesso associado àquele pedido. Outros pedidos válidos continuam dando acesso. Revogar não devolve dinheiro. Confira estornos e contestações também na conta do Asaas.
7. O aluno abre **Meus cursos**, marca os tópicos concluídos e retoma do primeiro pendente. **Tirar dúvida** envia uma mensagem com curso e tópico à conversa privada da equipe. A resposta fica em **Conversas**.

## Testar o Asaas só no computador

1. Crie sua conta de testes em [Asaas Sandbox](https://sandbox.asaas.com/). Use uma senha exclusiva e siga as instruções do Asaas. A conta de teste é separada da conta de recebimentos.
2. Na área de integrações do Sandbox, gere uma chave de API para testes. Na pasta do projeto local, com Node 24 e a configuração local pronta, execute `node scripts/asaas-local.mjs`. Cole a chave na janela local e pressione Enter. O texto fica oculto. Não envie a chave em mensagens.
3. O utilitário aceita apenas chaves de teste e consulta o Asaas antes de salvar no diretório privado de dados. O catálogo reconhece a configuração ao recarregar. Para desativar o teste, revogue a chave no Sandbox e remova apenas o arquivo `.asaas-sandbox` da pasta de dados.
4. Com um cliente de teste, escolha uma oferta no catálogo. Selecione Pix ou cartão e prossiga ao Asaas. Use apenas dados de teste no checkout. Reabra **Pagamentos** no perfil do comprador para conferir o pedido.
5. Em modo local, a consulta dos pagamentos é feita quando o cliente abre sua área de cursos e enquanto acompanha um pedido pendente em **Pagamentos**. A consulta cobre até oito pedidos de teste recentes nas últimas 24 horas. O servidor confere identificação, forma, valor e situação da cobrança antes de liberar o curso. A volta do navegador por si só não libera o acesso. Para verificar um estorno de teste, reabra a área como comprador.

Esta opção não recebe dinheiro e não precisa de acesso externo ao computador. Mantenha os dados de teste separados da instalação pública. A instalação de produção exige o webhook descrito a seguir.

## Ativar Asaas na hospedagem completa

O checkout hospedado foi preparado para pagamento único por Pix ou cartão de crédito. A integração foi testada com respostas simuladas localmente. Falta validar com uma conta no ambiente de testes do Asaas antes de ativar cobranças.

1. Use um servidor Node.js 24 com HTTPS e uma única instância. Use bancos e pastas de dados distintos para testes e produção. Defina `OLIMPUS_LOCAL_MODE=false`, `BETTER_AUTH_URL` com a origem pública HTTPS, o envio de e-mail e os demais segredos de HOSPEDAGEM.md. Ajuste o limite de envio e o tempo de conexão do servidor para os vídeos.
2. No servidor de teste, defina `ASAAS_ENV=sandbox`, `ASAAS_API_KEY` com a chave da conta de testes e `ASAAS_WEBHOOK_TOKEN` com um segredo aleatório único de pelo menos 32 caracteres. Guarde os valores no painel de variáveis privadas da hospedagem. Nunca coloque chaves no GitHub, conteúdo público, conversa ou navegador. Reinicie o serviço.
3. No Asaas, configure o webhook HTTPS em `https://SEU-DOMINIO/api/payments/asaas` com o mesmo token de autenticação. Habilite os eventos `CHECKOUT_PAID`, `CHECKOUT_EXPIRED`, `CHECKOUT_CANCELED`, `PAYMENT_REFUNDED`, `PAYMENT_PARTIALLY_REFUNDED`, `PAYMENT_REFUND_IN_PROGRESS`, `PAYMENT_CHARGEBACK_REQUESTED` e `PAYMENT_CHARGEBACK_DISPUTE`.
4. Crie uma oferta e pague no ambiente de testes como cliente. Confira o pedido pendente e a entrega do evento de pagamento, o valor e a concessão apenas ao comprador. A volta do checkout sozinha não libera cursos. Teste também cancelamento, expiração, estorno e falha de entrega. Verifique os registros do Asaas e reenvie eventos com erro. Estornos parciais e contestações vinculados ao pedido suspendem o acesso integral. Se houver reversão a favor da Olimpus, revise o caso e libere manualmente quando cabível.
5. Depois da validação, configure uma instalação de produção separada, com `ASAAS_ENV=production`, chave e token novos e webhook de produção. Verifique as formas de pagamento habilitadas na sua conta antes de divulgar as vendas.

Consulte a documentação do Asaas sobre [criar o checkout](https://docs.asaas.com/docs/introduction-1), [redirecionar o cliente](https://docs.asaas.com/docs/link-do-checkout-e-redirecionamento-do-cliente), [eventos de checkout](https://docs.asaas.com/docs/eventos-para-checkout) e [eventos de cobrança](https://docs.asaas.com/docs/webhook-para-cobrancas).

## Arquivos e manutenção

O banco SQLite e a pasta `course-media` ficam em `OLIMPUS_DATA_DIR` ou `data`. Faça backup consistente dos dois e preserve as chaves em local seguro. A exportação do projeto não inclui dados, aulas privadas ou chaves. Arquivos retirados de um tópico permanecem no disco para evitar apagar material de outras aulas. Monitore o espaço e remova apenas arquivos sem referências após backup. Links externos seguem as permissões do serviço de destino. Nunca envie arquivos privados para a pasta pública ou para o painel editorial do GitHub.

Após compilar o projeto, os testes automatizados de cursos e da simulação do Asaas são executados com `npm run test:cursos` em um ambiente com Microsoft Edge. Eles criam dados isolados e descartáveis.
