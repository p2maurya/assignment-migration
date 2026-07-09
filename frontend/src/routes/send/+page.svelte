<script lang="ts">
	import { onMount } from 'svelte';
	import Navbar from '$lib/components/Navbar.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import { configApi, sendApi, ApiError } from '$lib/api';
	import { toast } from '$lib/stores/toast';
	import type { ContactPreview, SMTPConfig } from '$lib/types';

	// --- SMTP config selection -------------------------------------------------
	let configs: SMTPConfig[] = $state([]);
	let configId = $state('');

	// --- Contacts ----------------------------------------------------------
	let excelFile: File | null = $state(null);
	let contacts: ContactPreview[] = $state([]);
	let totalContacts = $state(0);
	let parsingExcel = $state(false);

	// --- Content -------------------------------------------------------------
	let subject = $state('');
	let contentMode: 'editor' | 'template' = $state('editor');
	let editorEl: HTMLDivElement | undefined = $state();
	let htmlTemplateFile: File | null = $state(null);

	// --- Batch settings --------------------------------------------------------
	let useBatch = $state(false);
	let batchSize = $state(20);
	let emailDelay = $state(45);
	let batchDelay = $state(60);
	let delay = $state(20);

	// --- Scheduling --------------------------------------------------------
	let scheduleEmail = $state(false);
	let scheduledTime = $state('');
	let notifyEmail = $state('');
	let notifyBrowser = $state(false);

	// --- UX state --------------------------------------------------------
	let submitting = $state(false);
	let showPreview = $state(false);

	const variables = ['FirstName', 'LastName', 'Email', 'Company'];

	onMount(async () => {
		try {
			const res = await configApi.list();
			if (res.success) {
				configs = res.userConfigs;
				const def = configs.find((c) => c.isDefault) ?? configs[0];
				if (def) configId = def.id;
			}
		} catch {
			toast.error('Could not load SMTP configurations');
		}
	});

	async function onExcelChange(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		excelFile = file;
		parsingExcel = true;
		try {
			const res = await sendApi.parseExcel(file);
			if (res.success) {
				contacts = res.contacts;
				totalContacts = res.totalCount;
				toast.success(`Parsed ${res.totalCount} contacts`);
			} else {
				toast.error(res.message || 'Could not parse Excel file');
			}
		} catch (err) {
			toast.error(err instanceof ApiError ? err.message : 'Failed to parse Excel file');
		} finally {
			parsingExcel = false;
		}
	}

	function onTemplateChange(e: Event) {
		const input = e.target as HTMLInputElement;
		htmlTemplateFile = input.files?.[0] ?? null;
	}

	function exec(cmd: string, value?: string) {
		editorEl?.focus();
		document.execCommand(cmd, false, value);
	}

	function insertVariable(name: string) {
		editorEl?.focus();
		document.execCommand('insertText', false, `{{${name}}}`);
	}

	function insertLink() {
		const url = window.prompt('Enter URL');
		if (url) exec('createLink', url);
	}

	function validate(): string | null {
		if (!configId) return 'Please select an SMTP configuration';
		if (!excelFile) return 'Please upload an Excel file with contacts';
		if (!subject.trim()) return 'Subject is required';
		const htmlContent = editorEl?.innerHTML?.trim() ?? '';
		if (contentMode === 'editor' && (!htmlContent || htmlContent === '<br>')) {
			return 'Email content is required';
		}
		if (contentMode === 'template' && !htmlTemplateFile) {
			return 'Please upload an HTML template';
		}
		if (scheduleEmail && !scheduledTime) return 'Please pick a scheduled time';
		return null;
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		const err = validate();
		if (err) {
			toast.error(err);
			return;
		}

		const fd = new FormData();
		fd.append('configId', configId);
		fd.append('subject', subject.trim());
		fd.append('htmlContent', contentMode === 'editor' ? (editorEl?.innerHTML ?? '') : '');
		fd.append('delay', String(delay));
		fd.append('useBatch', useBatch ? 'on' : 'off');
		fd.append('batchSize', String(batchSize));
		fd.append('emailDelay', String(emailDelay));
		fd.append('batchDelay', String(batchDelay));
		fd.append('scheduleEmail', scheduleEmail ? 'on' : 'off');
		if (scheduleEmail && scheduledTime) {
			fd.append('scheduledTime', new Date(scheduledTime).toISOString());
		}
		if (notifyEmail) fd.append('notifyEmail', notifyEmail);
		fd.append('notifyBrowser', notifyBrowser ? 'on' : 'off');
		if (excelFile) fd.append('excelFile', excelFile);
		if (contentMode === 'template' && htmlTemplateFile) {
			fd.append('htmlTemplate', htmlTemplateFile);
		}

		submitting = true;
		try {
			const res = await sendApi.send(fd);
			if (res.success) {
				toast.success(res.message || 'Campaign started!');
			} else {
				toast.error(res.message || 'Failed to send campaign');
			}
		} catch (err) {
			toast.error(err instanceof ApiError ? err.message : 'Failed to send campaign');
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>Send Email · Bulk Email Sender</title>
</svelte:head>

<AuthGuard>
	<Navbar />

	<div class="page">
		<div class="page-header">
			<div>
				<h1>Compose Email</h1>
				<p>Upload contacts, craft your email, and send, batch, or schedule it.</p>
			</div>
		</div>

		<form onsubmit={submit}>
			<div class="grid-2">
				<!-- LEFT: SMTP Configuration -->
				<div class="card">
					<div class="card-title-row">
						<h2>🔴 SMTP Configuration</h2>
						<span class="hint">{configs.length === 0 ? 'No configs' : `${configs.length} config${configs.length > 1 ? 's' : ''}`}</span>
					</div>

					{#if configs.length === 0}
						<div class="config-select-panel">
							<div class="panel-header">
								<div>
									<strong>Select Configuration</strong>
									<p class="hint">Choose an SMTP configuration for sending emails</p>
								</div>
								<a class="btn btn-primary btn-sm" href="/configs">+ Add New</a>
							</div>
							<div class="empty-state">
								<div class="icon">⚙️</div>
								<p>No SMTP configurations found</p>
								<p class="hint">Add your first configuration to start sending emails</p>
							</div>
						</div>
					{:else}
						<div class="config-select-panel">
							<div class="panel-header">
								<div>
									<strong>Select Configuration</strong>
									<p class="hint">Choose an SMTP configuration for sending emails</p>
								</div>
								<a class="btn btn-primary btn-sm" href="/configs">+ Add New</a>
							</div>
							<div class="field">
								<select id="config" bind:value={configId} required>
									{#each configs as c (c.id)}
										<option value={c.id}
											>{c.name} ({c.fromEmail}){c.isDefault ? ' · default' : ''}</option
										>
									{/each}
								</select>
							</div>
						</div>
					{/if}
				</div>

				<!-- RIGHT: File Uploads -->
				<div class="card">
					<h2>📁 File Uploads</h2>

					<div class="field">
						<label for="excel">Excel File (Contacts) *</label>
						<input
							id="excel"
							type="file"
							accept=".xlsx,.xls,.csv"
							onchange={onExcelChange}
							required
						/>
						<span class="hint"
							>Required columns: Email. Optional: FirstName, LastName, Company, Subject</span
						>
					</div>
					<a class="btn btn-secondary btn-sm" href="/samples/sample-contacts.xlsx" download
						>⬇ Download Sample</a
					>

					<div class="field mt">
						<label for="template">HTML Template (Optional)</label>
						<input id="template" type="file" accept=".html,.htm" onchange={onTemplateChange} />
						<span class="hint">If provided, will override the editor content below</span>
					</div>

					<div class="field">
						<label for="delay">Delay Between Emails (seconds)</label>
						<input id="delay" type="number" min="0" bind:value={delay} />
						<span class="hint">Delay between each email (15-30 seconds recommended)</span>
					</div>

					<div class="callout">
						<strong>⚠️ SMTP Provider Guidelines:</strong>
						<ul>
							<li>Gmail: Use App Passwords, not regular password</li>
							<li>Outlook: Regular password usually works</li>
							<li>Respect provider sending limits</li>
						</ul>
					</div>

					{#if parsingExcel}
						<p class="hint"><span class="spinner spinner-dark"></span> Parsing file…</p>
					{:else if contacts.length > 0}
						<div class="preview-table">
							<table class="data-table">
								<thead>
									<tr>
										<th>Email</th>
										<th>First name</th>
										<th>Company</th>
									</tr>
								</thead>
								<tbody>
									{#each contacts as c, i (c.Email ?? i)}
										<tr>
											<td>{c.Email}</td>
											<td>{c.FirstName ?? '—'}</td>
											<td>{c.Company ?? '—'}</td>
										</tr>
									{/each}
								</tbody>
							</table>
							<p class="hint">Showing {contacts.length} of {totalContacts} contacts</p>
						</div>
					{/if}
				</div>
			</div>

			<div class="grid-1">
				<!-- Email content -->
				<div class="card">
					<h2>3. Email Content</h2>
						<div class="field">
							<label for="subject">Subject line</label>
							<input
								id="subject"
								type="text"
								placeholder="Hi {'{{FirstName}}'}, here's an update"
								bind:value={subject}
								required
							/>
						</div>

						<div class="tabs">
							<button
								type="button"
								class="tab"
								class:active={contentMode === 'editor'}
								onclick={() => (contentMode = 'editor')}>Rich text editor</button
							>
							<button
								type="button"
								class="tab"
								class:active={contentMode === 'template'}
								onclick={() => (contentMode = 'template')}>Upload HTML template</button
							>
						</div>

						{#if contentMode === 'editor'}
							<div class="editor-toolbar" role="toolbar" aria-label="Formatting">
								<button type="button" onclick={() => exec('bold')} title="Bold"><b>B</b></button>
								<button type="button" onclick={() => exec('italic')} title="Italic"><i>I</i></button
								>
								<button type="button" onclick={() => exec('underline')} title="Underline"
									><u>U</u></button
								>
								<button
									type="button"
									onclick={() => exec('insertUnorderedList')}
									title="Bullet list">• List</button
								>
								<button type="button" onclick={insertLink} title="Insert link">🔗 Link</button>
								<span class="divider"></span>
								{#each variables as v (v)}
									<button type="button" class="var-btn" onclick={() => insertVariable(v)}
										>{`{{${v}}}`}</button
									>
								{/each}
							</div>
							<div
								class="editor"
								bind:this={editorEl}
								contenteditable="true"
								role="textbox"
								aria-multiline="true"
								aria-label="Email body"
								data-placeholder="Write your email here…"
							></div>
						{:else}
							<div class="field">
								<label for="template">HTML template file</label>
								<input id="template" type="file" accept=".html,.htm" onchange={onTemplateChange} />
								<span class="hint"
									>Use {'{{FirstName}}'}, {'{{Email}}'}, {'{{Company}}'} placeholders inside the file.</span
								>
							</div>
						{/if}

						<button
							type="button"
							class="btn btn-ghost btn-sm mt"
							onclick={() => (showPreview = !showPreview)}
						>
							{showPreview ? 'Hide preview' : '👁 Preview email'}
						</button>
						{#if showPreview}
							<div class="preview-box">
								<p class="hint">Subject: {subject || '(empty)'}</p>
								<div class="preview-html">
									{#if contentMode === 'editor'}
										<!-- eslint-disable-next-line svelte/no-at-html-tags -- previewing the user's own rich-text editor content, not third-party input -->
										{@html editorEl?.innerHTML || '<p><em>Nothing to preview yet</em></p>'}
									{:else}
										<p><em>Preview isn't available for uploaded templates before sending.</em></p>
									{/if}
								</div>
							</div>
						{/if}
					</div>
				</div>

				<div class="grid-2">
					<div class="card">
						<div class="toggle-row">
							<h2>4. Batch Sending</h2>
							<label class="switch">
								<input type="checkbox" bind:checked={useBatch} />
								<span class="slider"></span>
							</label>
						</div>
						{#if useBatch}
							<div class="grid-3">
								<div class="field">
									<label for="batchSize">Batch size</label>
									<input id="batchSize" type="number" min="1" bind:value={batchSize} />
								</div>
								<div class="field">
									<label for="emailDelay">Email delay (sec)</label>
									<input id="emailDelay" type="number" min="0" bind:value={emailDelay} />
								</div>
								<div class="field">
									<label for="batchDelay">Batch delay (min)</label>
									<input id="batchDelay" type="number" min="0" bind:value={batchDelay} />
								</div>
							</div>
							<span class="hint"
								>Sends {batchSize} emails per batch, waiting {batchDelay} minutes between batches.</span
							>
						{:else}
							<div class="field">
								<label for="delay">Delay between emails (sec)</label>
								<input id="delay" type="number" min="0" bind:value={delay} />
							</div>
						{/if}
					</div>

					<div class="card">
						<div class="toggle-row">
							<h2>5. Schedule for Later</h2>
							<label class="switch">
								<input type="checkbox" bind:checked={scheduleEmail} />
								<span class="slider"></span>
							</label>
						</div>
						{#if scheduleEmail}
							<div class="field">
								<label for="scheduledTime">Scheduled date & time</label>
								<input
									id="scheduledTime"
									type="datetime-local"
									bind:value={scheduledTime}
									required
								/>
							</div>
						{/if}
						<div class="field">
							<label for="notifyEmail">Notify me by email (optional)</label>
							<input
								id="notifyEmail"
								type="email"
								placeholder="you@example.com"
								bind:value={notifyEmail}
							/>
						</div>
						<label class="checkbox-row">
							<input type="checkbox" bind:checked={notifyBrowser} />
							Notify me in the browser when it completes
						</label>
					</div>
				</div>

				<div class="submit-bar">
					<button class="btn btn-primary submit" type="submit" disabled={submitting}>
						{#if submitting}
							<span class="spinner"></span> Sending…
						{:else if scheduleEmail}
							📅 Schedule Campaign
						{:else if useBatch}
							⚡ Start Batch Send
						{:else}
							🚀 Send Now
						{/if}
					</button>
				</div>
			</form>
	</div>
</AuthGuard>

<style>
	.mt {
		margin-top: 22px;
	}

	.grid-1 {
		display: grid;
		grid-template-columns: 1fr;
		margin-top: 20px;
	}

	.card-title-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 14px;
	}

	.config-select-panel {
		background: #f8f9fa;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		padding: 16px;
	}

	.panel-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 10px;
		margin-bottom: 14px;
	}

	.panel-header p {
		margin: 2px 0 0;
	}

	.callout {
		background: var(--warning-light);
		border: 1px solid #ffe69c;
		border-radius: var(--radius-sm);
		padding: 14px 16px;
		font-size: 13px;
		margin: 16px 0;
	}

	.callout ul {
		margin: 8px 0 0;
		padding-left: 18px;
	}

	.callout li {
		margin-bottom: 2px;
	}

	.preview-table {
		margin: 12px 0 8px;
		overflow-x: auto;
	}

	.tabs {
		display: flex;
		gap: 6px;
		margin-bottom: 12px;
	}

	.tab {
		flex: 1;
		border: 1px solid var(--border);
		background: white;
		padding: 9px;
		border-radius: var(--radius-sm);
		cursor: pointer;
		font-size: 13px;
		font-weight: 600;
		color: var(--text-muted);
	}

	.tab.active {
		background: var(--primary-light);
		border-color: var(--primary);
		color: var(--primary);
	}

	.editor-toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-bottom: 8px;
		padding: 6px;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm) var(--radius-sm) 0 0;
		background: #fafbfe;
	}

	.editor-toolbar button {
		border: none;
		background: transparent;
		padding: 6px 9px;
		border-radius: 6px;
		cursor: pointer;
		font-size: 13px;
	}

	.editor-toolbar button:hover {
		background: #eef0f6;
	}

	.var-btn {
		font-family: monospace;
		color: var(--primary);
		font-size: 12px;
	}

	.divider {
		width: 1px;
		background: var(--border);
		margin: 2px 4px;
	}

	.editor {
		min-height: 220px;
		border: 1px solid var(--border);
		border-top: none;
		border-radius: 0 0 var(--radius-sm) var(--radius-sm);
		padding: 14px;
		font-size: 14px;
		line-height: 1.6;
		overflow-y: auto;
	}

	.editor:empty::before {
		content: attr(data-placeholder);
		color: #9aa1af;
	}

	.editor:focus {
		outline: none;
		border-color: var(--primary);
	}

	.preview-box {
		margin-top: 12px;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		padding: 14px;
		background: #fafbfe;
	}

	.preview-html {
		background: white;
		border-radius: 6px;
		padding: 12px;
		margin-top: 6px;
		font-size: 14px;
	}

	.grid-3 {
		display: grid;
		grid-template-columns: 1fr 1fr 1fr;
		gap: 12px;
	}

	@media (max-width: 640px) {
		.grid-3 {
			grid-template-columns: 1fr;
		}
	}

	.toggle-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 14px;
	}

	.checkbox-row {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		color: var(--text-muted);
		margin-top: 4px;
	}

	.checkbox-row input {
		width: auto;
	}

	.switch {
		position: relative;
		display: inline-block;
		width: 42px;
		height: 24px;
		flex-shrink: 0;
	}

	.switch input {
		opacity: 0;
		width: 0;
		height: 0;
	}

	.slider {
		position: absolute;
		inset: 0;
		background: #d7dbe4;
		border-radius: 999px;
		cursor: pointer;
		transition: background 0.15s ease;
	}

	.slider::before {
		content: '';
		position: absolute;
		width: 18px;
		height: 18px;
		left: 3px;
		top: 3px;
		background: white;
		border-radius: 50%;
		transition: transform 0.15s ease;
	}

	.switch input:checked + .slider {
		background: var(--primary);
	}

	.switch input:checked + .slider::before {
		transform: translateX(18px);
	}

	.submit-bar {
		display: flex;
		justify-content: flex-end;
		margin-top: 8px;
	}

	.submit {
		padding: 13px 28px;
		font-size: 15px;
	}
</style>
