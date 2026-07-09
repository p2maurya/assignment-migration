import adapter from '@sveltejs/adapter-auto';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type ProxyOptions } from 'vite';

// Every path below is served by the existing Hono backend
// (see ../assignment/src/routes). All requests are proxied to keep
// cookies same-origin during development.
const backendTarget = 'http://localhost:3000';

// Paths that only ever exist as API endpoints - safe to proxy outright.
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

// Paths that collide with a SvelteKit *page* of the same name
// (e.g. POST /send is a backend API, but /send is also our frontend route).
// A plain browser navigation (Accept: text/html) must fall through to
// SvelteKit instead of being proxied to the backend.
const sharedPagePaths = ['/send', '/dashboard'];

function bypassForPageNavigations(req: { headers: Record<string, string | string[] | undefined>; url?: string }) {
	const accept = req.headers['accept'];
	const acceptsHtml = typeof accept === 'string' && accept.includes('text/html');
	// Returning the original URL tells Vite's proxy middleware to skip
	// proxying and let SvelteKit's own middleware render the page instead.
	return acceptsHtml ? req.url : undefined;
}

const proxy: Record<string, ProxyOptions> = {};

for (const path of apiOnlyPaths) {
	proxy[path] = { target: backendTarget, changeOrigin: true };
}

for (const path of sharedPagePaths) {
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
			adapter: adapter()
		})
	]
});
