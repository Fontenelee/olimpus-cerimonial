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
        query.error === "account_not_linked"
          ? "Este e-mail já tem cadastro. Entre com sua senha para acessar a conta existente."
          : query.error === "access_denied"
            ? "A autorização do Google foi cancelada. Você pode tentar de novo."
            : query.erro || query.error
              ? "Não foi possível concluir o acesso com Google. Tente novamente ou entre com sua senha."
              : query.sessao
                ? "Sua sessão terminou. Entre novamente para continuar."
                : undefined
      }
    />
  );
}
