// Local stand-in for OpenAI, Anthropic and Resend (port 9100). Records what it receives so the e2e run can check for leaks.
import http from "node:http";
const received = []; // what upstream saw, for assertions
const emails = [];
const read = (req) => new Promise((r) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => r(b)); });
const json = (res, status, obj) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const raw = req.method === "POST" ? await read(req) : "";
  let body = {}; try { body = raw ? JSON.parse(raw) : {}; } catch {}
  const p = url.pathname;

  if (p === "/__received") return json(res, 200, { received, emails });
  if (p === "/__reset") { received.length = 0; emails.length = 0; return json(res, 200, {}); }

  if (p === "/resend/emails") { emails.push(body); return json(res, 200, { id: "e1" }); }

  // OpenAI usage API (admin key must start sk-admin)
  if (p === "/openai/v1/organization/usage/completions") {
    if (!/Bearer sk-admin/.test(req.headers.authorization ?? "")) return json(res, 401, {});
    const day = (n) => Math.floor((Date.now() - n * 86400000) / 86400000) * 86400;
    return json(res, 200, { data: [1, 2, 3].map((n) => ({ start_time: day(n), results: [{ model: "gpt-6.2-sol-2026-10-01", num_model_requests: 1000, input_tokens: 2_000_000, input_cached_tokens: 500_000, output_tokens: 300_000 }] })), has_more: false });
  }
  if (p === "/anthropic/v1/organizations/usage_report/messages") {
    if (!(req.headers["x-api-key"] ?? "").startsWith("sk-ant-admin")) return json(res, 401, {});
    return json(res, 200, { data: [{ starting_at: new Date(Date.now() - 86400000).toISOString(), results: [{ model: "claude-haiku-5-5", uncached_input_tokens: 100, cache_read_input_tokens: 800, cache_creation: { ephemeral_5m_input_tokens: 100 }, output_tokens: 50 }] }], has_more: false });
  }

  // Intake LLM (Gemini generateContent); the key must arrive in a header, not the URL
  if (p.startsWith("/gemini/models/") && p.endsWith(":generateContent")) {
    received.push({ path: p, geminiKeyHeader: req.headers["x-goog-api-key"], urlHasKey: req.url.includes("key=") });
    const lines = { lines: [
      { label: "Support bot", modelId: "gpt-6.2-sol", requestsPerMonth: 40000, avgInputTokens: 1800, avgOutputTokens: 300, task: "chat", quality: "good-enough", cachedPrefixShare: 0.5, deferrableShare: 0, inferred: ["avgInputTokens", "avgOutputTokens"] },
      { label: "Ticket tagging", modelId: "gpt-6.2-sol", requestsPerMonth: 200000, avgInputTokens: 600, avgOutputTokens: 20, task: "classification", quality: "cheapest", cachedPrefixShare: 0.3, deferrableShare: 1, inferred: ["avgInputTokens"] } ] };
    return json(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify(lines) }] } }] });
  }

  // Proxy upstreams
  if (p === "/openai/v1/chat/completions" || p === "/anthropic/v1/messages" || p === "/openai/v1/responses") {
    received.push({ path: p, model: body.model, stream: body.stream, stream_options: body.stream_options, headers: { authorization: req.headers.authorization, "x-api-key": req.headers["x-api-key"], "x-tallymind-key": req.headers["x-tallymind-key"], cookie: req.headers.cookie } });
    const anth = p.startsWith("/anthropic");
    if (body.stream) {
      res.writeHead(200, { "content-type": "text/event-stream" });
      if (anth) {
        res.write(`event: message_start\ndata: ${JSON.stringify({ type: "message_start", message: { model: body.model, usage: { input_tokens: 25, cache_read_input_tokens: 75, output_tokens: 1 } } })}\n\n`);
        res.write(`event: content_block_delta\ndata: ${JSON.stringify({ type: "content_block_delta", delta: { text: "PRIVATE ANSWER TEXT" } })}\n\n`);
        res.write(`event: message_delta\ndata: ${JSON.stringify({ type: "message_delta", usage: { output_tokens: 42 } })}\n\n`);
      } else {
        res.write(`data: ${JSON.stringify({ model: body.model, choices: [{ delta: { content: "PRIVATE ANSWER TEXT" } }] })}\n\n`);
        if (body.stream_options?.include_usage) res.write(`data: ${JSON.stringify({ model: body.model, choices: [], usage: { prompt_tokens: 1000, completion_tokens: 200, prompt_tokens_details: { cached_tokens: 400 } } })}\n\n`);
        res.write("data: [DONE]\n\n");
      }
      return res.end();
    }
    if (anth) return json(res, 200, { model: body.model, content: [{ type: "text", text: "PRIVATE ANSWER TEXT" }], usage: { input_tokens: 100, output_tokens: 50 } });
    return json(res, 200, { model: body.model, choices: [{ message: { content: "PRIVATE ANSWER TEXT" } }], usage: { prompt_tokens: 1_000_000, completion_tokens: 200_000, prompt_tokens_details: { cached_tokens: 0 } } });
  }
  json(res, 404, { error: "mock: no route " + p });
}).listen(9100, "127.0.0.1", () => console.log("mock on 9100"));
