import { Hono } from "hono";

const app = new Hono();

// Old public/ folder removed — frontend is now the separate SvelteKit
// app in ../frontend. This backend is API-only.
app.get("/", (c) =>
  c.json({ success: true, message: "Bulk Email Sender API. Frontend runs separately in ../frontend." })
);

export default app;
