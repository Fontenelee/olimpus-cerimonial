import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/server/auth";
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
  return <Academy />;
}
