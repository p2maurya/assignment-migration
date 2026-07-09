<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { authApi } from '$lib/api';
	import { currentUser, setGuest } from '$lib/stores/auth';
	import { toast } from '$lib/stores/toast';

	const navItems = [
		{ name: 'Compose', path: '/send' },
		{ name: 'Reports', path: '/reports' },
		{ name: 'My Configs', path: '/configs' }
	];

	let menuOpen = $state(false);
	let dropdownOpen = $state(false);

	async function logout() {
		try {
			await authApi.logout();
		} catch {
			// ignore network errors on logout
		}
		setGuest();
		toast.info('Logged out');
		goto('/login');
	}

	function closeDropdown() {
		dropdownOpen = false;
	}
</script>

<svelte:window onclick={closeDropdown} />

<nav class="navbar">
	<div class="navbar-inner">
		<a class="navbar-brand" href="/send">📧 Bulk Email Sender</a>

		<button
			class="menu-toggle"
			aria-label="Toggle navigation menu"
			aria-expanded={menuOpen}
			onclick={(e) => {
				e.stopPropagation();
				menuOpen = !menuOpen;
			}}
		>
			☰
		</button>

		<div class="navbar-nav" class:open={menuOpen}>
			{#each navItems as item (item.path)}
				<a href={item.path} class:active={page.url.pathname === item.path} onclick={() => (menuOpen = false)}>{item.name}</a>
			{/each}

			<div class="dropdown">
				<button
					class="user-pill"
					onclick={(e) => {
						e.stopPropagation();
						dropdownOpen = !dropdownOpen;
					}}
				>
					{$currentUser?.name ?? 'Account'} <span class="caret">▾</span>
				</button>
				{#if dropdownOpen}
					<div
						class="dropdown-menu"
						role="menu"
						tabindex="-1"
						onclick={(e) => e.stopPropagation()}
						onkeydown={(e) => e.stopPropagation()}
					>
						<div class="dropdown-header">{$currentUser?.email ?? ''}</div>
						<div class="dropdown-divider"></div>
						<button class="dropdown-item danger" role="menuitem" onclick={logout}>🚪 Logout</button>
					</div>
				{/if}
			</div>
		</div>
	</div>
</nav>

<style>
	.navbar {
		background: var(--primary);
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
		position: sticky;
		top: 0;
		z-index: 50;
	}

	.navbar-inner {
		max-width: 1200px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		padding: 14px 24px;
		position: relative;
	}

	.navbar-brand {
		font-weight: 700;
		font-size: 18px;
		color: white;
		text-decoration: none;
		flex-shrink: 0;
	}

	.navbar-nav {
		display: flex;
		align-items: center;
		gap: 18px;
	}

	.navbar-nav > a {
		color: rgba(255, 255, 255, 0.85);
		text-decoration: none;
		font-weight: 500;
		font-size: 15px;
		padding: 6px 4px;
		border-bottom: 2px solid transparent;
	}

	.navbar-nav > a:hover {
		color: white;
	}

	.navbar-nav > a.active {
		color: white;
		border-bottom-color: white;
	}

	.dropdown {
		margin-left: auto;
		position: relative;
	}

	.caret {
		font-size: 10px;
	}

	.dropdown-menu {
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		background: white;
		border-radius: var(--radius-sm);
		box-shadow: var(--shadow-md);
		min-width: 200px;
		padding: 8px 0;
		list-style: none;
		margin: 0;
		z-index: 60;
	}

	.dropdown-header {
		padding: 6px 16px;
		font-size: 12px;
		color: var(--text-muted);
		font-weight: 600;
	}

	.dropdown-divider {
		height: 1px;
		background: var(--border);
		margin: 6px 0;
	}

	.dropdown-item {
		display: block;
		width: 100%;
		text-align: left;
		padding: 8px 16px;
		color: var(--text);
		text-decoration: none;
		background: none;
		border: none;
		font-size: 14px;
		cursor: pointer;
	}

	.dropdown-item:hover {
		background: #f8f9fa;
	}

	.dropdown-item.danger {
		color: var(--danger);
	}

	.menu-toggle {
		display: none;
		background: none;
		border: none;
		color: white;
		font-size: 20px;
		cursor: pointer;
	}

	@media (max-width: 900px) {
		.menu-toggle {
			display: block;
			margin-left: auto;
		}
		.navbar-nav {
			display: none;
			position: absolute;
			top: 100%;
			left: 0;
			right: 0;
			background: var(--primary-dark);
			flex-direction: column;
			align-items: stretch;
			padding: 10px 16px;
		}
		.navbar-nav.open {
			display: flex;
		}
		.dropdown {
			margin-left: 0;
		}
	}
</style>
