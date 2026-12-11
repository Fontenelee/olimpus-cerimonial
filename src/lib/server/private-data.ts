import { createCipheriv, createHmac, randomBytes } from "node:crypto";
import { digits } from "../portal-validation";
function key() {
  const value = process.env.OLIMPUS_DATA_KEY;
  if (!value || !/^([a-f\d]{64})$/i.test(value))
    throw new Error("Configure OLIMPUS_DATA_KEY com 32 bytes em hexadecimal.");
  return Buffer.from(value, "hex");
}
export function protectCPF(value: string) {
  const cpf = digits(value);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([cipher.update(cpf, "utf8"), cipher.final()]);
  return {
    cpfEncrypted: Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString(
      "base64",
    ),
    cpfHash: createHmac("sha256", key()).update(`cpf:${cpf}`).digest("hex"),
    cpfLastTwo: cpf.slice(-2),
  };
}
