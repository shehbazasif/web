<script lang="ts">
	import { enhance } from '$app/forms';
	import ListingCard from '$lib/components/ListingCard.svelte';
	import ProductImage from '$lib/components/ProductImage.svelte';
	import Price from '$lib/components/Price.svelte';
	import { date } from '$lib/format';

	let { data, form } = $props();
	const l = $derived(data.listing);
	let qty = $state(1);
</script>

<svelte:head><title>{l.title} · Bazaar</title></svelte:head>

<p class="small"><a href="/?category={encodeURIComponent(l.category)}">← {l.category}</a></p>

<div class="detail">
	<div class="card media"><ProductImage image={l.image} category={l.category} title={l.title} /></div>

	<div class="stack">
		<div>
			<h1>{l.title}</h1>
			<div class="price"><Price minor={l.priceMinor} currency={l.currency} original /></div>
			<div class="row small muted">
				<span class="badge">{l.condition}</span>
				<span>📍 {l.location}</span>
				<span>Listed {date(l.createdAt)}</span>
			</div>
		</div>

		<div class="card stack">
			{#if data.isOwner}
				<p class="muted">This is your listing. {l.stock} in stock.</p>
				<a class="btn" href="/sell/{l.id}">Edit listing</a>
			{:else if l.stock === 0}
				<div class="notice warn">Sold out.</div>
			{:else}
				{#if form?.error}<div class="notice error">{form.error}</div>{/if}
				{#if form?.added}<div class="notice ok">Added to your cart. <a href="/cart">View cart →</a></div>{/if}
				<form method="POST" use:enhance class="stack">
					<div class="row">
						<label for="qty" class="small"><b>Quantity</b></label>
						<input id="qty" name="qty" type="number" min="1" max={l.stock} bind:value={qty} style="width: 90px" />
						<span class="muted small">{l.stock} available{data.inCart ? ` · ${data.inCart} in your cart` : ''}</span>
					</div>
					<div class="row">
						<button class="btn primary" formaction="?/buy">Buy now</button>
						<button class="btn" formaction="?/add">Add to cart</button>
					</div>
				</form>
			{/if}
		</div>

		<div class="card seller">
			<div class="row">
				<div class="avatar" aria-hidden="true">{data.seller.name[0]}</div>
				<div>
					<a href="/sellers/{data.seller.id}"><b>{data.seller.name}</b></a>
					<div class="small muted">Member since {date(data.seller.memberSince)}</div>
				</div>
				<span class="spacer"></span>
				{#if data.seller.verified}
					<span class="badge ok" title="Email and identity checked by Bazaar">✓ Verified seller</span>
				{:else}
					<span class="badge warn">Unverified</span>
				{/if}
			</div>
			<div class="row small muted stats">
				<span>★ {data.seller.rating ? data.seller.rating.toFixed(1) : '—'} ({data.seller.reviewCount} review{data.seller.reviewCount === 1 ? '' : 's'})</span>
				<span>{data.seller.sales} sale{data.seller.sales === 1 ? '' : 's'}</span>
			</div>
		</div>

		<div>
			<h2>Description</h2>
			<p class="description">{l.description}</p>
		</div>
	</div>
</div>

{#if data.more.length}
	<h2 class="more-title">More from {data.seller.name}</h2>
	<div class="grid">
		{#each data.more as listing (listing.id)}<ListingCard {listing} />{/each}
	</div>
{/if}

<style>
	.detail {
		display: grid;
		grid-template-columns: 1.1fr 1fr;
		gap: 32px;
		align-items: start;
	}
	.media {
		padding: 0;
		overflow: hidden;
	}
	.price {
		font-size: 1.8rem;
		font-weight: 800;
		margin-bottom: 8px;
	}
	.description {
		white-space: pre-line;
	}
	.avatar {
		width: 42px;
		height: 42px;
		border-radius: 50%;
		background: var(--brand-soft);
		color: var(--brand);
		display: grid;
		place-items: center;
		font-weight: 800;
	}
	.stats {
		margin-top: 10px;
	}
	.more-title {
		margin-top: 48px;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
		gap: 16px;
	}
	@media (max-width: 820px) {
		.detail {
			grid-template-columns: 1fr;
		}
	}
</style>
