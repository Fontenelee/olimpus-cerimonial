import { publicPreview } from "@/lib/server/public-preview";
import { AuthPanel } from "@/components/portal/AuthPanel";
import { googleReady, mailReady, localMode } from "@/lib/server/auth";
export const dynamic = "force-dynamic";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  return (
    <AuthPanel
      preview={await publicPreview()}
      mode="login"
      google={googleReady()}
      mail={mailReady()}
      local={localMode()}
      error={
        query.erro
          ? "Não foi possível concluir o acesso com Google. Tente novamente ou entre com sua senha."
          : query.sessao
            ? "Sua sessão terminou. Entre novamente para continuar."
            : undefined
      }
    />
  );
}
