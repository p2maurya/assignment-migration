<script lang="ts">
	import { toasts, dismiss } from '$lib/stores/toast';
</script>

<div class="toast-host" role="status" aria-live="polite">
	{#each $toasts as t (t.id)}
		<div class="toast toast-{t.kind}">
			<span class="icon">
				{#if t.kind === 'success'}✅{:else if t.kind === 'error'}⚠️{:else}ℹ️{/if}
			</span>
			<span class="msg">{t.message}</span>
			<button class="close" aria-label="Dismiss notification" onclick={() => dismiss(t.id)}
				>×</button
			>
		</div>
	{/each}
</div>

<style>
	.toast-host {
		position: fixed;
		top: 20px;
		right: 20px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		z-index: 1000;
		max-width: 360px;
	}

	.toast {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 12px 14px;
		border-radius: var(--radius-sm);
		box-shadow: var(--shadow-md);
		background: white;
		border: 1px solid var(--border);
		font-size: 14px;
		animation: slide-in 0.18s ease;
	}

	.toast-success {
		border-left: 4px solid var(--success);
	}
	.toast-error {
		border-left: 4px solid var(--danger);
	}
	.toast-info {
		border-left: 4px solid var(--info);
	}

	.msg {
		flex: 1;
	}

	.close {
		background: none;
		border: none;
		cursor: pointer;
		font-size: 16px;
		color: var(--text-muted);
		line-height: 1;
		padding: 0;
	}

	@keyframes slide-in {
		from {
			opacity: 0;
			transform: translateX(20px);
		}
		to {
			opacity: 1;
			transform: translateX(0);
		}
	}

	@media (max-width: 560px) {
		.toast-host {
			left: 12px;
			right: 12px;
			top: 12px;
			max-width: none;
		}
	}
</style>
