import { AuthPanel } from "@/components/portal/AuthPanel";
import { mailReady, localMode } from "@/lib/server/auth";
export const dynamic = "force-dynamic";
export default async function Reset({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const q = await searchParams;
  return (
    <AuthPanel
      mode="reset"
      google={false}
      mail={mailReady()}
      local={localMode()}
      token={q.token}
      error={
        !q.token
          ? "O link é inválido. Solicite novas instruções de recuperação."
          : undefined
      }
    />
  );
}
