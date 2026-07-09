// src/lib/stores/auth.ts
import { writable } from 'svelte/store';
import type { User } from '$lib/types';

export type AuthStatus = 'unknown' | 'authenticated' | 'guest';

export const currentUser = writable<User | null>(null);
export const authStatus = writable<AuthStatus>('unknown');

export function setAuthenticated(user: User) {
	currentUser.set(user);
	authStatus.set('authenticated');
}

export function setGuest() {
	currentUser.set(null);
	authStatus.set('guest');
}
