<script lang="ts">
	import { enhance } from '$app/forms';
	import ProductImage from '$lib/components/ProductImage.svelte';
	import Price from '$lib/components/Price.svelte';
	import { convert, formatMoney } from '$lib/currency';

	let { data, form } = $props();
	const total = $derived(data.lines.reduce((s, l) => s + convert(l.priceMinor, l.currency, data.currency, data.rates) * l.qty, 0));
	const sellers = $derived(new Set(data.lines.map((l) => l.sellerId)).size);
	let busy = $state(false);
</script>

<svelte:head><title>Cart · Bazaar</title></svelte:head>

<div class="page-head"><h1>Your cart</h1></div>

{#if !data.lines.length}
	<div class="card empty">Your cart is empty. <a href="/">Find something you like →</a></div>
{:else}
	<div class="layout">
		<div class="card lines">
			{#each data.lines as line (line.listingId)}
				<div class="line">
					<a class="thumb" href="/listings/{line.listingId}"><ProductImage image={line.image} category={line.category} title={line.title} /></a>
					<div class="info">
						<a href="/listings/{line.listingId}"><b>{line.title}</b></a>
						<div class="small muted">
							Sold by {line.sellerName}
							{#if line.sellerVerified}<span class="badge ok">✓ Verified</span>{/if}
						</div>
						<div class="row small">
							<form method="POST" action="?/update" use:enhance class="row qty">
								<input type="hidden" name="listingId" value={line.listingId} />
								<input name="qty" type="number" min="1" max={line.stock} value={line.qty} aria-label="Quantity" />
								<button class="btn small">Update</button>
							</form>
							<form method="POST" action="?/remove" use:enhance>
								<input type="hidden" name="listingId" value={line.listingId} />
								<button class="btn small danger">Remove</button>
							</form>
						</div>
					</div>
					<div class="line-total"><Price minor={line.priceMinor * line.qty} currency={line.currency} original /></div>
				</div>
			{/each}
		</div>

		<form
			method="POST"
			action="?/checkout"
			class="card stack"
			use:enhance={() => {
				busy = true;
				return async ({ update }) => {
					await update({ reset: false });
					busy = false;
				};
			}}
		>
			<h2>Checkout</h2>
			{#if form?.error}<div class="notice error">{form.error}</div>{/if}
			{#if !data.buyer.emailVerified}
				<div class="notice warn">Verify your email before placing an order. <a href="/verify-email?next=/cart">Verify now</a></div>
			{/if}
			<div class="field">
				<label for="shippingName">Recipient name</label>
				<input id="shippingName" name="shippingName" required value={form?.shippingName ?? data.buyer.name} autocomplete="name" />
			</div>
			<div class="field">
				<label for="shippingAddress">Shipping address</label>
				<textarea id="shippingAddress" name="shippingAddress" required rows="3" autocomplete="street-address">{form?.shippingAddress ?? ''}</textarea>
			</div>
			<fieldset class="field pay">
				<legend>Payment</legend>
				<label><input type="radio" name="paymentMethod" value="cod" checked={form?.paymentMethod !== 'card'} /> Cash on delivery</label>
				<label><input type="radio" name="paymentMethod" value="card" checked={form?.paymentMethod === 'card'} /> Card <span class="muted small">(demo — nothing is charged)</span></label>
			</fieldset>
			<div class="row total"><span>Total</span><span class="spacer"></span><b>{formatMoney(total, data.currency)}</b></div>
			<p class="small muted">You pay in {data.currency}. Change it from the currency menu at the top.</p>
			{#if sellers > 1}<p class="small muted">This creates {sellers} orders, one per seller.</p>{/if}
			<button class="btn primary block" disabled={busy || !data.buyer.emailVerified}>{busy ? 'Placing order…' : 'Place order'}</button>
		</form>
	</div>
{/if}

<style>
	.layout {
		display: grid;
		grid-template-columns: 1fr 360px;
		gap: 24px;
		align-items: start;
	}
	.lines {
		padding: 0;
	}
	.line {
		display: grid;
		grid-template-columns: 96px 1fr auto;
		gap: 16px;
		padding: 16px;
		border-bottom: 1px solid var(--border);
		align-items: start;
	}
	.line:last-child {
		border-bottom: 0;
	}
	.thumb {
		border-radius: 8px;
		overflow: hidden;
		display: block;
	}
	.info {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}
	.qty {
		gap: 6px;
		flex-wrap: nowrap;
	}
	.qty input {
		width: 70px;
		padding: 5px 8px;
	}
	.line-total {
		font-weight: 700;
		text-align: right;
	}
	.pay {
		border: 0;
		padding: 0;
		margin: 0;
	}
	.pay legend {
		font-weight: 600;
		font-size: 0.9rem;
		margin-bottom: 6px;
	}
	.pay label {
		display: flex;
		gap: 8px;
		align-items: center;
		font-weight: 400;
	}
	.pay input {
		width: auto;
	}
	.total {
		font-size: 1.1rem;
		border-top: 1px solid var(--border);
		padding-top: 12px;
	}
	@media (max-width: 820px) {
		.layout {
			grid-template-columns: 1fr;
		}
		.line {
			grid-template-columns: 72px 1fr;
		}
		.line-total {
			grid-column: 2;
		}
	}
</style>
