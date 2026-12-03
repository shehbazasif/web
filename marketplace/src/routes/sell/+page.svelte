<script lang="ts">
	import ListingForm from '$lib/components/ListingForm.svelte';
	let { data, form } = $props();
	const empty = $derived({ title: '', description: '', price: '', currency: data.currency, category: '', condition: '', location: '', stock: '1' });
</script>

<svelte:head><title>Sell an item · Bazaar</title></svelte:head>

<div class="narrow">
	<div class="page-head">
		<div>
			<h1>Sell an item</h1>
			<p class="muted">Your listing shows the <span class="badge ok">✓ Verified seller</span> badge.</p>
		</div>
	</div>
	<ListingForm
		values={form?.values ?? empty}
		error={form?.error}
		categories={data.categories}
		conditions={data.conditions}
		submitLabel="Publish listing"
	/>
</div>

<style>
	.narrow {
		max-width: 720px;
		margin: 0 auto;
	}
</style>
