<script lang="ts">
	import ListingCard from '$lib/components/ListingCard.svelte';
	import { date } from '$lib/format';
	let { data } = $props();
	const s = $derived(data.seller);
</script>

<svelte:head><title>{s.name} · Bazaar</title></svelte:head>

<div class="card row head">
	<div>
		<h1>{s.name}</h1>
		<div class="row small muted">
			<span>Member since {date(s.memberSince)}</span>
			<span>★ {s.rating ? s.rating.toFixed(1) : '—'} ({s.reviewCount})</span>
			<span>{s.sales} sales</span>
		</div>
	</div>
	<span class="spacer"></span>
	{#if s.verified}<span class="badge ok">✓ Verified seller</span>{:else}<span class="badge warn">Not verified</span>{/if}
</div>

<h2>Listings</h2>
{#if data.listings.length}
	<div class="grid">{#each data.listings as listing (listing.id)}<ListingCard {listing} />{/each}</div>
{:else}
	<div class="card empty">No active listings.</div>
{/if}

<h2 class="reviews-title">Reviews</h2>
{#if data.reviews.length}
	<div class="stack">
		{#each data.reviews as r (r.id)}
			<div class="card">
				<div class="row"><b>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</b><span class="muted small">{r.buyerName} · {date(r.createdAt)}</span></div>
				{#if r.comment}<p class="comment">{r.comment}</p>{/if}
			</div>
		{/each}
	</div>
{:else}
	<div class="card empty">No reviews yet.</div>
{/if}

<style>
	.head {
		margin-bottom: 28px;
	}
	.head h1 {
		margin-bottom: 4px;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
		gap: 16px;
	}
	.reviews-title {
		margin-top: 40px;
	}
	.comment {
		margin: 8px 0 0;
	}
</style>
