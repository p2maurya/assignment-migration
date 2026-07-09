import type { RequestHandler } from './$types';
import { proxyToBackend } from '$lib/server/proxy';

export const DELETE: RequestHandler = (event) => proxyToBackend(event, `/scheduled-jobs/${event.params.id}`);
