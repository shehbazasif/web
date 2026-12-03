<script lang="ts">
	import { page } from '$app/state';
	import { convert, formatMoney } from '$lib/currency';

	/**
	 * Shows an amount in the viewer's chosen currency. With `original`, also shows
	 * the seller's own price when it differs.
	 */
	let { minor, currency, original = false }: { minor: number; currency: string; original?: boolean } = $props();
	const target = $derived(page.data.currency as string);
	const shown = $derived(convert(minor, currency, target, page.data.rates));
</script>

{formatMoney(shown, target)}{#if original && currency !== target}<span class="orig">≈ converted from {formatMoney(minor, currency)}</span>{/if}

<style>
	.orig {
		display: block;
		font-size: 0.8rem;
		font-weight: 400;
		color: var(--muted);
	}
</style>
