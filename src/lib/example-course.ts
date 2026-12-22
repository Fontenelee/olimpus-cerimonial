import type { Asset, Course } from "./academy";
export function exampleCourse(video: Asset): Course {
  return {
    id: "91ad9ec7-d765-48c2-9a2a-104b56d37750",
    version: 1,
    title: "O cortejo de casamento",
    intro:
      "Do ensaio à entrada do último par. Aprenda a organizar a fila, combinar sinais e ajustar o ritmo da cerimônia.",
    published: false,
    access: false,
    done: [],
    count: 4,
    lessons: [
      {
        id: "644314d2-74ee-4a86-b5ab-2574d0714d2c",
        title: "Como coordenar as entradas",
        text: "Observe os dois pares no vídeo. O primeiro parte ao sinal da equipe. Quando ele passa pela terceira fileira, o segundo começa a andar. Essa distância é um exemplo para o ensaio. Ajuste o ponto de saída ao comprimento do corredor e à velocidade dos participantes.",
        caption:
          "Vídeo demonstrativo de 36 segundos, sem áudio. Cada número representa um par.",
        media: [video],
        links: [],
      },
      {
        id: "35731bc8-c304-4b3c-9ae2-5d498abbe296",
        title: "Quem entra com quem?",
        text: "Monte uma lista com o nome de cada participante, seu par e o lugar que ocupará. Confirme a ordem com o casal e com quem conduz a cerimônia. Se alguém precisar de apoio ou preferir entrar só, combine o percurso com antecedência.\n\nExercício\nEscreva a ordem de três entradas e escolha uma pessoa para organizar a fila.",
        caption: "",
        media: [],
        links: [],
      },
      {
        id: "a50296c1-d0f6-40a3-8bb1-bd6b9448bd20",
        title: "O ensaio com a música",
        text: "Escolha um trecho fácil de reconhecer na música e combine um sinal de mão para a saída. Posicione alguém na entrada e outra pessoa perto do altar. Teste uma vez sem convidados.\n\nSe os pares chegarem muito próximos, use uma fileira mais distante como referência. Se o corredor ficar vazio por tempo demais, antecipe o sinal.",
        caption: "",
        media: [],
        links: [],
      },
      {
        id: "3bf2319d-c8ac-484b-bc2b-a7c766df29a7",
        title: "Checklist para o dia",
        text: "Antes de abrir as portas, confira os nomes na fila, os assentos reservados e a passagem até o altar. Confirme com o som qual será a faixa de abertura e quem vai sinalizar o início.\n\nHora de praticar\nImagine que o segundo par ainda não chegou. Quem da equipe vai procurá-lo? Com quem você confirma uma mudança na ordem? Anote seu plano e leve a dúvida à equipe.",
        caption: "",
        media: [],
        links: [],
      },
    ],
  };
}
