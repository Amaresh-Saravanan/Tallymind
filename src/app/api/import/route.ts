import { fail, json, limited } from "@/lib/http";
import { LIMITS } from "@/lib/security/ratelimit";
import { MAX_CSV_BYTES, parseUsageCsv } from "@/lib/usage/csv";
import { summarise, toWorkloadLines } from "@/lib/usage/aggregate";

/** Parses an uploaded usage CSV and returns form lines. The file is read in memory and never stored. */
export async function POST(request: Request) {
  const blocked = await limited(request, LIMITS.import);
  if (blocked) return blocked;

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_CSV_BYTES + 4096) return fail(413, "too_large", "The file is larger than 5 MB.");

  let text: string;
  const type = request.headers.get("content-type") ?? "";
  if (type.startsWith("multipart/form-data")) {
    const file = (await request.formData()).get("file");
    if (!(file instanceof File)) return fail(400, "no_file", "Attach a CSV file in the 'file' field.");
    if (file.size > MAX_CSV_BYTES) return fail(413, "too_large", "The file is larger than 5 MB.");
    if (!/\.csv$/i.test(file.name) && !file.type.includes("csv") && file.type !== "text/plain") {
      return fail(415, "wrong_type", "Only .csv files are accepted.");
    }
    text = await file.text();
  } else if (type.startsWith("text/csv") || type.startsWith("text/plain")) {
    text = await request.text();
    if (text.length > MAX_CSV_BYTES) return fail(413, "too_large", "The file is larger than 5 MB.");
  } else {
    return fail(415, "wrong_type", "Send a CSV file as multipart form data or text/csv.");
  }

  const parsed = parseUsageCsv(text);
  if (!parsed.ok) return fail(422, parsed.code, parsed.message);

  const summary = summarise(parsed.rows);
  return json({ format: parsed.format, summary, lines: toWorkloadLines(summary) });
}
