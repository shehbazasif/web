<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatMoney } from '$lib/currency';
	import { date, STATUS_LABEL } from '$lib/format';

	let { data, form } = $props();
	const tab = $derived(data.tab);
	const orders = $derived(data.orders);
	const tone: Record<string, string> = { paid: 'brand', shipped: 'warn', delivered: 'ok', cancelled: 'danger' };
</script>

<svelte:head><title>Orders · Bazaar</title></svelte:head>

<div class="page-head">
	<h1>Orders</h1>
	<nav class="tabs" aria-label="Order type">
		<a href="?tab=purchases" aria-current={tab === 'purchases' ? 'page' : undefined} class:active={tab === 'purchases'} data-sveltekit-noscroll>
			Purchases ({data.counts.purchases})
		</a>
		<a href="?tab=sales" aria-current={tab === 'sales' ? 'page' : undefined} class:active={tab === 'sales'} data-sveltekit-noscroll>
			Sales ({data.counts.sales})
		</a>
	</nav>
</div>

{#if data.placed && tab === 'purchases'}<div class="notice ok spaced">Order placed. The seller has been notified to ship it.</div>{/if}
{#if form?.error}<div class="notice error spaced">{form.error}</div>{/if}

{#if !orders.length}
	<div class="card empty">
		{#if tab === 'sales'}No sales yet. <a href="/sell">List an item →</a>{:else}No purchases yet. <a href="/">Start shopping →</a>{/if}
	</div>
{:else}
	<div class="stack">
		{#each orders as o (o.id)}
			<article class="card stack">
				<div class="row">
					<div>
						<b>Order #{o.id.slice(4, 12).toUpperCase()}</b>
						<div class="small muted">
							{date(o.createdAt)} ·
							{#if tab === 'sales'}Buyer: {o.buyerName}{:else}Seller: {o.sellerName}
								{#if o.sellerVerified}<span class="badge ok">✓ Verified</span>{/if}{/if}
							· {o.paymentMethod === 'card' ? 'Card' : 'Cash on delivery'}
						</div>
					</div>
					<span class="spacer"></span>
					<span class="badge {tone[o.status]}">{STATUS_LABEL[o.status]}</span>
				</div>

				<div class="table-wrap">
					<table>
						<tbody>
							{#each o.items as item}
								<tr>
									<td><a href="/listings/{item.listingId}">{item.title}</a></td>
									<td class="muted">× {item.qty}</td>
									<td class="num">{formatMoney(item.unitPriceMinor * item.qty, o.currency)}</td>
								</tr>
							{/each}
							<tr><td><b>Total</b></td><td></td><td class="num"><b>{formatMoney(o.totalMinor, o.currency)}</b></td></tr>
						</tbody>
					</table>
				</div>

				{#if tab === 'sales'}
					<div class="small muted">Ship to: <b>{o.shippingName}</b>, {o.shippingAddress}</div>
				{/if}

				<div class="row">
					{#if tab === 'sales' && o.status === 'paid'}
						<form method="POST" action="?/ship" use:enhance><input type="hidden" name="orderId" value={o.id} /><button class="btn primary small">Mark as shipped</button></form>
					{/if}
					{#if tab === 'purchases' && o.status === 'shipped'}
						<form method="POST" action="?/deliver" use:enhance><input type="hidden" name="orderId" value={o.id} /><button class="btn primary small">I received it</button></form>
					{/if}
					{#if o.status === 'paid'}
						<form method="POST" action="?/cancel" use:enhance><input type="hidden" name="orderId" value={o.id} /><button class="btn small danger">Cancel order</button></form>
					{/if}
				</div>

				{#if o.review}
					<div class="review small">
						<b>{'★'.repeat(o.review.rating)}{'☆'.repeat(5 - o.review.rating)}</b>
						{#if o.review.comment}<span>“{o.review.comment}”</span>{/if}
					</div>
				{:else if tab === 'purchases' && o.status === 'delivered'}
					<form method="POST" action="?/review" use:enhance class="review-form stack">
						<input type="hidden" name="orderId" value={o.id} />
						<b class="small">Rate {o.sellerName}</b>
						<div class="stars">
							{#each [5, 4, 3, 2, 1] as n}
								<input type="radio" id="r{n}-{o.id}" name="rating" value={n} required />
								<label for="r{n}-{o.id}" title="{n} star{n > 1 ? 's' : ''}">★</label>
							{/each}
						</div>
						<textarea name="comment" rows="2" placeholder="How was the item and the seller? (optional)"></textarea>
						<div><button class="btn small">Submit review</button></div>
					</form>
				{/if}
			</article>
		{/each}
	</div>
{/if}

<style>
	.tabs {
		display: flex;
		background: var(--surface-2);
		padding: 4px;
		border-radius: 10px;
	}
	.tabs a {
		text-decoration: none;
		font-weight: 600;
		color: var(--muted);
		padding: 7px 14px;
		border-radius: 7px;
		cursor: pointer;
	}
	.tabs a.active {
		background: var(--surface);
		color: var(--text);
		box-shadow: var(--shadow);
	}
	.spaced {
		margin-bottom: 16px;
	}
	.num {
		text-align: right;
		white-space: nowrap;
	}
	td {
		border-bottom-style: dashed;
	}
	.review {
		display: flex;
		gap: 10px;
		color: var(--muted);
	}
	.review b {
		color: var(--accent);
	}
	.review-form {
		border-top: 1px solid var(--border);
		padding-top: 12px;
	}
	.stars {
		display: inline-flex;
		flex-direction: row-reverse;
		justify-content: flex-end;
		gap: 2px;
	}
	.stars input {
		position: absolute;
		opacity: 0;
		width: 1px;
	}
	.stars label {
		font-size: 1.6rem;
		color: var(--border);
		cursor: pointer;
		line-height: 1;
	}
	.stars input:checked ~ label,
	.stars label:hover,
	.stars label:hover ~ label {
		color: var(--accent);
	}
	.stars input:focus-visible + label {
		outline: 2px solid var(--brand);
		border-radius: 4px;
	}
</style>
