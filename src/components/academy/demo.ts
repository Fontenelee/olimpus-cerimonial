import { exampleCourse } from "@/lib/example-course";
import type { AcademyData, Course, Offer, Order } from "@/lib/academy";
const example = (
  id: string,
  title: string,
  intro: string,
  rows: string[][],
  access: boolean,
): Course => ({
  id,
  title,
  intro,
  access,
  version: 1,
  published: true,
  count: rows.length,
  done: [],
  lessons: rows.map(([title, text], i) => ({
    id: id + i,
    title,
    text,
    caption: "",
    media: [],
    links: [],
  })),
});
export function sample(): AcademyData {
  const a = example(
    "inicio",
    "Os primeiros passos",
    "Da primeira conversa ao plano do evento.",
    [
      [
        "O que é essencial para vocês?",
        "Antes de decidir a decoração ou o local, cada pessoa escreve três lembranças que gostaria de guardar do dia. Comparem as listas e escolham duas prioridades em comum.",
      ],
      [
        "Um mapa de convidados",
        "Separem famílias e grupos de amigos. Marquem quem virá de outra cidade. Esse primeiro levantamento ajuda a estimar lugares, transporte e hospedagem.",
      ],
      [
        "O próximo encontro",
        "Levem as duas prioridades e uma estimativa de convidados para a próxima conversa com a equipe.",
      ],
    ],
    true,
  );
  const b = example(
    "tempo",
    "O ritmo da cerimônia",
    "Um roteiro para organizar entradas e momentos especiais.",
    [
      [
        "A chegada",
        "Percorra o caminho entre a entrada e os assentos. Anote onde a equipe pode orientar os convidados.",
      ],
      [
        "A ordem das entradas",
        "Faça uma lista dos participantes e confirme com cada pessoa como prefere ser apresentada.",
      ],
    ],
    false,
  );
  return {
    admin: false,
    name: "Marina",
    conversation: "",
    clients: [
      { id: "aluna", name: "Marina · exemplo", email: "marina@example.test" },
    ],
    online: false,
    courses: [
      a,
      b,
      {
        ...exampleCourse({
          id: "example-video",
          name: "Como coordenar as entradas",
          type: "video/mp4",
        }),
        documents: [
          {
            id: "sample-guide",
            name: "guia-do-cortejo.pdf",
            title: "Guia de ensaio do cortejo",
          },
        ],
      },
    ],
    offers: [
      {
        id: "individual",
        title: b.title,
        price: 8900,
        courses: [b.id],
        active: true,
        version: 1,
      },
      {
        id: "dupla",
        title: "Planejamento e cerimônia",
        price: 14900,
        courses: [a.id, b.id],
        active: true,
        version: 1,
      },
    ],
    orders: [
      {
        id: "inicial",
        title: a.title,
        userId: "aluna",
        courseIds: [a.id],
        source: "courtesy",
        status: "approved",
        amount: 0,
        created: Date.now(),
        revoked: null,
      },
    ],
  };
}
export function simulate(
  current: AcademyData,
  action: string,
  value: Record<string, unknown>,
) {
  const d = structuredClone(current);
  if (action === "deleteCourse") {
    const c = d.courses.find((c) => c.id === value.courseId)!;
    c.version++;
    c.published = false;
    d.trash = [c, ...(d.trash || [])];
    d.courses = d.courses.filter((item) => item.id !== c.id);
    for (const o of d.offers)
      if (o.courses.includes(c.id)) {
        o.active = false;
        o.version++;
      }
  } else if (action === "restoreCourse") {
    const c = d.trash!.find((c) => c.id === value.courseId)! as Course;
    d.courses.unshift({ ...c, version: c.version + 1 });
    d.trash = d.trash!.filter((item) => item.id !== c.id);
  } else if (action === "course") {
    const c = value.course as Course;
    d.courses = [
      { ...c, count: c.lessons.length, version: c.version + 1 },
      ...d.courses.filter((i) => i.id !== c.id),
    ];
  } else if (action === "offer") {
    const offer = value.offer as Offer;
    d.offers = [
      { ...offer, version: offer.version + 1 },
      ...d.offers.filter((o) => o.id !== offer.id),
    ];
  } else if (action === "progress") {
    const c = d.courses.find((c) => c.id === value.courseId)!;
    c.done = c.done.filter((id) => id !== value.lessonId);
    if (value.done) c.done.push(String(value.lessonId));
  } else if (action === "grant") {
    d.orders.unshift({
      ...value,
      id: crypto.randomUUID(),
      source: value.online ? "online" : value.amount ? "manual" : "courtesy",
      created: Date.now(),
      status: "approved",
      revoked: null,
    } as Order);
  } else if (action === "revoke") {
    d.orders.find((o) => o.id === value.orderId)!.revoked = Date.now();
  }
  d.courses.forEach(
    (c) =>
      (c.access =
        c.published &&
        d.orders.some((o) => !o.revoked && o.courseIds.includes(c.id))),
  );
  return d;
}
