import { account } from "@/lib/server/account";
import { Academy } from "@/components/academy/Academy";
import "@/components/academy/courses.css";
export const metadata = {
  title: "Demonstração de cursos | Olimpus",
  robots: { index: false, follow: false },
};
export default async function Demo() {
  return <Academy demo previewAdmin={(await account())?.role === "admin"} />;
}
