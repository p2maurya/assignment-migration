<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { authApi } from '$lib/api';
	import { authStatus, setAuthenticated, setGuest } from '$lib/stores/auth';

	let { children } = $props();

	onMount(async () => {
		try {
			const res = await authApi.me();
			if (res.success && res.user) {
				setAuthenticated(res.user);
			} else {
				setGuest();
				goto('/login');
			}
		} catch {
			setGuest();
			goto('/login');
		}
	});
</script>

{#if $authStatus === 'unknown'}
	<div class="loading-screen">
		<div class="spinner spinner-dark"></div>
		<p>Checking your session…</p>
	</div>
{:else if $authStatus === 'authenticated'}
	{@render children()}
{/if}

<style>
	.loading-screen {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 14px;
		min-height: 60vh;
		color: var(--text-muted);
	}

	.spinner {
		width: 28px;
		height: 28px;
	}
</style>
