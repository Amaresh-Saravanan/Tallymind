import { randomBytes } from "node:crypto";

// No 0/O/1/l/I so ids survive being read aloud or typed from a screenshot.
const ALPHABET = "23456789abcdefghijkmnpqrstuvwxyz";

/** 10 characters from a 32-letter alphabet: 50 bits, so guessing a report link is impractical. */
export function newReportId(bytes: Uint8Array = randomBytes(10)): string {
  let out = "";
  for (let i = 0; i < 10; i++) out += ALPHABET[bytes[i] & 31];
  return out;
}

export const REPORT_ID_PATTERN = /^[2-9a-km-np-z]{10}$/;
