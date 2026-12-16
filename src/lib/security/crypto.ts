import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

const b64 = (b: Buffer) => b.toString("base64url");

/** SHA-256 hex digest. Used for sign-in tokens and proxy keys, so the database never holds the raw value. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Random URL-safe secret with an optional readable prefix. */
export function randomToken(bytes = 32, prefix = ""): string {
  return prefix + b64(randomBytes(bytes));
}

export function last4(value: string): string {
  return value.slice(-4);
}

function masterKey(hex: string | undefined = process.env.KEY_ENCRYPTION_SECRET): Buffer {
  if (!hex || !/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error("KEY_ENCRYPTION_SECRET must be 64 hex characters (32 bytes)");
  }
  return Buffer.from(hex, "hex");
}

/** AES-256-GCM with a fresh 12-byte IV per call. Output: v1.<iv>.<tag>.<ciphertext>. */
export function encryptSecret(plain: string, keyHex?: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", masterKey(keyHex), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", b64(iv), b64(cipher.getAuthTag()), b64(ct)].join(".");
}

export function decryptSecret(payload: string, keyHex?: string): string {
  const [version, iv, tag, ct] = payload.split(".");
  if (version !== "v1" || !iv || !tag || !ct) throw new Error("Unrecognised encrypted value");
  const decipher = createDecipheriv("aes-256-gcm", masterKey(keyHex), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString("utf8");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
