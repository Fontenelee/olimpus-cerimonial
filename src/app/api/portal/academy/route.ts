import { api } from "@/lib/server/portal";
import { overview, change } from "@/lib/server/academy";
export const runtime = "nodejs";
export const GET = (request: Request) => api(request, overview);
export const POST = (request: Request) =>
  api(request, (v) => change(v, request));
