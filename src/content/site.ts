export const site = {
  name: "Olimpus Cerimonial",
  city: "Brasília",
  domain: process.env.NEXT_PUBLIC_SITE_URL || "",
  whatsappNumber: "",
  links: {
    whatsapp: "https://wa.me/message/VJPE2LYVIWRNO1",
    proposal: "https://pro.wedy.com/camila-cl5-1t5j/form/lead/",
    instagram: "https://www.instagram.com/olimpuscerimonial/",
  },
  hero: {
    label: "Olimpus Cerimonial · Brasília",
    title: "Cada grande momento merece uma condução à altura.",
    description:
      "Assessoria e cerimonial para organizar os detalhes e deixar você viver a sua celebração.",
  },
  about: {
    title: "O cuidado começa antes do grande dia",
    description:
      "Somos a Olimpus Cerimonial. Cuidamos da organização e da condução de celebrações para que você viva o seu momento com tranquilidade.",
    person:
      "Camila Carvalho é a cerimonialista apresentada pela Olimpus. Conheça as possibilidades de assessoria e cerimonial e encontre, em uma conversa, o apoio que faz sentido para você.",
  },
  wedding: {
    title: "Para viver cada instante do seu casamento",
    description:
      "Cada história tem seu tempo. E cada planejamento, um ponto de partida. Da primeira ideia à condução da celebração, vamos conversar sobre o apoio que você procura.",
  },
  graduation: {
    enabled: true,
    title: "Sua conquista merece uma celebração à altura",
    description:
      "Um novo capítulo começa com uma conquista compartilhada. Conte o que você e sua turma estão planejando e quais necessidades de cerimonial querem conversar com a equipe.",
    note: "Atendimento sob consulta. O escopo é definido com a equipe a partir das necessidades da turma.",
    photo: "",
  },
  guests: [
    "Até 50 pessoas",
    "51 a 100 pessoas",
    "101 a 200 pessoas",
    "201 a 300 pessoas",
    "Mais de 300 pessoas",
    "Ainda não sei",
  ],
  services: [
    {
      title: "Cerimonial do Dia",
      description:
        "A coordenação da celebração para quem já avançou na organização.",
      detail: "Para conversar sobre a condução do que você já planejou.",
    },
    {
      title: "Assessoria Parcial",
      description: "Apoio para continuar um planejamento que já começou.",
      detail:
        "Para entender os próximos passos e dar continuidade aos preparativos.",
    },
    {
      title: "Assessoria Completa",
      description: "Acompanhamento desde as etapas iniciais dos preparativos.",
      detail: "Para começar essa jornada com orientação e organização.",
    },
  ],
  faq: [
    {
      question: "Qual modalidade de assessoria faz sentido para mim?",
      answer:
        "Depende do momento do seu planejamento. O Cerimonial do Dia é voltado a quem já avançou na organização; a Assessoria Parcial apoia os preparativos em andamento; e a Assessoria Completa acompanha desde as etapas iniciais. A equipe pode orientar sua escolha e detalhar o escopo em uma conversa.",
    },
    {
      question: "O que preciso informar para conversar sobre uma proposta?",
      answer:
        "Comece pelo tipo de evento, cidade, data prevista e uma estimativa de convidados. Conte também em que etapa está e qual apoio procura. Você pode usar nosso briefing opcional ou falar diretamente pelos canais oficiais.",
    },
    {
      question: "Ainda não defini a data. Posso entrar em contato?",
      answer:
        "Sim. Selecione “Ainda não defini” no briefing e conte o que já imaginou para a celebração. A conversa inicial ajuda a apresentar suas necessidades; ela não confirma disponibilidade nem reserva uma data.",
    },
    {
      question: "Como funciona o atendimento para formaturas?",
      answer:
        "O atendimento é sob consulta. A comissão, a turma ou o formando pode apresentar o que está planejando e suas necessidades de cerimonial. Escopo, condições e possibilidades precisam ser conversados com a equipe.",
    },
    {
      question: "Preencher o briefing já envia uma solicitação?",
      answer:
        "Não. As respostas ficam apenas nesta página. Ao final, você pode copiar o resumo e colá-lo em uma conversa no WhatsApp. Se preferir, use o formulário externo de proposta. Abrir um canal não envia dados nem confirma atendimento.",
    },
  ],
  steps: [
    {
      title: "Conte o que imagina",
      description:
        "Apresente seu evento, suas ideias e o momento do planejamento.",
    },
    {
      title: "Vamos entender juntos",
      description:
        "A conversa aproxima suas necessidades das possibilidades de atendimento.",
    },
    {
      title: "Um próximo passo com clareza",
      description:
        "A equipe conversa sobre um escopo e uma proposta adequados ao seu evento.",
    },
  ],
};
export const navigation = [
  ["inicio", "Início"],
  ["quem-somos", "Quem somos"],
  ["eventos", "Eventos"],
  ["casamentos", "Casamentos"],
  ["formaturas", "Formaturas"],
  ["contato", "Contato"],
] as const;
export const photos = {
  ceremony: {
    name: "casamento-gustavo-rafa-01",
    alt: "Gustavo e Rafa no corredor da cerimônia, entre flores brancas, vegetação e luzes.",
    width: 1200,
    height: 1600,
    focal: "50% 50%",
  },
  car: {
    name: "casamento-gustavo-rafa-02",
    alt: "Gustavo e Rafa se beijam junto a um carro clássico, sob as luzes da celebração.",
    width: 1200,
    height: 1600,
    focal: "50% 50%",
  },
  toast: {
    name: "brinde-casamento-01",
    alt: "Detalhe de um brinde com taças, diante de um vestido de noiva em renda.",
    width: 624,
    height: 468,
    focal: "50% 50%",
  },
};
