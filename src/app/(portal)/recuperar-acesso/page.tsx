import { publicPreview } from "@/lib/server/public-preview";
import { AuthPanel } from "@/components/portal/AuthPanel";
import { mailReady, localMode } from "@/lib/server/auth";
export const dynamic = "force-dynamic";
export default async function Recover() {
  return (
    <AuthPanel
      preview={await publicPreview()}
      mode="recover"
      google={false}
      mail={mailReady()}
      local={localMode()}
    />
  );
}
