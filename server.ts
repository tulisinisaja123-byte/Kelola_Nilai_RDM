import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateTpPayload, getAiStatusPayload } from "./server/aiCpAtpService.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/api/gemini/status", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const payload = await getAiStatusPayload();
  res.json(payload);
});

app.post("/api/gemini/generate-tp", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const result = await generateTpPayload((req.body || {}) as Record<string, unknown>);
  res.status(200).json(result);
});

app.all("/api/*", (_req, res) => {
  res.status(404).json({ ok: false, error: "Endpoint API tidak ditemukan." });
});

async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    process.env.DISABLE_HMR = "true";
    const vite = await import("vite");
    const viteServer = await vite.createServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: "spa",
    });

    app.get("/@vite/client", async (req, res, next) => {
      try {
        const result = await viteServer.transformRequest(req.originalUrl);
        if (!result) return next();
        const patched = result.code.replace(
          /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
          "const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });",
        );
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(viteServer.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  if (!process.env.VERCEL) {
    const PORT = 3000;
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server Daftar Nilai RDM berjalan pada http://localhost:${PORT}`);
    });
  }
}

setupServer();

export default app;
