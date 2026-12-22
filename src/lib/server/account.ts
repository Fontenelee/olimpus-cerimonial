import { headers } from "next/headers";
import { getAuth } from "./auth";
import { database } from "./database";
export async function account() {
  const h = await headers();
  if (h.get("x-olimpus-public-preview") === "1" || !h.has("cookie"))
    return null;
  const session = await (await getAuth()).api.getSession({ headers: h });
  if (!session) return null;
  return database()
    .prepare(
      "SELECT role, phone IS NOT NULL AND cpfHash IS NOT NULL AS complete FROM user WHERE id=?",
    )
    .get(session.user.id);
}
