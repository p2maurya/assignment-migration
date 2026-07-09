import type { RequestHandler } from './$types';
import { proxyToBackend, joinPath } from '$lib/server/proxy';

const handler: RequestHandler = (event) => proxyToBackend(event, joinPath('/config', event.params.rest));

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
