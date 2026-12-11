import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/portal/AuthPanel";
import { SetupOwner } from "@/components/portal/SetupOwner";
import { getAuth, localMode } from "@/lib/server/auth";
import { database } from "@/lib/server/database";
export const dynamic = "force-dynamic";
export default async function Setup() {
  if (!localMode()) redirect("/entrar/");
  const auth = await getAuth();
  if (database().prepare("SELECT id FROM user WHERE role='admin'").get())
    redirect("/area/");
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) return <SetupOwner name={session.user.name} />;
  return <AuthPanel mode="setup" google={false} mail={false} local />;
}
