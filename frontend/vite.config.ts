import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Local dev only: forwards API calls straight to the Bun backend running
// on port 3000. In production this file's proxy config is unused —
// the built static site is served directly by the Bun backend on the
// same origin/port (see ../assignment/src/routes/index.ts), so there is
// no cross-origin/cookie concern there at all.
const backendTarget = 'http://localhost:3000';

const apiOnlyPaths = [
	'/auth',
	'/config',
	'/report',
	'/scheduled-jobs',
	'/batch-status',
	'/batch-pause',
	'/batch-resume',
	'/batch-cancel',
	'/parse-excel',
	'/provider-info',
	'/test-notification',
	'/user',
	'/health'
];

function bypassForPageNavigations(req: { headers: Record<string, string | string[] | undefined>; url?: string }) {
	const accept = req.headers['accept'];
	const acceptsHtml = typeof accept === 'string' && accept.includes('text/html');
	return acceptsHtml ? req.url : undefined;
}

const proxy: Record<string, import('vite').ProxyOptions> = {};
for (const path of apiOnlyPaths) {
	proxy[path] = { target: backendTarget, changeOrigin: true };
}
// /send and /dashboard are both API paths (POST /send) and SvelteKit
// pages — only proxy non-navigation requests to those two.
for (const path of ['/send', '/dashboard']) {
	proxy[path] = {
		target: backendTarget,
		changeOrigin: true,
		bypass: (req) => bypassForPageNavigations(req as never)
	};
}

export default defineConfig({
	server: { proxy },

	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({
				pages: 'build',
				assets: 'build',
				fallback: 'index.html', // SPA mode — client-side routing handles the rest
				precompress: false,
				strict: false
			})
		})
	]
});
