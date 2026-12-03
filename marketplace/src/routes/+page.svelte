<script lang="ts">
	import { page } from '$app/state';
	import ListingCard from '$lib/components/ListingCard.svelte';
	let { data } = $props();
	const f = $derived(data.filters);
	const filtered = $derived(f.q || f.category || f.condition || f.verifiedOnly || f.min || f.max);

	function pageHref(n: number) {
		const u = new URL(page.url);
		u.searchParams.set('page', String(n));
		return u.pathname + u.search;
	}
</script>

{#if !filtered}
	<section class="hero">
		<div>
			<h1>Buy and sell with people you can trust.</h1>
			<p class="muted">Every seller on Bazaar verifies their email and identity before listing. Look for the <span class="badge ok">✓ Verified</span> badge.</p>
			<div class="row">
				<a class="btn primary" href="/sell">Start selling</a>
				<a class="btn" href="#browse">Browse products</a>
			</div>
		</div>
		<ol class="steps">
			<li><b>1. Create an account</b><span class="muted small">Confirm your email with a 6-digit code.</span></li>
			<li><b>2. Get verified</b><span class="muted small">Submit your ID once. Our team reviews it.</span></li>
			<li><b>3. List and sell</b><span class="muted small">Buyers pay at checkout; you ship and get rated.</span></li>
		</ol>
	</section>
{/if}

<div class="layout" id="browse">
	<aside>
		<form method="GET" class="card stack filters">
			{#if f.q}<input type="hidden" name="q" value={f.q} />{/if}
			<div class="field">
				<label for="category">Category</label>
				<select id="category" name="category" value={f.category}>
					<option value="">All categories</option>
					{#each data.categories as c}<option>{c}</option>{/each}
				</select>
			</div>
			<div class="field">
				<label for="condition">Condition</label>
				<select id="condition" name="condition" value={f.condition}>
					<option value="">Any</option>
					{#each data.conditions as c}<option>{c}</option>{/each}
				</select>
			</div>
			<div class="field">
				<span class="label">Price ({data.currency})</span>
				<div class="row nowrap">
					<input name="min" type="number" min="0" placeholder="Min" value={f.min} aria-label="Minimum price" />
					<input name="max" type="number" min="0" placeholder="Max" value={f.max} aria-label="Maximum price" />
				</div>
			</div>
			<div class="field">
				<label for="sort">Sort by</label>
				<select id="sort" name="sort" value={f.sort}>
					<option value="new">Newest</option>
					<option value="price-asc">Price: low to high</option>
					<option value="price-desc">Price: high to low</option>
				</select>
			</div>
			<label class="check"><input type="checkbox" name="verified" value="1" checked={f.verifiedOnly} /> Verified sellers only</label>
			<button class="btn primary block">Apply filters</button>
			{#if filtered}<a class="btn block" href="/">Clear</a>{/if}
		</form>
	</aside>

	<section>
		<div class="row results-head">
			<h2>{f.q ? `Results for “${f.q}”` : f.category || 'Latest listings'}</h2>
			<span class="spacer"></span>
			<span class="muted small">{data.total} item{data.total === 1 ? '' : 's'}</span>
		</div>
		{#if data.items.length}
			<div class="grid">
				{#each data.items as listing (listing.id)}
					<ListingCard {listing} />
				{/each}
			</div>
			{#if data.pages > 1}
				<nav class="pager row" aria-label="Pages">
					{#if data.page > 1}<a class="btn small" href={pageHref(data.page - 1)}>← Previous</a>{/if}
					<span class="muted small">Page {data.page} of {data.pages}</span>
					{#if data.page < data.pages}<a class="btn small" href={pageHref(data.page + 1)}>Next →</a>{/if}
				</nav>
			{/if}
		{:else}
			<div class="card empty">Nothing matches those filters yet. <a href="/">See everything</a></div>
		{/if}
	</section>
</div>

<style>
	.hero {
		display: grid;
		grid-template-columns: 1.3fr 1fr;
		gap: 32px;
		align-items: center;
		margin-bottom: 40px;
	}
	.hero h1 {
		font-size: clamp(1.8rem, 4vw, 2.6rem);
	}
	.steps {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 10px;
	}
	.steps li {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 14px 16px;
		display: flex;
		flex-direction: column;
	}
	.layout {
		display: grid;
		grid-template-columns: 240px 1fr;
		gap: 24px;
		align-items: start;
	}
	.filters {
		position: sticky;
		top: 84px;
	}
	.label {
		font-weight: 600;
		font-size: 0.9rem;
	}
	.nowrap {
		flex-wrap: nowrap;
		gap: 8px;
	}
	.check {
		display: flex;
		gap: 8px;
		align-items: center;
		font-size: 0.92rem;
	}
	.check input {
		width: auto;
	}
	.results-head h2 {
		margin: 0;
	}
	.results-head {
		margin-bottom: 16px;
	}
	.pager {
		justify-content: center;
		margin-top: 24px;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
		gap: 16px;
	}
	@media (max-width: 820px) {
		.hero,
		.layout {
			grid-template-columns: 1fr;
		}
		.filters {
			position: static;
		}
	}
</style>
