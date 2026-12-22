import { Academy } from "@/components/academy/Academy";
import "@/components/academy/courses.css";
export const metadata = {
  title: "Demonstração de cursos | Olimpus",
  robots: { index: false, follow: false },
};
export default function Demo() {
  return <Academy demo />;
}
