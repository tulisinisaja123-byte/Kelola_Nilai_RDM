import type { IncomingMessage, ServerResponse } from "node:http";
import { getAiStatusPayload } from "../../server/aiCpAtpService.js";

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");

  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, error: "Method not allowed" }));
    return;
  }

  try {
    const payload = await getAiStatusPayload();
    res.statusCode = 200;
    res.end(JSON.stringify(payload));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memeriksa status AI server.";
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        configured: false,
        available: false,
        activeProvider: null,
        providers: { groq: false, openai: false, gemini: false, ollama: false },
        error: message,
      }),
    );
  }
}
