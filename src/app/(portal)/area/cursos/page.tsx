import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/server/auth";
import { database } from "@/lib/server/database";
import { Academy } from "@/components/academy/Academy";
import "@/components/academy/courses.css";
export const metadata = {
  title: "Cursos | Olimpus Cerimonial",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function Courses() {
  const session = await (
    await getAuth()
  ).api.getSession({ headers: await headers() });
  if (!session) redirect("/entrar/?destino=cursos");
  const complete = database()
    .prepare(
      "SELECT id FROM user WHERE id=? AND phone IS NOT NULL AND cpfHash IS NOT NULL",
    )
    .get(session.user.id);
  if (!complete) redirect("/area?destino=cursos");
  return <Academy />;
}
