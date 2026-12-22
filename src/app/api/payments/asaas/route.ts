import { gatewayReady, authorized, reconcile } from "@/lib/server/gateway";
import { getAuth } from "@/lib/server/auth";
export const runtime = "nodejs";
export async function POST(req: Request) {
  if (!gatewayReady()) return new Response(null, { status: 503 });
  if (!authorized(req)) return new Response(null, { status: 401 });
  if (Number(req.headers.get("content-length")) > 500000)
    return new Response(null, { status: 413 });
  const payload = await req.json().catch(() => null);
  try {
    await getAuth();
    return new Response(null, { status: reconcile(payload) ? 200 : 400 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
