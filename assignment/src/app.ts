// src/app.ts
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { serveStatic } from "hono/bun";
import { mkdir, readFile } from "fs/promises";
import { existsSync } from "fs";
import { config } from "dotenv";

// Import middleware
import { authMiddleware } from "./middleware/auth";

// Import routes
import indexRoutes from "./routes/index";
import authRoutes from "./routes/auth";
import sendRoutes from "./routes/send";
import reportRoutes from "./routes/report";
import configRoutes from "./routes/config";
import dashboardRoutes from "./routes/dashboard";

// Load environment variables
config();

const app = new Hono();

// Middleware
app.use(
  "*",
  cors({
    origin: [
      "http://localhost:5173",
      "https://assignment-migration-2.onrender.com"
    ],
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"]
  })
);
app.use("*", logger());

// The built SvelteKit SPA (see ../frontend, built via `npm run build`,
// copied here as ./frontend-dist during deploy — see README for the
// exact build command). Its own JS handles routing/auth client-side by
// calling /auth/me, so static assets and page navigations must be
// reachable without a session first.
const FRONTEND_DIR = "./frontend-dist";
app.use("/_app/*", serveStatic({ root: FRONTEND_DIR }));
app.use("/robots.txt", serveStatic({ root: FRONTEND_DIR }));
app.use("/favicon.svg", serveStatic({ root: FRONTEND_DIR }));

// Apply authentication middleware to API routes only
app.use("*", async (c, next) => {
  const path = c.req.path;
  const method = c.req.method;

  // Always-public paths: auth endpoints, health check, root info, static assets
  const publicPaths = ["/auth/", "/favicon.ico", "/health"];
  if (path === "/" || publicPaths.some((p) => path.startsWith(p))) {
    return await next();
  }

  // A plain browser page navigation (not a fetch()/XHR call) is handled
  // by the SPA itself — let it through so notFound() below can serve
  // the SPA shell. The SvelteKit app's AuthGuard checks the session
  // client-side and redirects to /login if needed.
  const accept = c.req.header("accept") || "";
  if (method === "GET" && accept.includes("text/html")) {
    return await next();
  }

  // Everything else (POST/PUT/DELETE and JSON fetch calls) requires a
  // valid session.
  return await authMiddleware(c, next);
});

// Initialize directories
async function initializeDirectories() {
  const dirs = ["./uploads", "./logs", "./data"];
  for (const dir of dirs) {
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true });
    }
  }
}

// Routes
app.route("/", authRoutes); // Auth routes (login, register, logout)
app.route("/", indexRoutes); // Root info endpoint
app.route("/", sendRoutes); // Email sending functionality
app.route("/", reportRoutes); // Reports and analytics
app.route("/", configRoutes); // User SMTP configurations
app.route("/", dashboardRoutes);

// Health check
app.get("/health", (c) => {
  return c.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    version: "2.0.0-with-auth",
  });
});

// User info endpoint (for frontend)
app.get("/user/info", async (c) => {
  try {
    const token = c.req.cookie("session_token");
    if (!token) {
      return c.json({ success: false, message: "Not authenticated" }, 401);
    }

    const { userDatabase } = await import("./services/userDatabase");
    const user = userDatabase.validateSession(token);
    if (!user) {
      return c.json({ success: false, message: "Session expired" }, 401);
    }

    return c.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    return c.json({ success: false, message: "Error fetching user info" }, 500);
  }
});

// 404 handler
app.notFound(async (c) => {
  const accept = c.req.header("accept") || "";
  if (c.req.method === "GET" && accept.includes("text/html")) {
    try {
      const html = await readFile(`${FRONTEND_DIR}/index.html`, "utf-8");
      return c.html(html);
    } catch {
      // frontend-dist not present (e.g. running backend standalone) —
      // fall through to the JSON response below.
    }
  }
  return c.json(
    { success: false, message: "Endpoint not found." },
    404
  );
});

// Error handler
app.onError((err, c) => {
  console.error("Application error:", err);

  // If it's an authentication error, return JSON (frontend handles login)
  if (
    err.message.includes("Authentication") ||
    err.message.includes("Session")
  ) {
    return c.json({ success: false, message: "Authentication required" }, 401);
  }

  return c.json(
    {
      message: "Internal Server Error",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    },
    500
  );
});

// Initialize and start server
const port = process.env.PORT || 3000;

console.log("🚀 Initializing Bulk Email Sender with User Management...");
await initializeDirectories();

// Display configuration status
console.log("\n📋 Configuration Status:");
if (process.env.SMTP_HOST) {
  console.log("✅ Global SMTP configuration found in environment variables");
  console.log(`   Host: ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`);
  console.log(`   User: ${process.env.SMTP_USER}`);
  console.log(`   From: ${process.env.FROM_EMAIL}`);
  console.log("   📝 Note: Users can create their own SMTP configurations");
} else {
  console.log("⚠️  No global SMTP configuration found in .env file");
  console.log("   📝 Users will need to configure their own SMTP settings");
}

console.log("\n🔐 Authentication Features:");
console.log("✅ User registration and login");
console.log("✅ Session-based authentication");
console.log("✅ User-specific SMTP configurations");
console.log("✅ Secure password hashing with Argon2");

console.log(`\n🌐 Server starting on port ${port}`);
console.log(`   🖥️  App: http://localhost:${port}`);

// Clean up expired sessions on startup
setTimeout(async () => {
  try {
    const { userDatabase } = await import("./services/userDatabase");
    userDatabase.cleanExpiredSessions();
    console.log("🧹 Cleaned expired sessions on startup");
  } catch (error) {
    console.error("Error cleaning expired sessions:", error);
  }
}, 1000);

export default {
  port,
  fetch: app.fetch,
};
