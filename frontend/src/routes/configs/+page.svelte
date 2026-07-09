<script lang="ts">
	import { onMount } from 'svelte';
	import Navbar from '$lib/components/Navbar.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import { configApi, ApiError, type SMTPConfigInput } from '$lib/api';
	import { toast } from '$lib/stores/toast';
	import type { SMTPConfig } from '$lib/types';

	let configs: SMTPConfig[] = $state([]);
	let loading = $state(true);
	let showForm = $state(false);
	let editingId: string | null = $state(null);
	let saving = $state(false);
	let testing = $state(false);
	let deleteTarget: SMTPConfig | null = $state(null);

	const blankForm: SMTPConfigInput = {
		name: '',
		host: '',
		port: 587,
		secure: true,
		user: '',
		pass: '',
		fromEmail: '',
		fromName: '',
		isDefault: false
	};
	let form: SMTPConfigInput = $state({ ...blankForm });

	async function loadConfigs() {
		loading = true;
		try {
			const res = await configApi.list();
			if (res.success) configs = res.userConfigs;
		} catch {
			toast.error('Failed to load SMTP configurations');
		} finally {
			loading = false;
		}
	}

	onMount(loadConfigs);

	function openCreateForm() {
		form = { ...blankForm };
		editingId = null;
		showForm = true;
	}

	function openEditForm(cfg: SMTPConfig) {
		form = {
			name: cfg.name,
			host: cfg.host,
			port: cfg.port,
			secure: cfg.secure,
			user: cfg.user,
			pass: '',
			fromEmail: cfg.fromEmail,
			fromName: cfg.fromName,
			isDefault: cfg.isDefault
		};
		editingId = cfg.id;
		showForm = true;
	}

	function closeForm() {
		showForm = false;
		editingId = null;
	}

	function validate(): string | null {
		if (!form.host.trim()) return 'SMTP host is required';
		if (!form.user.trim()) return 'SMTP username is required';
		if (!editingId && !form.pass.trim()) return 'SMTP password is required';
		if (!form.fromEmail.trim()) return 'From email is required';
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.fromEmail)) return 'From email is invalid';
		return null;
	}

	async function saveConfig() {
		const err = validate();
		if (err) {
			toast.error(err);
			return;
		}

		saving = true;
		try {
			if (editingId) {
				const payload = { ...form };
				if (!payload.pass) delete (payload as Partial<SMTPConfigInput>).pass;
				const res = await configApi.update(editingId, payload);
				if (res.success) {
					toast.success('Configuration updated');
					closeForm();
					await loadConfigs();
				} else {
					toast.error(res.message || 'Update failed');
				}
			} else {
				const res = await configApi.create({
					...form,
					name: form.name || 'Untitled Configuration'
				});
				if (res.success) {
					toast.success('Configuration saved');
					closeForm();
					await loadConfigs();
				} else {
					toast.error(res.message || 'Save failed');
				}
			}
		} catch (err) {
			toast.error(err instanceof ApiError ? err.message : 'Failed to save configuration');
		} finally {
			saving = false;
		}
	}

	async function testConnection() {
		const err = validate();
		if (err) {
			toast.error(err);
			return;
		}
		testing = true;
		try {
			const res = await configApi.test({
				host: form.host,
				port: form.port,
				secure: form.secure,
				user: form.user,
				pass: form.pass
			});
			if (res.success) toast.success(res.message || 'Connection successful');
			else toast.error(res.message || 'Connection failed');
		} catch (err) {
			toast.error(err instanceof ApiError ? err.message : 'Connection test failed');
		} finally {
			testing = false;
		}
	}

	async function setDefault(cfg: SMTPConfig) {
		try {
			const res = await configApi.setDefault(cfg.id);
			if (res.success) {
				toast.success(`${cfg.name} is now your default`);
				await loadConfigs();
			}
		} catch {
			toast.error('Failed to set default');
		}
	}

	async function confirmDelete() {
		if (!deleteTarget) return;
		try {
			const res = await configApi.remove(deleteTarget.id);
			if (res.success) {
				toast.success('Configuration deleted');
				await loadConfigs();
			} else {
				toast.error(res.message || 'Delete failed');
			}
		} catch {
			toast.error('Failed to delete configuration');
		} finally {
			deleteTarget = null;
		}
	}
</script>

<svelte:head>
	<title>SMTP Configurations · Bulk Email Sender</title>
</svelte:head>

