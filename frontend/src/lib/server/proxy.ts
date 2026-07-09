// src/lib/server/proxy.ts
//
// This app is deployed on a different domain than the backend (e.g. the
// frontend on Vercel, the backend on Render). Browsers won't send/accept
// the backend's session cookie across domains, so instead of the browser
// calling the backend directly, it calls THIS SvelteKit server, which
// forwards the request to the backend on the server side (no CORS or
// cookie restrictions apply to server-to-server calls) and relays the
// response — including Set-Cookie — straight back. From the browser's
// point of view, everything happens on one origin.
//
// Set BACKEND_URL in your deployment platform's environment variables
// (e.g. Vercel project settings) to your Render backend's URL, such as
// https://your-backend.onrender.com — no trailing slash.

import { env } from '$env/dynamic/private';
import type { RequestEvent } from '@sveltejs/kit';

const DEFAULT_BACKEND_URL = 'http://localhost:3000';

/** Joins a base path with an optional SvelteKit [...rest] param, avoiding trailing slashes. */
export function joinPath(base: string, rest?: string): string {
	return rest ? `${base}/${rest}` : base;
}

export async function proxyToBackend(event: RequestEvent, backendPath: string): Promise<Response> {
	const backendBase = env.BACKEND_URL || DEFAULT_BACKEND_URL;
	const target = new URL(backendPath + event.url.search, backendBase);

	const headers = new Headers(event.request.headers);
	headers.delete('host');
	headers.delete('content-length');
	headers.delete('connection');

	const hasBody = !['GET', 'HEAD'].includes(event.request.method);

	const init: RequestInit & { duplex?: 'half' } = {
		method: event.request.method,
		headers,
		body: hasBody ? event.request.body : undefined
	};
	if (hasBody) init.duplex = 'half';

	let backendRes: Response;
	try {
		backendRes = await fetch(target, init);
	} catch (err) {
		console.error(`Proxy error reaching backend at ${target}:`, err);
		return new Response(
			JSON.stringify({
				success: false,
				message: 'Could not reach the backend server. Please try again shortly.'
			}),
			{ status: 502, headers: { 'content-type': 'application/json' } }
		);
	}

	const resHeaders = new Headers(backendRes.headers);
	resHeaders.delete('content-encoding');
	resHeaders.delete('content-length');

	return new Response(backendRes.body, {
		status: backendRes.status,
		statusText: backendRes.statusText,
		headers: resHeaders
	});
}
