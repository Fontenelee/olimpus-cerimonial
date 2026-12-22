import { account } from "@/lib/server/account";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { SiteAdmin } from "@/components/admin/SiteAdmin";
import "./admin.css";
export const metadata: Metadata = {
  title: "Administrar site | Olimpus",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function Admin() {
  const current = await account();
  if (!current) redirect("/entrar/");
  if (current.role !== "admin") redirect("/area/perfil/");
  return <SiteAdmin />;
}
