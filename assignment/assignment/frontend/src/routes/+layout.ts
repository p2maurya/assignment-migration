// Full SPA mode: every page is rendered client-side only, and the whole
// app is exported as static files (see adapter config in vite.config.ts)
// that the Bun backend serves directly with an index.html fallback for
// client-side routing.
export const ssr = false;
export const prerender = false;
