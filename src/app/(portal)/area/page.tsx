import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/server/auth";
import { RelationshipApp } from "@/components/portal/RelationshipApp";
export const dynamic = "force-dynamic";
export default async function Area() {
  const session = await (
    await getAuth()
  ).api.getSession({ headers: await headers() });
  if (!session) redirect("/entrar/");
  return <RelationshipApp />;
}
