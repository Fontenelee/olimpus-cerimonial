import type { Metadata } from "next";
import { site } from "@/content/site";
export const metadata: Metadata = { title: "Privacidade | Olimpus Cerimonial" };
export default function Privacy() {
  return (
    <main className="privacy-page container">
      <a className="text-link" href="/">
        Voltar ao site
      </a>
      <h1>Sobre sua privacidade</h1>
      <p>
        Esta página descreve o funcionamento desta versão do site e do briefing
        opcional.
      </p>
      <h2>Respostas do briefing</h2>
      <p>
        O site mantém suas respostas somente na memória da página. Elas não são
        enviadas a um servidor, gravadas no armazenamento do navegador nem
        incluídas em ferramentas de análise. Recarregar ou fechar a página
        descarta as respostas.
      </p>
      <h2>Cópia e compartilhamento</h2>
      <p>
        Ao escolher “Copiar resumo”, o texto é copiado para a área de
        transferência do seu dispositivo. Ele permanece ali conforme as
        configurações do dispositivo. Abrir o WhatsApp não envia o resumo
        automaticamente: você decide se deseja colar e enviar a mensagem.
      </p>
      <h2>Conta e conversas no site</h2>
      <p>
        Ao criar uma conta, seu nome, e-mail, telefone e CPF são registrados no
        servidor para identificar o cadastro e organizar o atendimento. A senha
        é armazenada em formato de hash; o CPF é criptografado e não aparece nas
        conversas. A verificação matemática do CPF não comprova a identidade de
        uma pessoa.
      </p>
      <p>
        As mensagens e os dados do evento são guardados para manter o histórico.
        Cada cliente acessa somente sua conversa com a equipe. Integrantes
        autorizados da Olimpus podem atender os contatos e manter anotações
        internas. O grupo interno é exclusivo da equipe. As conversas não
        possuem criptografia de ponta a ponta.
      </p>
      <p>
        Cookies necessários mantêm sua sessão autenticada. Sair encerra essa
        sessão. O login com Google, quando ativado, usa os dados básicos de
        identificação fornecidos pelo Google; CPF e telefone são preenchidos no
        próprio site. Nenhuma mensagem é enviada automaticamente ao WhatsApp.
      </p>
      <h2>Instalação local</h2>
      <p>
        Nesta prévia, contas e mensagens ficam no banco de dados deste
        computador. Não há serviço público de hospedagem contratado. Os prazos
        de retenção, procedimentos de exclusão e os dados do responsável
        precisam ser definidos antes de abrir o cadastro ao público. Você pode
        solicitar correção ou exclusão à equipe pelos canais de atendimento.
      </p>
      <h2>Serviços externos</h2>
      <p>
        WhatsApp, Instagram e Wedy são serviços externos com suas próprias
        práticas de tratamento de dados. O formulário da Wedy é uma alternativa
        independente e não recebe automaticamente as respostas deste briefing.
      </p>
      <h2>Armazenamento e hospedagem</h2>
      <p>
        Esta versão não instala cookies de análise, publicidade ou rastreadores.
        Fontes e imagens são servidas junto com o site. O provedor de
        hospedagem, quando escolhido para publicação, pode tratar registros
        técnicos de acesso; suas condições e as informações do responsável pelo
        tratamento precisam ser revisadas antes da publicação.
      </p>
      <h2>Converse com a equipe</h2>
      <p>
        Para conversar sobre as informações que você compartilhar pelos canais
        de atendimento, use o{" "}
        <a href={site.links.whatsapp} target="_blank" rel="noopener noreferrer">
          WhatsApp oficial da Olimpus
        </a>
        .
      </p>
      <p className="privacy-note">
        Esta é uma descrição funcional da prévia. Identificação do responsável,
        condições da hospedagem e procedimentos de atendimento aos titulares
        ainda precisam ser confirmados para a política da versão pública.
      </p>
    </main>
  );
}
