// End-to-end check of every API route against a running app, a real Postgres and scripts/e2e/mock-providers.mjs.
// See README "End-to-end run". Needs DATABASE_URL, CRON_SECRET and the app on http://localhost:3000.
import { neon } from "@neondatabase/serverless";
const BASE = "http://localhost:3000", MOCK = "http://127.0.0.1:9100";
const sql = neon(process.env.DATABASE_URL);
let pass = 0, failn = 0;
const ok = (c, name, extra = "") => { if (c) pass++; else failn++; console.log(`${c ? "PASS" : "FAIL"}  ${name}${c ? "" : "  <- " + extra}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ipn = 0; const ip = () => `10.0.${Date.now() % 250}.${++ipn % 250}`;
const call = async (path, { method = "GET", body, headers = {}, raw, ipaddr } = {}) => {
  const h = { "x-forwarded-for": ipaddr ?? ip(), ...headers };
  if (body && !raw) h["content-type"] = "application/json";
  const res = await fetch(BASE + path, { method, headers: h, body: raw ?? (body ? JSON.stringify(body) : undefined), redirect: "manual" });
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, headers: res.headers, text, json: j };
};
const mock = async () => (await fetch(MOCK + "/__received")).json();
await fetch(MOCK + "/__reset");

const line = { id: "l1", modelId: "gpt-6.2-sol", requestsPerMonth: 100000, avgInputTokens: 2000, avgOutputTokens: 400, task: "chat", quality: "good-enough", cachedPrefixShare: 0.6, deferrableShare: 0.3 };

console.log("\n== reports ==");
let r = await call("/api/reports", { method: "POST", body: { lines: [line] } });
ok(r.status === 201 && /^[2-9a-km-np-z]{10}$/.test(r.json?.id), "POST /api/reports creates a report with a 10-char id", r.text);
const reportId = r.json?.id;
r = await call("/api/reports", { method: "POST", body: { lines: [{ ...line, modelId: "nope" }] } });
ok(r.status === 400, "rejects unknown model id", r.text);
r = await call("/api/reports", { method: "POST", raw: "{bad" });
ok(r.status === 400, "rejects broken JSON");
r = await call("/api/reports/" + reportId);
ok(r.status === 200 && r.json.result.annualSaving > 0 && /s-maxage/.test(r.headers.get("cache-control") ?? ""), "GET public report with edge cache header", r.text.slice(0, 200));
ok(!/email|company/i.test(r.text), "public report contains no email/company fields");
const [stored] = await sql`select result from reports where id=${reportId}`;
ok(Math.abs(stored.result.monthlySaving - (stored.result.currentMonthly - stored.result.optimisedMonthly)) < 1e-6, "stored engine result is consistent");
r = await call("/api/reports/zzzzzzzzzz");
ok(r.status === 404, "unknown id is 404");
r = await call("/api/reports/../etc");
ok(r.status === 404, "malformed id is 404");

console.log("\n== csv import ==");
const csv = "date,model,num_model_requests,input_tokens,output_tokens,input_cached_tokens\n2026-11-01,gpt-6.2-sol-2026-10-01,1000,2000000,300000,500000\n2026-11-02,gpt-6.2-sol-2026-10-01,1000,2000000,300000,500000\n";
const form = (content, name = "usage.csv", type = "text/csv") => { const f = new FormData(); f.append("file", new Blob([content], { type }), name); return f; };
let fd = form(csv);
r = await fetch(BASE + "/api/import", { method: "POST", body: fd, headers: { "x-forwarded-for": ip() } }).then(async (x) => ({ status: x.status, json: await x.json() }));
ok(r.status === 200 && r.json.lines[0].requestsPerMonth === 30000 && r.json.lines[0].cachedPrefixShare === 0.25, "import returns measured lines", JSON.stringify(r.json).slice(0, 200));
r = await fetch(BASE + "/api/import", { method: "POST", body: form("a,b\n1,2"), headers: { "x-forwarded-for": ip() } }).then(async (x) => ({ status: x.status, json: await x.json() }));
ok(r.status === 422 && /Expected a usage export/.test(r.json.error.message), "unknown columns rejected with expected list");
r = await fetch(BASE + "/api/import", { method: "POST", body: form("x", "notes.pdf", "application/pdf"), headers: { "x-forwarded-for": ip() } }).then(async (x) => ({ status: x.status, json: await x.json() }));
ok(r.status === 415, "wrong file type rejected");
r = await fetch(BASE + "/api/import", { method: "POST", body: form("a".repeat(5 * 1024 * 1024 + 10)), headers: { "x-forwarded-for": ip() } }).then(async (x) => ({ status: x.status }));
ok(r.status === 413, "file over 5 MB rejected");

console.log("\n== intake (mock Gemini) ==");
r = await call("/api/intake", { method: "POST", body: { text: "A support bot on a GPT-class model with 40k chats a month and a nightly job tagging 200k tickets." } });
ok(r.status === 200 && r.json.lines.length === 2 && r.json.lines[0].inferred.includes("avgInputTokens"), "intake returns validated lines with inferred marks", r.text.slice(0, 200));
const gem = (await mock()).received.find((x) => x.path?.startsWith("/gemini/"));
ok(gem && gem.geminiKeyHeader === (process.env.GEMINI_API_KEY ?? "t") && !gem.urlHasKey, "Gemini key sent in a header, never in the URL", JSON.stringify(gem));
const day = new Date().toISOString().slice(0, 10);
const [sp] = await sql`select spent_micros from llm_spend where day=${day}`;
ok(sp && Number(sp.spent_micros) > 0 && Number(sp.spent_micros) < 20000, "spend reserved in llm_spend (worst case at Gemini Flash list price)", JSON.stringify(sp));
r = await call("/api/intake", { method: "POST", body: { text: "short" } });
ok(r.status === 400, "too-short text rejected");
r = await call("/api/intake", { method: "POST", body: { text: "x".repeat(2001) } });
ok(r.status === 400, "text over 2,000 chars rejected");
await sql`update llm_spend set spent_micros = 3999999 where day=${day}`;
r = await call("/api/intake", { method: "POST", body: { text: "A chatbot with 10k chats a month on a GPT model." } });
ok(r.status === 429 && r.json.error.code === "daily_cap" && r.json.fallback === "form", "daily cap refuses and falls back to form", r.text);
const [sp2] = await sql`select spent_micros from llm_spend where day=${day}`;
ok(Number(sp2.spent_micros) <= 4_000_000, "stored spend never passes the cap", String(sp2.spent_micros));
await sql`delete from llm_spend where day=${day}`;
const ipA = "172.16.1.1"; let codes = [];
for (let i = 0; i < 7; i++) codes.push((await call("/api/intake", { method: "POST", ipaddr: ipA, body: { text: "A chatbot with 10k chats a month on a GPT model." } })).status);
ok(codes.slice(0, 5).every((c) => c === 200) && codes[5] === 429, "per-IP intake limit is 5 a minute", codes.join(","));

console.log("\n== leads + email ==");
r = await call("/api/leads", { method: "POST", body: { email: "Dev@Example.com", company: "Acme", role: "CTO", spendBand: "5k-20k", reportId } });
ok(r.status === 200 && r.json.saved && r.json.emailed, "lead saved and report email sent", r.text);
const [lead] = await sql`select email, company, emailed_at from leads where report_id=${reportId}`;
ok(lead?.email === "dev@example.com" && lead.company === "Acme" && lead.emailed_at, "lead row stored, email lower-cased", JSON.stringify(lead));
let m = await mock();
ok(m.emails.some((e) => e.to[0] === "dev@example.com" && e.text.includes("/r/" + reportId)), "email carries the report link");
r = await call("/api/leads", { method: "POST", body: { email: "not-an-email", reportId } });
ok(r.status === 400, "invalid email rejected");
r = await call("/api/leads", { method: "POST", body: { email: "a@b.co", reportId: "zzzzzzzzzz" } });
ok(r.status === 404, "lead for unknown report is 404");
r = await call("/api/reports/" + reportId);
ok(!r.text.includes("Acme") && !r.text.includes("dev@example.com"), "public report still shows no lead data");

console.log("\n== sign-in link ==");
const email = `owner${Date.now()}@example.com`;
r = await call("/api/auth/link", { method: "POST", body: { email } });
ok(r.status === 200 && r.json.sent, "sign-in link requested");
m = await mock();
const mail = m.emails.find((e) => e.to[0] === email);
const token = mail?.text.match(/token=([\w-]+)/)?.[1];
ok(!!token, "link emailed with a token");
const [hashRow] = await sql`select token_hash from sign_in_links order by created_at desc limit 1`;
ok(hashRow && !hashRow.token_hash.includes(token) && hashRow.token_hash.length === 64, "only a SHA-256 hash is stored");
r = await call("/api/auth/verify?token=" + token);
ok(r.status === 303 && /\/connect\?token=/.test(r.headers.get("location")) && !r.headers.get("set-cookie"), "opening the link only shows the confirm step (mail scanners can't use it up)", `${r.status} ${r.headers.get("location")}`);
r = await call("/api/auth/verify", { method: "POST", body: { token }, headers: { origin: "https://evil.example" } });
ok(r.status === 303 && /status=invalid/.test(r.headers.get("location")) && !r.headers.get("set-cookie"), "a form on another site can't use the link");
r = await call("/api/auth/verify", { method: "POST", body: { token } });
const cookie = r.headers.get("set-cookie")?.split(";")[0];
ok(r.status === 303 && /status=verified/.test(r.headers.get("location")) && /^tm_session=/.test(cookie ?? ""), "verify sets a session cookie and redirects", `${r.status} ${r.headers.get("location")}`);
ok(/HttpOnly/.test(r.headers.get("set-cookie")) && /Secure/.test(r.headers.get("set-cookie")), "cookie is HttpOnly and Secure");
r = await call("/api/auth/verify", { method: "POST", body: { token } });
ok(r.status === 303 && /status=expired/.test(r.headers.get("location")), "a link works only once");
r = await call("/api/auth/verify?token=short");
ok(/status=invalid/.test(r.headers.get("location")), "garbage token is invalid");
const [u] = await sql`select verified_at from users where email=${email}`;
ok(!!u?.verified_at, "user marked verified");
let c2 = [];
for (let i = 0; i < 4; i++) c2.push((await call("/api/auth/link", { method: "POST", body: { email: `limit${Date.now()}@example.com`.replace(/\d+@/, "x@") } })).status);
ok(c2[3] === 429 && c2.slice(0, 3).every((x) => x === 200), "3 links an hour per email", c2.join(","));

console.log("\n== connections (usage key) ==");
const auth = { cookie };
r = await call("/api/connections");
ok(r.status === 401, "connections need a session");
r = await call("/api/connections", { method: "POST", headers: auth, body: { provider: "anthropic", key: "sk-ant-api03-abcdefghijklmnopqrstuvwx" } });
ok(r.status === 422 && r.json.error.code === "not_admin_key", "non-admin Anthropic key refused before any call");
r = await call("/api/connections", { method: "POST", headers: auth, body: { provider: "openai", key: "sk-regularkeyregularkeyregularkey" } });
ok(r.status === 422 && r.json.error.code === "key_rejected", "provider-rejected key refused", r.text);
const adminKey = "sk-admin-TESTKEY1234567890abcd";
r = await call("/api/connections", { method: "POST", headers: auth, body: { provider: "openai", key: adminKey } });
ok(r.status === 201 && r.json.synced && r.json.reportId && r.json.connection.last4 === "abcd", "connect: tested, 30 days pulled, report created", r.text.slice(0, 300));
ok(!r.text.includes(adminKey), "response never contains the key");
const connId = r.json.connection.id;
const [cRow] = await sql`select encrypted_key, last4 from usage_connections where id=${connId}`;
ok(cRow.encrypted_key.startsWith("v1.") && !cRow.encrypted_key.includes("TESTKEY"), "key is stored encrypted (AES-GCM payload)");
const [{ n }] = await sql`select count(*)::int n from usage_daily where connection_id=${connId}`;
ok(n === 3, "usage_daily filled", String(n));
const [lr] = await sql`select lines from reports where id=${r.json.reportId}`;
ok(lr.lines[0].modelId === "gpt-6.2-sol" && lr.lines[0].requestsPerMonth === 30000, "report built from measured usage");
r = await call("/api/connections", { headers: auth });
ok(r.status === 200 && r.json.connections.length === 1 && !r.text.includes("encrypted") && !r.text.includes("TESTKEY"), "list shows last4 only");
r = await call("/api/connections/sync", { method: "POST", headers: auth, body: { id: connId } });
ok(r.status === 200 && r.json.synced, "sync now works", r.text);
const [{ n: n2 }] = await sql`select count(*)::int n from usage_daily where connection_id=${connId}`;
ok(n2 === 3, "re-sync is idempotent (no doubled rows)", String(n2));
r = await call("/api/cron/sync");
ok(r.status === 401, "cron refuses without secret");
r = await call("/api/cron/sync", { headers: { authorization: "Bearer wrong" } });
ok(r.status === 401, "cron refuses wrong secret");
r = await call("/api/cron/sync", { headers: { authorization: "Bearer " + process.env.CRON_SECRET } });
ok(r.status === 200 && r.json.synced >= 1, "cron runs with the secret", r.text);
// anthropic connection: no request counts
r = await call("/api/connections", { method: "POST", headers: auth, body: { provider: "anthropic", key: "sk-ant-admin01-TESTKEYabcdefghij" } });
ok(r.status === 201 && r.json.reportId === null && r.json.summary.missingRequestCounts.includes("claude-haiku-5-5"), "Anthropic: no report without request counts, flagged honestly", r.text.slice(0, 300));
const anthId = r.json.connection.id;
r = await call("/api/connections?id=" + connId, { method: "DELETE", headers: { cookie } });
ok(r.status === 200, "delete connection");
const [{ n: n3 }] = await sql`select count(*)::int n from usage_daily where connection_id=${connId}`;
ok(n3 === 0, "deleting the key deletes its usage data");
await call("/api/connections?id=" + anthId, { method: "DELETE", headers: auth });
// another user cannot touch it
const other = `other${Date.now()}@example.com`;
await call("/api/auth/link", { method: "POST", body: { email: other } });
const tok2 = (await mock()).emails.find((e) => e.to[0] === other).text.match(/token=([\w-]+)/)[1];
const cookie2 = (await call("/api/auth/verify", { method: "POST", body: { token: tok2 } })).headers.get("set-cookie").split(";")[0];
r = await call("/api/connections", { method: "POST", headers: auth, body: { provider: "openai", key: adminKey } });
const c3 = r.json.connection.id;
r = await call("/api/connections?id=" + c3, { method: "DELETE", headers: { cookie: cookie2 } });
ok(r.status === 404, "another user cannot delete my connection");
await call("/api/connections?id=" + c3, { method: "DELETE", headers: auth });
r = await call("/api/connections", { headers: { cookie: cookie.replace(/.$/, "x") } });
ok(r.status === 401, "tampered cookie rejected");

console.log("\n== proxy ==");
r = await call("/api/proxy/keys", { method: "POST", headers: auth });
ok(r.status === 201 && r.json.key.startsWith("tm_"), "proxy key created, shown once", r.text);
const pk = r.json.key, pkId = r.json.id;
const [pkRow] = await sql`select key_hash, last4 from proxy_keys where id=${pkId}`;
ok(pkRow.key_hash.length === 64 && !pkRow.key_hash.includes(pk), "proxy key stored as hash only");
r = await call("/api/proxy/keys", { headers: auth });
ok(!r.text.includes(pk), "listing never returns the raw key");
const oa = (extra = {}) => ({ "x-tallymind-key": pk, authorization: "Bearer sk-USERS-OWN-PROVIDER-KEY", cookie, ...extra });
r = await call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: { authorization: "Bearer x" }, body: { model: "gpt-6.2-sol", messages: [] } });
ok(r.status === 401 && r.json.error.code === "missing_proxy_key", "no Tallymind key -> 401");
r = await call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: { "x-tallymind-key": "tm_bogus", authorization: "Bearer x" }, body: { model: "gpt-6.2-sol" } });
ok(r.status === 401 && r.json.error.code === "bad_proxy_key", "unknown Tallymind key -> 401");
r = await call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: { "x-tallymind-key": pk }, body: { model: "gpt-6.2-sol" } });
ok(r.status === 401 && r.json.error.code === "missing_provider_key", "caller must send their own provider key");
r = await call("/api/proxy/openai/v1/files", { method: "POST", headers: oa(), body: {} });
ok(r.status === 404, "unsupported endpoint refused");
await fetch(MOCK + "/__reset");
r = await call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: oa(), body: { model: "gpt-6.2-sol", messages: [{ role: "user", content: "SECRET PROMPT TEXT" }] } });
ok(r.status === 200 && r.json.choices[0].message.content === "PRIVATE ANSWER TEXT", "non-stream OpenAI call passes through unchanged");
await sleep(2500);
m = await mock();
const seen = m.received.at(-1);
ok(seen.headers.authorization === "Bearer sk-USERS-OWN-PROVIDER-KEY", "caller's own provider key forwarded");
ok(!seen.headers["x-tallymind-key"] && !seen.headers.cookie, "Tallymind key and cookies not forwarded upstream", JSON.stringify(seen.headers));
let [row] = await sql`select model, input_tokens, output_tokens, cost_micros, status from proxy_requests where proxy_key_id=${pkId} order by id desc limit 1`;
ok(row?.cost_micros == 4_000_000 && row.input_tokens === 1_000_000, "cost logged exactly: 1M in x $2 + 200k out x $10 = $4.00", JSON.stringify(row));

r = await call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: oa(), body: { model: "gpt-6.2-sol", stream: true, messages: [{ role: "user", content: "hi" }] } });
ok(r.status === 200 && r.text.includes("PRIVATE ANSWER TEXT") && r.text.includes("[DONE]"), "streamed OpenAI response passes through intact");
await sleep(2500);
m = await mock();
ok(m.received.at(-1).stream_options?.include_usage === true, "include_usage injected for streamed chat");
[row] = await sql`select input_tokens, cached_tokens, output_tokens, cost_micros from proxy_requests where proxy_key_id=${pkId} order by id desc limit 1`;
ok(row.cost_micros == 3240 && row.cached_tokens === 400, "streamed OpenAI usage metered (600x2 + 400x0.1 + 200x10 = 3240 micro$)", JSON.stringify(row));

r = await call("/api/proxy/anthropic/v1/messages", { method: "POST", headers: { "x-tallymind-key": pk, "x-api-key": "sk-ant-USERS-OWN", "anthropic-version": "2023-06-01" }, body: { model: "claude-haiku-5-5", stream: true, max_tokens: 10, messages: [{ role: "user", content: "hi" }] } });
ok(r.status === 200 && r.text.includes("PRIVATE ANSWER TEXT"), "streamed Anthropic response passes through");
await sleep(2500);
[row] = await sql`select input_tokens, cached_tokens, output_tokens, cost_micros from proxy_requests where proxy_key_id=${pkId} and provider='anthropic' order by id desc limit 1`;
ok(row.input_tokens === 100 && row.cached_tokens === 75 && row.output_tokens === 42 && row.cost_micros == 24, "streamed Anthropic metered (25x0.1 + 75x0.01 + 42x0.5 = 24 micro$)", JSON.stringify(row));

// routing
r = await call("/api/proxy/keys", { method: "PATCH", headers: auth, body: { id: pkId, routingRule: { enabled: true, maxInputTokens: 500, targetModelId: "gpt-6-luna" } } });
ok(r.status === 200, "routing rule saved");
await call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: oa(), body: { model: "gpt-6.2-sol", messages: [{ role: "user", content: "short" }] } });
await call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: oa(), body: { model: "gpt-6.2-sol", messages: [{ role: "user", content: "long ".repeat(1000) }] } });
await sleep(3000);
m = await mock(); const [shortSeen, longSeen] = m.received.slice(-2);
ok(shortSeen.model === "gpt-6-luna" && longSeen.model === "gpt-6.2-sol", "short request routed to cheaper model, long one left alone", `${shortSeen.model} / ${longSeen.model}`);
const rows = await sql`select model, routed_from from proxy_requests where proxy_key_id=${pkId} order by id desc limit 2`;
ok(rows.some((x) => x.model === "gpt-6-luna" && x.routed_from === "gpt-6.2-sol"), "routed_from recorded", JSON.stringify(rows));
r = await call("/api/proxy/keys", { method: "PATCH", headers: auth, body: { id: pkId, routingRule: { enabled: true, maxInputTokens: 500, targetModelId: "claude-haiku-5-5" } } });
await call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: oa(), body: { model: "gpt-6.2-sol", messages: [] } });
await sleep(2000);
m = await mock();
ok(m.received.at(-1).model === "gpt-6.2-sol", "cross-provider routing target ignored");
await call("/api/proxy/keys", { method: "PATCH", headers: auth, body: { id: pkId, routingRule: null } });

// no content stored
const dump = JSON.stringify(await sql`select * from proxy_requests where proxy_key_id=${pkId}`);
ok(!dump.includes("PRIVATE ANSWER") && !dump.includes("SECRET PROMPT") && !dump.includes("USERS-OWN"), "proxy_requests holds no prompt, answer or provider key");

// stats
r = await call("/api/proxy/stats?id=" + pkId, { headers: auth });
ok(r.status === 200 && r.json.totals.requests >= 5 && r.json.perModel.length >= 2 && r.json.recent.length >= 5 && r.json.totals.spendUsd > 4, "stats: totals, per model, recent log", r.text.slice(0, 300));
ok(r.json.recommended && r.json.recommended.monthlySaving >= 0, "stats: what-if from the engine on measured traffic", JSON.stringify(r.json.recommended));
r = await call("/api/proxy/stats?id=" + pkId, { headers: { cookie: cookie2 } });
ok(r.status === 404, "another user cannot read my stats");
r = await call("/api/proxy/stats?id=" + pkId);
ok(r.status === 401, "stats need a session");

// rate limit 60/min per proxy key
// Sent concurrently so all 70 land in one fixed one-minute window; sequential calls can straddle a boundary.
const statuses = await Promise.all(Array.from({ length: 70 }, () => call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: oa(), body: { model: "gpt-6-luna", messages: [] } }).then((x) => x.status)));
ok(statuses.includes(429), "per-key proxy limit (60/min) kicks in", `${statuses.filter((s) => s === 200).length} ok, ${statuses.filter((s) => s === 429).length} limited`);

// revoke
r = await call("/api/proxy/keys?id=" + pkId, { method: "DELETE", headers: auth });
ok(r.status === 200, "revoke proxy key");
r = await call("/api/proxy/openai/v1/chat/completions", { method: "POST", headers: oa(), body: { model: "gpt-6-luna" } });
ok(r.status === 401, "revoked key stops working");

console.log("\n== reports rate limit ==");
const ipR = "172.16.9.9"; let rc = [];
for (let i = 0; i < 23; i++) rc.push((await call("/api/reports", { method: "POST", ipaddr: ipR, body: { lines: [line] } })).status);
ok(rc.slice(0, 20).every((c) => c === 201) && rc.slice(20).every((c) => c === 429), "20 reports a minute per IP", rc.join(","));

console.log("\n== account: report-email limit, sign out, delete ==");
let le = [];
for (let i = 0; i < 4; i++) le.push((await call("/api/leads", { method: "POST", ipaddr: `172.16.7.${i}`, body: { email: "flood@example.com", reportId } })).status);
ok(le.slice(0, 3).every((c) => c === 200) && le[3] === 429, "3 report emails an hour per address", le.join(","));
await call("/api/leads", { method: "POST", ipaddr: "172.16.8.1", body: { email: other, reportId } });
r = await call("/api/account", { headers: { cookie: cookie2 } });
ok(r.status === 200 && r.json.email === other && r.json.savedReportEmails === 1, "account lists the email and its report-email requests", r.text);
r = await call("/api/auth/signout", { method: "POST" });
ok(/tm_session=;/.test(r.headers.get("set-cookie") ?? "") && /Max-Age=0/.test(r.headers.get("set-cookie") ?? ""), "sign out clears the cookie");
r = await call("/api/account", { method: "DELETE", headers: { cookie: cookie2 } });
ok(r.status === 200 && r.json.deleted, "delete everything for an email");
const [{ n: nu }] = await sql`select count(*)::int n from users where email=${other}`;
const [{ n: nl }] = await sql`select count(*)::int n from leads where email=${other}`;
ok(nu === 0 && nl === 0, "user row and report-email rows are gone", `${nu} ${nl}`);
r = await call("/api/account", { headers: { cookie: cookie2 } });
ok(r.status === 401, "the old session no longer works after delete");

console.log(`\n${pass} passed, ${failn} failed`);
process.exit(failn ? 1 : 0);
