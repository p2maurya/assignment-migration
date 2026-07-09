// src/lib/stores/toast.ts
import { writable } from 'svelte/store';
import type { Toast, ToastKind } from '$lib/types';

export const toasts = writable<Toast[]>([]);

let nextId = 1;

function push(kind: ToastKind, message: string, timeout = 4000) {
	const id = nextId++;
	toasts.update((all) => [...all, { id, kind, message }]);
	if (timeout > 0) {
		setTimeout(() => dismiss(id), timeout);
	}
}

export function dismiss(id: number) {
	toasts.update((all) => all.filter((t) => t.id !== id));
}

export const toast = {
	success: (message: string) => push('success', message),
	error: (message: string) => push('error', message),
	info: (message: string) => push('info', message)
};
