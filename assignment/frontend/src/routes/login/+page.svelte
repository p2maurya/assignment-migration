<script lang="ts">
	import { goto } from '$app/navigation';
	import { authApi, ApiError } from '$lib/api';
	import { setAuthenticated } from '$lib/stores/auth';
	import { toast } from '$lib/stores/toast';

	let email = $state('');
	let password = $state('');
	let loading = $state(false);
	let errorMsg = $state('');

	function validate() {
		if (!email.trim() || !password) {
			errorMsg = 'Email and password are required';
			return false;
		}
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			errorMsg = 'Please enter a valid email address';
			return false;
		}
		errorMsg = '';
		return true;
	}

	async function login(e: SubmitEvent) {
		e.preventDefault();
		if (!validate()) return;

		loading = true;
		try {
			const res = await authApi.login(email, password);
			if (res.success && res.user) {
				setAuthenticated(res.user);
				toast.success('Login successful! Redirecting…');
				goto('/send');
			} else {
				errorMsg = res.message || 'Login failed';
			}
		} catch (err) {
			errorMsg = err instanceof ApiError ? err.message : 'Network error. Please try again.';
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>Login · Bulk Email Sender</title>
</svelte:head>

<div class="auth-page">
	<div class="auth-card">
		<div class="header">
			<div class="brand-gradient-text logo">Email Sender</div>
			<p class="subtitle">Secure bulk email management</p>
		</div>

		<div class="tabs">
			<a href="/login" class="tab-button active">Sign In</a>
			<a href="/register" class="tab-button">Sign Up</a>
		</div>

		{#if errorMsg}
			<div class="alert" role="alert">{errorMsg}</div>
		{/if}

		<form onsubmit={login} novalidate>
			<div class="floating-label">
				<span class="icon">✉️</span>
				<input
					id="email"
					type="email"
					placeholder="Email Address"
					bind:value={email}
					autocomplete="email"
					required
				/>
			</div>

			<div class="floating-label">
				<span class="icon">🔒</span>
				<input
					id="password"
					type="password"
					placeholder="Password"
					bind:value={password}
					autocomplete="current-password"
					required
				/>
			</div>

			<button class="btn btn-primary submit" type="submit" disabled={loading}>
				{#if loading}<span class="spinner"></span> Signing in…{:else}➜ Sign In{/if}
			</button>
		</form>

		<p class="footer-text">Secure authentication with session management</p>
	</div>
</div>

<style>
	.auth-page {
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		padding: 20px;
	}

	.auth-card {
		background: rgba(255, 255, 255, 0.95);
		backdrop-filter: blur(10px);
		border-radius: var(--radius-lg);
		border: 1px solid rgba(255, 255, 255, 0.2);
		padding: 44px 40px;
		width: 100%;
		max-width: 440px;
		box-shadow: var(--shadow-md);
	}

	.header {
		text-align: center;
		margin-bottom: 24px;
	}

	.logo {
		font-size: 32px;
	}

	.subtitle {
		color: var(--text-muted);
		margin: 8px 0 0;
		font-size: 14px;
	}

	.tabs {
		display: flex;
		justify-content: center;
		gap: 8px;
		margin-bottom: 22px;
	}

	.tab-button {
		background: none;
		border: none;
		color: var(--text-muted);
		font-weight: 600;
		padding: 10px 22px;
		border-radius: 10px;
		text-decoration: none;
		font-size: 14px;
		transition: all 0.2s ease;
	}

	.tab-button.active {
		background: linear-gradient(45deg, #667eea, #764ba2);
		color: white;
	}

	.floating-label {
		position: relative;
		margin-bottom: 18px;
	}

	.floating-label .icon {
		position: absolute;
		left: 14px;
		top: 50%;
		transform: translateY(-50%);
		font-size: 14px;
		opacity: 0.7;
	}

	.floating-label input {
		padding-left: 40px;
		padding-top: 12px;
		padding-bottom: 12px;
	}

	.floating-label input:focus {
		border-color: #667eea;
		box-shadow: 0 0 0 0.2rem rgba(102, 126, 234, 0.25);
	}

	.submit {
		width: 100%;
		background: linear-gradient(45deg, #667eea, #764ba2);
		padding: 12px;
		border-radius: 10px;
		font-size: 15px;
	}

	.submit:hover:not(:disabled) {
		background: linear-gradient(45deg, #5a67d8, #6b46c1);
	}

	.footer-text {
		text-align: center;
		margin-top: 22px;
		font-size: 13px;
		color: var(--text-muted);
	}

	.alert {
		background: var(--danger-light);
		color: var(--danger);
		padding: 10px 14px;
		border-radius: var(--radius-sm);
		font-size: 13px;
		margin-bottom: 18px;
	}
</style>
