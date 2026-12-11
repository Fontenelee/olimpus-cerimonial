import { googleReady, mailReady, localMode } from "@/lib/server/auth";
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json(
    { google: googleReady(), mail: mailReady(), local: localMode() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
