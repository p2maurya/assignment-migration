<script lang="ts">
	import { onMount } from 'svelte';
	import Navbar from '$lib/components/Navbar.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import { reportApi } from '$lib/api';
	import { toast } from '$lib/stores/toast';
	import type { EmailLog, LogStats } from '$lib/types';

	let logs: EmailLog[] = $state([]);
	let stats: LogStats = $state({ total: 0, sent: 0, failed: 0, errors: 0 });
	let loading = $state(true);
	let search = $state('');
	let statusFilter = $state('all');
	let sortDesc = $state(true);
	let confirmClear = $state(false);

	async function load() {
		loading = true;
		try {
			const res = await reportApi.get();
			if (res.success) {
				logs = res.data.logs;
				stats = res.data.stats;
			}
		} catch {
			toast.error('Failed to load reports');
		} finally {
			loading = false;
		}
	}

	let autoRefresh = $state(true);
	let autoRefreshTimer: ReturnType<typeof setInterval> | null = null;

	function toggleAutoRefresh() {
		autoRefresh = !autoRefresh;
		if (autoRefresh) {
			autoRefreshTimer = setInterval(load, 15000);
		} else if (autoRefreshTimer) {
			clearInterval(autoRefreshTimer);
			autoRefreshTimer = null;
		}
	}

	onMount(() => {
		load();
		if (autoRefresh) autoRefreshTimer = setInterval(load, 15000);
		return () => {
			if (autoRefreshTimer) clearInterval(autoRefreshTimer);
		};
	});

	function download(format: 'csv' | 'json') {
		window.open(reportApi.exportUrl(format), '_blank');
	}

	async function clearLogs() {
		try {
			const res = await reportApi.clear();
			if (res.success) {
				toast.success('Logs cleared');
				await load();
			}
		} catch {
			toast.error('Failed to clear logs');
		} finally {
			confirmClear = false;
		}
	}

	function badgeClass(status: EmailLog['status']) {
		if (status === 'Sent') return 'badge-success';
		if (status === 'Failed') return 'badge-danger';
		return 'badge-warning';
	}

	let filtered: EmailLog[] = $derived.by(() => {
		let result = logs;
		if (statusFilter !== 'all') {
			result = result.filter((l) => l.status === statusFilter);
		}
		if (search.trim()) {
			const q = search.trim().toLowerCase();
			result = result.filter(
				(l) =>
					l.email.toLowerCase().includes(q) ||
					(l.firstName ?? '').toLowerCase().includes(q) ||
					(l.company ?? '').toLowerCase().includes(q) ||
					(l.subject ?? '').toLowerCase().includes(q)
			);
		}
		return [...result].sort((a, b) => {
			const ta = new Date(a.timestamp).getTime();
			const tb = new Date(b.timestamp).getTime();
			return sortDesc ? tb - ta : ta - tb;
		});
	});

	const successRate = () => (stats.total ? Math.round((stats.sent / stats.total) * 100) : 0);
</script>

<svelte:head>
	<title>Reports · Bulk Email Sender</title>
</svelte:head>

<AuthGuard>
	<Navbar />

	<div class="page">
		<div class="page-header">
			<div>
				<h1>Email Reports</h1>
				<p>Track delivery outcomes across all your campaigns.</p>
			</div>
			<div class="header-actions">
				<button class="pill" class:on={autoRefresh} onclick={toggleAutoRefresh}>
					🔄 Auto-refresh {autoRefresh ? 'ON' : 'OFF'}
				</button>
				<button class="btn btn-success btn-sm" onclick={() => download('csv')}>📄 Export CSV</button>
				<button class="btn btn-info btn-sm" onclick={() => download('json')}>📋 Export JSON</button>
				<button class="btn btn-warning btn-sm" onclick={load}>🔃 Refresh</button>
				<button class="btn btn-danger btn-sm" onclick={() => (confirmClear = true)}
					>🗑 Clear Logs</button
				>
			</div>
		</div>

		<div class="grid-4 stats">
			<div class="stat-card stat">
				<span class="stat-value">{stats.total}</span>
				<span class="stat-label">Total Emails</span>
			</div>
			<div class="stat-card success stat">
				<span class="stat-value success">{stats.sent}</span>
				<span class="stat-label">Sent Successfully</span>
			</div>
			<div class="stat-card danger stat">
				<span class="stat-value danger">{stats.failed}</span>
				<span class="stat-label">Failed</span>
			</div>
			<div class="stat-card info stat">
				<span class="stat-value">{successRate()}%</span>
				<span class="stat-label">Success Rate</span>
			</div>
		</div>

		<div class="card">
			<div class="filters">
				<input
					type="search"
					placeholder="Search by email, name, company, subject…"
					bind:value={search}
					aria-label="Search logs"
				/>
				<select bind:value={statusFilter} aria-label="Filter by status">
					<option value="all">All statuses</option>
					<option value="Sent">Sent</option>
					<option value="Failed">Failed</option>
					<option value="Error">Error</option>
				</select>
				<button class="btn btn-ghost btn-sm" onclick={() => (sortDesc = !sortDesc)}>
					Sort: {sortDesc ? 'Newest first' : 'Oldest first'}
				</button>
			</div>

			{#if loading}
				<div class="empty-state">
					<div class="spinner spinner-dark"></div>
					<p>Loading logs…</p>
				</div>
			{:else if filtered.length === 0}
				<div class="empty-state">
					<div class="icon">📭</div>
					<p>No email logs found{search || statusFilter !== 'all' ? ' for this filter' : ''}.</p>
				</div>
			{:else}
				<div class="table-wrap">
					<table class="data-table">
						<thead>
							<tr>
								<th>Email</th>
								<th>Name</th>
								<th>Company</th>
								<th>Subject</th>
								<th>Status</th>
								<th>Timestamp</th>
							</tr>
						</thead>
						<tbody>
							{#each filtered as log (log.id)}
								<tr>
									<td>{log.email}</td>
									<td>{log.firstName ?? '—'}</td>
									<td>{log.company ?? '—'}</td>
									<td>{log.subject ?? '—'}</td>
									<td><span class="badge {badgeClass(log.status)}">{log.status}</span></td>
									<td>{new Date(log.timestamp).toLocaleString()}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	</div>

	<ConfirmModal
		open={confirmClear}
		title="Clear all logs?"
		message="This permanently deletes every email log. This action cannot be undone."
		confirmLabel="Clear Logs"
		danger={true}
		onconfirm={clearLogs}
		oncancel={() => (confirmClear = false)}
	/>
</AuthGuard>

<style>
	.header-actions {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
		align-items: center;
	}

	.pill {
		border: none;
		border-radius: 20px;
		padding: 7px 14px;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
		background: #eef0f4;
		color: var(--text-muted);
	}

	.pill.on {
		background: var(--info);
		color: #055160;
	}

	.stats {
		margin-bottom: 22px;
	}

	.stat {
		display: flex;
		flex-direction: column;
		gap: 4px;
		text-align: center;
	}

	.stat-value {
		font-size: 30px;
		font-weight: 700;
		color: var(--primary);
	}

	.stat-value.success {
		color: var(--success);
	}
	.stat-value.danger {
		color: var(--danger);
	}

	.stat-label {
		color: var(--text-muted);
		font-size: 13px;
	}

	.filters {
		display: flex;
		gap: 10px;
		margin-bottom: 16px;
		flex-wrap: wrap;
	}

	.filters input[type='search'] {
		flex: 1;
		min-width: 200px;
	}

	.filters select {
		width: auto;
	}

	.table-wrap {
		overflow-x: auto;
	}
</style>
