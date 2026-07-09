<script lang="ts">
	import { onMount } from 'svelte';
	import Navbar from '$lib/components/Navbar.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import { sendApi } from '$lib/api';
	import { toast } from '$lib/stores/toast';
	import type { ScheduledJob } from '$lib/types';

	let jobs: ScheduledJob[] = $state([]);
	let loading = $state(true);
	let cancelTarget: ScheduledJob | null = $state(null);

	async function load() {
		loading = true;
		try {
			const res = await sendApi.scheduledJobs();
			if (res.success) jobs = res.data;
		} catch {
			toast.error('Failed to load scheduled jobs');
		} finally {
			loading = false;
		}
	}

	onMount(load);

	async function confirmCancel() {
		if (!cancelTarget) return;
		try {
			const res = await sendApi.cancelScheduledJob(cancelTarget.id);
			if (res.success) {
				toast.success('Scheduled job cancelled');
				await load();
			} else {
				toast.error(res.message || 'Could not cancel job');
			}
		} catch {
			toast.error('Could not cancel job');
		} finally {
			cancelTarget = null;
		}
	}

	function badgeClass(status: ScheduledJob['status']) {
		switch (status) {
			case 'scheduled':
				return 'badge-info';
			case 'running':
				return 'badge-warning';
			case 'completed':
				return 'badge-success';
			case 'failed':
				return 'badge-danger';
			default:
				return 'badge-neutral';
		}
	}

	const sorted = () =>
		[...jobs].sort(
			(a, b) => new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime()
		);
</script>

<svelte:head>
	<title>Scheduled Jobs · Bulk Email Sender</title>
</svelte:head>

<AuthGuard>
	<Navbar />

	<div class="page">
		<div class="page-header">
			<div>
				<h1>Scheduled Jobs</h1>
				<p>Upcoming, running, and past scheduled campaigns.</p>
			</div>
			<a class="btn btn-primary" href="/send">✉️ Schedule a new campaign</a>
		</div>

		<div class="card">
			{#if loading}
				<div class="empty-state">
					<div class="spinner spinner-dark"></div>
					<p>Loading scheduled jobs…</p>
				</div>
			{:else if jobs.length === 0}
				<div class="empty-state">
					<div class="icon">🗓️</div>
					<p>No scheduled campaigns yet.</p>
				</div>
			{:else}
				<div class="table-wrap">
					<table class="data-table">
						<thead>
							<tr>
								<th>Subject</th>
								<th>Contacts</th>
								<th>Mode</th>
								<th>Config</th>
								<th>Scheduled For</th>
								<th>Status</th>
								<th></th>
							</tr>
						</thead>
						<tbody>
							{#each sorted() as job (job.id)}
								<tr>
									<td>{job.subject}</td>
									<td>{job.contactCount}</td>
									<td>{job.useBatch ? 'Batch' : 'Immediate'}</td>
									<td>{job.configName ?? '—'}</td>
									<td>{new Date(job.scheduledTime).toLocaleString()}</td>
									<td><span class="badge {badgeClass(job.status)}">{job.status}</span></td>
									<td>
										{#if job.status === 'scheduled'}
											<button class="btn btn-danger btn-sm" onclick={() => (cancelTarget = job)}
												>Cancel</button
											>
										{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	</div>

	<ConfirmModal
		open={!!cancelTarget}
		title="Cancel scheduled job?"
		message={`"${cancelTarget?.subject}" scheduled for ${cancelTarget ? new Date(cancelTarget.scheduledTime).toLocaleString() : ''} will be cancelled.`}
		confirmLabel="Cancel Job"
		danger={true}
		onconfirm={confirmCancel}
		oncancel={() => (cancelTarget = null)}
	/>
</AuthGuard>

<style>
	.table-wrap {
		overflow-x: auto;
	}
</style>
