import type { RequestHandler } from './$types';
import { proxyToBackend } from '$lib/server/proxy';

// Only POST is proxied here — GET /send is intentionally left alone so
// SvelteKit falls through to +page.svelte (the Compose page) for normal
// browser navigation.
export const POST: RequestHandler = (event) => proxyToBackend(event, '/send');
