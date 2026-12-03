<script lang="ts">
	import Price from '$lib/components/Price.svelte';
	import { formatMoney } from '$lib/currency';
	import { date } from '$lib/format';
	let { data } = $props();
	const verified = $derived(data.sellerStatus === 'verified');
</script>

<svelte:head><title>Seller dashboard · Bazaar</title></svelte:head>

<div class="page-head">
	<div>
		<h1>Seller dashboard</h1>
		<p class="muted">
			★ {data.summary.rating ? data.summary.rating.toFixed(1) : '—'} from {data.summary.reviewCount} review{data.summary.reviewCount === 1 ? '' : 's'}
			· <a href="/sellers/{data.summary.id}">View public profile</a>
		</p>
	</div>
	{#if verified}<a class="btn primary" href="/sell">+ New listing</a>{/if}
</div>

{#if !verified}
	<div class="card cta">
		<div>
			<h2>Become a verified seller</h2>
			<p class="muted">
				{#if data.sellerStatus === 'pending'}Your documents are being reviewed. We'll unlock selling as soon as they're approved.
				{:else if data.sellerStatus === 'rejected'}Your last submission was not approved. Check the note and submit again.
				{:else}Confirm your email and submit an ID once. Verified sellers get a badge buyers trust.{/if}
			</p>
		</div>
		<a class="btn primary" href="/account/verification">{data.sellerStatus === 'pending' ? 'Check status' : 'Get verified'}</a>
	</div>
{:else}
	<div class="stats">
		<div class="card"><span class="muted small">Revenue</span><b>{formatMoney(data.stats.revenueMinor, data.currency)}</b></div>
		<div class="card"><span class="muted small">Orders to ship</span><b>{data.stats.toShip}</b>{#if data.stats.toShip}<a class="small" href="/orders?tab=sales">Ship now →</a>{/if}</div>
		<div class="card"><span class="muted small">Units sold</span><b>{data.stats.unitsSold}</b></div>
		<div class="card"><span class="muted small">Active listings</span><b>{data.stats.activeListings}</b></div>
	</div>

	<h2>Your listings</h2>
	{#if data.listings.length}
		<div class="card table-wrap">
			<table>
				<thead><tr><th>Item</th><th>Price</th><th>In stock</th><th>Sold</th><th>Listed</th><th></th></tr></thead>
				<tbody>
					{#each data.listings as l (l.id)}
						<tr>
							<td><a href="/listings/{l.id}">{l.title}</a></td>
							<td>{formatMoney(l.priceMinor, l.currency)}{#if l.currency !== data.currency}<div class="muted small"><Price minor={l.priceMinor} currency={l.currency} /></div>{/if}</td>
							<td>{#if l.stock === 0}<span class="badge danger">Sold out</span>{:else}{l.stock}{/if}</td>
							<td>{l.sold}</td>
							<td class="muted">{date(l.createdAt)}</td>
							<td><a class="btn small" href="/sell/{l.id}">Edit</a></td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="card empty">You have no listings yet. <a href="/sell">List your first item →</a></div>
	{/if}
{/if}

<style>
	.cta {
		display: flex;
		gap: 16px;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: 16px;
		margin-bottom: 32px;
	}
	.stats .card {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.stats b {
		font-size: 1.6rem;
	}
</style>
