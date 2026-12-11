import { getAuth } from "@/lib/server/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return (await getAuth()).handler(request);
}
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > 20000)
    return Response.json(
      { message: "Requisição muito grande." },
      { status: 413 },
    );
  return (await getAuth()).handler(request);
}
