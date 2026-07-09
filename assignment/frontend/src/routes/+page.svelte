<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { authApi } from '$lib/api';
	import { setAuthenticated, setGuest } from '$lib/stores/auth';

	onMount(async () => {
		try {
			const res = await authApi.me();
			if (res.success && res.user) {
				setAuthenticated(res.user);
				goto('/send');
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

<div class="splash">
	<div class="spinner spinner-dark"></div>
	<p>Loading Bulk Email Sender…</p>
</div>

<style>
	.splash {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 14px;
		color: var(--text-muted);
	}
	.spinner {
		width: 28px;
		height: 28px;
	}
</style>
