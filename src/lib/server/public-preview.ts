import { headers } from "next/headers";
// The preview gateway only sets this flag to restrict features, never to grant access.
export async function publicPreview() {
  return (await headers()).get("x-olimpus-public-preview") === "1";
}