<AuthGuard>
	<Navbar />

	<div class="page">
		<div class="page-header">
			<div>
				<h1>SMTP Configurations</h1>
				<p>Manage the email accounts used to send your campaigns.</p>
			</div>
			<button class="btn btn-primary" onclick={openCreateForm}>+ Add Configuration</button>
		</div>

		{#if showForm}
			<div class="card form-card">
				<h2>{editingId ? 'Edit Configuration' : 'Add SMTP Configuration'}</h2>
				<div class="grid-2">
					<div class="field">
						<label for="name">Configuration name</label>
						<input
							id="name"
							type="text"
							placeholder="e.g. Gmail - Marketing"
							bind:value={form.name}
						/>
					</div>
					<div class="field">
						<label for="host">SMTP host</label>
						<input
							id="host"
							type="text"
							placeholder="smtp.gmail.com"
							bind:value={form.host}
							required
						/>
					</div>
					<div class="field">
						<label for="port">Port</label>
						<input id="port" type="number" bind:value={form.port} />
					</div>
					<div class="field secure-field">
						<label for="secure">Secure connection (SSL/TLS)</label>
						<label class="checkbox-row">
							<input id="secure" type="checkbox" bind:checked={form.secure} />
							Use secure connection
						</label>
					</div>
					<div class="field">
						<label for="user">SMTP username</label>
						<input id="user" type="text" bind:value={form.user} required />
					</div>
					<div class="field">
						<label for="pass"
							>SMTP password {editingId ? '(leave blank to keep current)' : ''}</label
						>
						<input id="pass" type="password" bind:value={form.pass} />
					</div>
					<div class="field">
						<label for="fromEmail">From email</label>
						<input id="fromEmail" type="email" bind:value={form.fromEmail} required />
					</div>
					<div class="field">
						<label for="fromName">From name</label>
						<input id="fromName" type="text" bind:value={form.fromName} />
					</div>
				</div>

				<label class="checkbox-row">
					<input type="checkbox" bind:checked={form.isDefault} />
					Set as default configuration
				</label>

				<div class="actions">
					<button class="btn btn-primary" onclick={saveConfig} disabled={saving}>
						{#if saving}<span class="spinner"></span> Saving…{:else}Save Configuration{/if}
					</button>
					<button class="btn btn-secondary" onclick={testConnection} disabled={testing}>
						{#if testing}<span class="spinner spinner-dark"></span> Testing…{:else}Test Connection{/if}
					</button>
					<button class="btn btn-ghost" onclick={closeForm}>Cancel</button>
				</div>
			</div>
		{/if}

		{#if loading}
			<div class="card empty-state">
				<div class="spinner spinner-dark"></div>
				<p>Loading configurations…</p>
			</div>
		{:else if configs.length === 0}
			<div class="card empty-state">
				<div class="icon">⚙️</div>
				<p>No SMTP configurations yet. Add one to start sending emails.</p>
			</div>
		{:else}
			<div class="config-grid">
				{#each configs as cfg (cfg.id)}
					<div class="card config-card">
						<div class="config-header">
							<h3>{cfg.name}</h3>
							{#if cfg.isDefault}<span class="badge badge-success">Default</span>{/if}
						</div>
						<dl>
							<dt>Host</dt>
							<dd>{cfg.host}:{cfg.port}</dd>
							<dt>Username</dt>
							<dd>{cfg.user}</dd>
							<dt>From</dt>
							<dd>{cfg.fromName ? `${cfg.fromName} <${cfg.fromEmail}>` : cfg.fromEmail}</dd>
							<dt>Security</dt>
							<dd>{cfg.secure ? 'SSL/TLS' : 'None'}</dd>
						</dl>
						<div class="config-actions">
							<button class="btn btn-secondary btn-sm" onclick={() => openEditForm(cfg)}
								>Edit</button
							>
							{#if !cfg.isDefault}
								<button class="btn btn-ghost btn-sm" onclick={() => setDefault(cfg)}
									>Set Default</button
								>
							{/if}
							<button class="btn btn-danger btn-sm" onclick={() => (deleteTarget = cfg)}
								>Delete</button
							>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>

	<ConfirmModal
		open={!!deleteTarget}
		title="Delete configuration?"
		message={`This will permanently remove "${deleteTarget?.name}". Campaigns using it will fall back to your default configuration.`}
		confirmLabel="Delete"
		danger={true}
		onconfirm={confirmDelete}
		oncancel={() => (deleteTarget = null)}
	/>
</AuthGuard>

<style>
	.form-card {
		max-width: 760px;
		margin-bottom: 22px;
	}

	.form-card h2 {
		margin-bottom: 18px;
	}

	.secure-field {
		justify-content: flex-end;
	}

	.checkbox-row {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		color: var(--text-muted);
	}

	.checkbox-row input {
		width: auto;
	}

	.actions {
		display: flex;
		gap: 10px;
		margin-top: 18px;
		flex-wrap: wrap;
	}

	.config-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
		gap: 18px;
	}

	.config-card {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.config-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	dl {
		margin: 0;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 10px;
		font-size: 13px;
	}

	dt {
		color: var(--text-muted);
		font-weight: 600;
	}

	dd {
		margin: 0;
		word-break: break-all;
	}

	.config-actions {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
</style>
