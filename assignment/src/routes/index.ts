import { Hono } from "hono";
import { readFile } from "fs/promises";

const app = new Hono();

// The built SvelteKit SPA lives in ./frontend-dist at runtime (see
// app.ts and README for how it gets there during deploy).
app.get("/", async (c) => {
  try {
    const html = await readFile("./frontend-dist/index.html", "utf-8");
    return c.html(html);
  } catch {
    // frontend-dist not present (e.g. running the backend standalone
    // during local development) — fall back to a simple API info blob.
    return c.json({
      success: true,
      message: "Bulk Email Sender API. Frontend build not found at ./frontend-dist.",
    });
  }
});

export default app;
