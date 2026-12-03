<script lang="ts">
	import Price from './Price.svelte';
	import ProductImage from './ProductImage.svelte';

	let {
		listing
	}: {
		listing: {
			id: string;
			title: string;
			priceMinor: number;
			currency: string;
			category: string;
			condition: string;
			location: string;
			image: string | null;
			stock: number;
			seller: { name: string; verified: boolean };
		};
	} = $props();
</script>

<a class="card listing" href="/listings/{listing.id}">
	<div class="media">
		<ProductImage image={listing.image} category={listing.category} title={listing.title} />
		{#if listing.stock === 0}<span class="badge danger sold">Sold out</span>{/if}
	</div>
	<div class="body">
		<div class="price"><Price minor={listing.priceMinor} currency={listing.currency} /></div>
		<div class="title">{listing.title}</div>
		<div class="meta muted small">{listing.condition} · {listing.location}</div>
		<div class="seller small">
			{listing.seller.name}
			{#if listing.seller.verified}<span class="badge ok">✓ Verified</span>{/if}
		</div>
	</div>
</a>

<style>
	.listing {
		padding: 0;
		overflow: hidden;
		color: var(--text);
		text-decoration: none !important;
		display: flex;
		flex-direction: column;
		transition: transform 0.15s, border-color 0.15s;
	}
	.listing:hover {
		transform: translateY(-2px);
		border-color: var(--brand);
	}
	.media {
		position: relative;
	}
	.sold {
		position: absolute;
		top: 10px;
		left: 10px;
	}
	.body {
		padding: 12px 14px 14px;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	.price {
		font-weight: 800;
		font-size: 1.1rem;
	}
	.title {
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.seller {
		display: flex;
		gap: 6px;
		align-items: center;
		margin-top: 6px;
		color: var(--muted);
	}
</style>
