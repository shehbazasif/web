<script lang="ts">
	import ListingForm from '$lib/components/ListingForm.svelte';
	let { data, form } = $props();
</script>

<svelte:head><title>Edit listing · Bazaar</title></svelte:head>

<div class="narrow stack">
	<div class="page-head">
		<h1>Edit listing</h1>
		<a href="/listings/{data.listing.id}">View listing →</a>
	</div>
	<ListingForm
		values={form?.values ?? data.values}
		error={form?.error}
		image={data.listing.image}
		categories={data.categories}
		conditions={data.conditions}
		submitLabel="Save changes"
	/>
	<form
		method="POST"
		action="?/remove"
		class="card row"
		onsubmit={(e) => {
			if (!confirm('Remove this listing? Buyers will no longer see it.')) e.preventDefault();
		}}
	>
		<div>
			<b>Remove listing</b>
			<div class="muted small">Takes it off the marketplace. Existing orders are not affected.</div>
		</div>
		<span class="spacer"></span>
		<button class="btn danger">Remove</button>
	</form>
</div>

<style>
	.narrow {
		max-width: 720px;
		margin: 0 auto;
	}
</style>
