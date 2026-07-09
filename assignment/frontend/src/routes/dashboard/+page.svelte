<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import Navbar from '$lib/components/Navbar.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import { dashboardApi, reportApi, sendApi } from '$lib/api';
	import { toast } from '$lib/stores/toast';
	import type { BatchStatus, LogStats, ScheduledJob } from '$lib/types';

	let stats: LogStats = $state({ total: 0, sent: 0, failed: 0, errors: 0 });
	let batch: BatchStatus | null = $state(null);
	let scheduledJobs: ScheduledJob[] = $state([]);
	let loading = $state(true);
	let pollTimer: ReturnType<typeof setTimeout> | null = null;

	async function loadStats() {
		try {
			const res = await reportApi.get();
			if (res.success) stats = res.data.stats;
		} catch {
			// non-fatal — dashboard still usable without stats
		}
	}

	async function pollLoop() {
		try {
			const status = await dashboardApi.pollStatus();
			if (status.success) {
				if (status.data.hasActiveBatch || status.data.hasScheduledJobs) {
					const data = await dashboardApi.data();
					if (data.success) {
						batch = data.data.batch;
						scheduledJobs = data.data.scheduledJobs;
					}
				} else {
					batch = null;
				}
				pollTimer = setTimeout(pollLoop, status.data.pollInterval);
			} else {
				pollTimer = setTimeout(pollLoop, 30000);
			}
		} catch {
			pollTimer = setTimeout(pollLoop, 30000);
		}
	}

	async function pauseBatch() {
		await sendApi.pauseBatch();
		toast.info('Batch paused');
	}
	async function resumeBatch() {
		await sendApi.resumeBatch();
		toast.info('Batch resumed');
	}
	async function cancelBatch() {
		await sendApi.cancelBatch();
		toast.info('Batch cancelled');
	}

	onMount(async () => {
		await Promise.all([loadStats(), pollLoop()]);
		loading = false;
	});

	onDestroy(() => {
		if (pollTimer) clearTimeout(pollTimer);
	});

	const successRate = () => (stats.total ? Math.round((stats.sent / stats.total) * 100) : 0);
</script>

<svelte:head>
	<title>Dashboard · Bulk Email Sender</title>
</svelte:head>

<AuthGuard>
	<Navbar />

	<div class="page">
		<div class="page-header">
			<div>
				<h1>Dashboard</h1>
				<p>An overview of your email campaigns and activity.</p>
			</div>
			<a class="btn btn-primary" href="/send">✉️ Send a campaign</a>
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

		<div class="grid-2">
			<div class="card">
				<h2>Active Batch Job</h2>
				{#if batch?.isRunning && batch.currentJob}
					{@const job = batch.currentJob}
					<div class="batch-monitor">
						<div class="batch-row">
							<span class="badge badge-info">{job.status}</span>
							<span class="hint">Batch {job.currentBatch} of {job.totalBatches}</span>
						</div>
						<div class="progress">
							<span
								style={`width:${job.totalContacts ? Math.round(((job.emailsSent + job.emailsFailed) / job.totalContacts) * 100) : 0}%`}
							></span>
						</div>
						<div class="batch-stats">
							<span>✅ {job.emailsSent} sent</span>
							<span>❌ {job.emailsFailed} failed</span>
							<span>👥 {job.totalContacts} total</span>
						</div>
						{#if job.nextBatchTime}
							<p class="hint">Next batch at {new Date(job.nextBatchTime).toLocaleTimeString()}</p>
						{/if}
						<div class="batch-actions">
							{#if job.status === 'Running'}
								<button class="btn btn-secondary btn-sm" onclick={pauseBatch}>⏸ Pause</button>
							{:else if job.status === 'Paused'}
								<button class="btn btn-secondary btn-sm" onclick={resumeBatch}>▶ Resume</button>
							{/if}
							<button class="btn btn-danger btn-sm" onclick={cancelBatch}>✕ Cancel</button>
						</div>
					</div>
				{:else if loading}
					<p class="hint">Checking for active jobs…</p>
				{:else}
					<div class="empty-state">
						<div class="icon">📭</div>
						<p>No batch job is currently running.</p>
					</div>
				{/if}
			</div>

			<div class="card">
				<div class="card-header">
					<h2>Scheduled Jobs</h2>
					<a href="/scheduled" class="btn btn-ghost btn-sm">View all →</a>
				</div>
				{#if scheduledJobs.length === 0}
					<div class="empty-state">
						<div class="icon">🗓️</div>
						<p>No scheduled campaigns yet.</p>
					</div>
				{:else}
					<ul class="job-list">
						{#each scheduledJobs.slice(0, 5) as job (job.id)}
							<li>
								<div>
									<strong>{job.subject}</strong>
									<span class="hint">
										{job.contactCount} contacts · {new Date(job.scheduledTime).toLocaleString()}
									</span>
								</div>
								<span
									class="badge {job.status === 'scheduled'
										? 'badge-info'
										: job.status === 'running'
											? 'badge-warning'
											: job.status === 'completed'
												? 'badge-success'
												: 'badge-neutral'}"
								>
									{job.status}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>
	</div>
</AuthGuard>

<style>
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

	.card-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 10px;
	}

	.batch-monitor {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.batch-row {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.hint {
		color: var(--text-muted);
		font-size: 13px;
	}

	.batch-stats {
		display: flex;
		gap: 16px;
		font-size: 13px;
		color: var(--text-muted);
	}

	.batch-actions {
		display: flex;
		gap: 8px;
	}

	.job-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.job-list li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding-bottom: 10px;
		border-bottom: 1px solid var(--border);
	}

	.job-list li:last-child {
		border-bottom: none;
		padding-bottom: 0;
	}

	.job-list strong {
		display: block;
		font-size: 14px;
	}
</style>
