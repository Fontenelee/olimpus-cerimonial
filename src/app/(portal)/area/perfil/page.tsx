import { account } from "@/lib/server/account";
import { redirect } from "next/navigation";
import { CoupleProfile } from "@/components/portal/CoupleProfile";
export const metadata = { title: "Meu perfil | Olimpus Cerimonial" };
export default async function Profile() {
  const user = await account();
  if (!user) redirect("/entrar/");
  if (user.role !== "client") redirect("/area/");
  if (!user.complete) redirect("/area/?destino=perfil");
  return <CoupleProfile />;
}
