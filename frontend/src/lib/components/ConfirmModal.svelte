<script lang="ts">
	let {
		open = false,
		title = 'Are you sure?',
		message = '',
		confirmLabel = 'Confirm',
		danger = false,
		onconfirm,
		oncancel
	}: {
		open: boolean;
		title?: string;
		message?: string;
		confirmLabel?: string;
		danger?: boolean;
		onconfirm: () => void;
		oncancel: () => void;
	} = $props();
</script>

{#if open}
	<div
		class="overlay"
		role="presentation"
		onclick={oncancel}
		onkeydown={(e) => e.key === 'Escape' && oncancel()}
	>
		<div
			class="modal"
			role="dialog"
			aria-modal="true"
			aria-labelledby="confirm-title"
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
		>
			<h2 id="confirm-title">{title}</h2>
			{#if message}<p>{message}</p>{/if}
			<div class="actions">
				<button class="btn btn-secondary" onclick={oncancel}>Cancel</button>
				<button class={danger ? 'btn btn-danger' : 'btn btn-primary'} onclick={onconfirm}>
					{confirmLabel}
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.overlay {
		position: fixed;
		inset: 0;
		background: rgba(15, 18, 30, 0.45);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1100;
		padding: 20px;
	}

	.modal {
		background: white;
		border-radius: var(--radius-md);
		padding: 24px;
		max-width: 420px;
		width: 100%;
		box-shadow: var(--shadow-md);
	}

	.modal p {
		color: var(--text-muted);
		margin: 10px 0 0;
		font-size: 14px;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
		margin-top: 22px;
	}
</style>
