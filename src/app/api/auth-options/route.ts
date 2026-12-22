import { getAuth, googleReady, mailReady, localMode } from "@/lib/server/auth";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const session =
    request.headers.has("cookie") &&
    (await (await getAuth()).api.getSession({ headers: request.headers }));
  return Response.json(
    { google: googleReady(), mail: mailReady(), local: localMode() },
    {
      headers: {
        "Cache-Control": "no-store",
        ...(session ? { "x-olimpus-account": "active" } : {}),
      },
    },
  );
}
