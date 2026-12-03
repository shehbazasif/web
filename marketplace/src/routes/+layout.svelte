<script lang="ts">
	import '../app.css';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';

	let { data, children } = $props();
	let menuOpen = $state(false);
	let q = $state(page.url.searchParams.get('q') ?? '');

	$effect(() => {
		// Close the menu after navigation.
		page.url.pathname;
		menuOpen = false;
	});
</script>

<svelte:head>
	<title>Bazaar — buy and sell with verified sellers</title>
</svelte:head>

<header class="site-header">
	<div class="container bar">
		<a class="logo" href="/">
			<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"
				><rect width="32" height="32" rx="8" fill="var(--brand)" /><path
					d="M8 12h16l-1.5 11a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7z"
					fill="var(--brand-ink)"
				/><path d="M12 12V10a4 4 0 0 1 8 0v2" stroke="var(--brand-ink)" stroke-width="2" fill="none" /></svg
			>
			<span>Bazaar</span>
		</a>

		<form class="search" action="/" method="GET" role="search">
			<input name="q" type="search" placeholder="Search products" bind:value={q} aria-label="Search products" />
		</form>

		<nav class="nav">
			<form method="POST" action="/currency" class="currency" use:enhance={() => async ({ update }) => update({ invalidateAll: true })}>
				<input type="hidden" name="next" value={page.url.pathname + page.url.search} />
				<label class="sr-only" for="currency-select">Currency</label>
				<select
					id="currency-select"
					name="currency"
					value={data.currency}
					onchange={(e) => e.currentTarget.form?.requestSubmit()}
					title={data.currencyAuto ? 'Picked for your region' : 'Your choice'}
				>
					{#each data.currencies as c}<option value={c.code} title={c.name}>{c.code}</option>{/each}
					{#if !data.currencyAuto}<option value="auto">Auto</option>{/if}
				</select>
				<noscript><button class="btn small">Set</button></noscript>
			</form>
			<a class="btn primary small" href="/sell">+ Sell</a>
			{#if data.user}
				<a class="icon-link" href="/cart" aria-label="Cart">
					Cart{#if data.cartCount}<span class="count">{data.cartCount}</span>{/if}
				</a>
				<div class="menu">
					<button class="btn small" onclick={() => (menuOpen = !menuOpen)} aria-expanded={menuOpen}>
						{data.user.name.split(' ')[0]}
						{#if data.user.sellerStatus === 'verified'}<span class="tick" title="Verified seller">✓</span>{/if}
						▾
					</button>
					{#if menuOpen}
						<div class="dropdown card">
							<a href="/orders">My orders</a>
							<a href="/dashboard">Seller dashboard</a>
							<a href="/account/verification">Verification</a>
							{#if data.user.role === 'admin'}
								<a href="/admin">Admin review {#if data.pendingReviews}<span class="badge warn">{data.pendingReviews}</span>{/if}</a>
							{/if}
							<form method="POST" action="/logout"><button class="linkish">Log out</button></form>
						</div>
					{/if}
				</div>
			{:else}
				<a class="btn small" href="/login">Log in</a>
			{/if}
		</nav>
	</div>
</header>

{#if data.user && !data.user.emailVerified && !page.url.pathname.startsWith('/verify-email')}
	<div class="banner">
		<div class="container">
			Verify your email to buy and sell. <a href="/verify-email">Enter your code →</a>
		</div>
	</div>
{/if}

<main class="container">
	{@render children()}
</main>

<footer class="site-footer">
	<div class="container row">
		<span>© {new Date().getFullYear()} Bazaar</span>
		<span class="spacer"></span>
		<span class="muted small">Every seller is identity-checked before they can list.</span>
	</div>
</footer>

<style>
	.site-header {
		background: var(--surface);
		border-bottom: 1px solid var(--border);
		position: sticky;
		top: 0;
		z-index: 10;
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 16px;
		height: 64px;
	}
	.logo {
		display: flex;
		align-items: center;
		gap: 8px;
		font-weight: 800;
		font-size: 1.15rem;
		color: var(--text);
		text-decoration: none;
	}
	.search {
		flex: 1;
		max-width: 460px;
	}
	.search input {
		background: var(--surface-2);
		border-color: transparent;
	}
	.nav {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-left: auto;
	}
	.currency select {
		width: auto;
		padding: 6px 8px;
		font-size: 0.85rem;
		font-weight: 600;
		background: var(--surface-2);
		border-color: transparent;
		max-width: 92px;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	.icon-link {
		color: var(--text);
		font-weight: 600;
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.count {
		background: var(--accent);
		color: #fff;
		border-radius: 999px;
		font-size: 0.72rem;
		padding: 1px 7px;
	}
	.tick {
		color: var(--ok);
	}
	.menu {
		position: relative;
	}
	.dropdown {
		position: absolute;
		right: 0;
		top: calc(100% + 6px);
		min-width: 200px;
		padding: 6px;
		display: flex;
		flex-direction: column;
	}
	.dropdown a,
	.linkish {
		padding: 8px 10px;
		border-radius: 7px;
		color: var(--text);
		text-align: left;
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.dropdown a:hover,
	.linkish:hover {
		background: var(--surface-2);
		text-decoration: none;
	}
	.linkish {
		background: none;
		border: 0;
		font: inherit;
		cursor: pointer;
		width: 100%;
	}
	.banner {
		background: var(--warn-soft);
		color: var(--warn);
		padding: 10px 0;
		font-size: 0.92rem;
	}
	.site-footer {
		border-top: 1px solid var(--border);
		padding: 24px 0;
		font-size: 0.9rem;
	}
	@media (max-width: 640px) {
		.bar {
			flex-wrap: wrap;
			height: auto;
			padding-top: 10px;
			padding-bottom: 10px;
		}
		.search {
			order: 3;
			flex-basis: 100%;
			max-width: none;
		}
		.logo span {
			display: none;
		}
	}
</style>
