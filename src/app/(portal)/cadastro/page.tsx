import { publicPreview } from "@/lib/server/public-preview";
import { AuthPanel } from "@/components/portal/AuthPanel";
import { googleReady, mailReady, localMode } from "@/lib/server/auth";
export const dynamic = "force-dynamic";
export default async function Register() {
  return (
    <AuthPanel
      preview={await publicPreview()}
      mode="register"
      google={googleReady()}
      mail={mailReady()}
      local={localMode()}
    />
  );
}
