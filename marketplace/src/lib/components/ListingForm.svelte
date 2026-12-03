<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import ProductImage from './ProductImage.svelte';

	type Values = {
		title: string;
		description: string;
		price: string;
		currency: string;
		category: string;
		condition: string;
		location: string;
		stock: string;
	};

	let {
		values,
		categories,
		conditions,
		image = null,
		error = null,
		submitLabel
	}: {
		values: Values;
		categories: readonly string[];
		conditions: readonly string[];
		image?: string | null;
		error?: string | null;
		submitLabel: string;
	} = $props();

	let preview = $state<string | null>(null);
	let busy = $state(false);

	function onFile(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (preview) URL.revokeObjectURL(preview);
		preview = file ? URL.createObjectURL(file) : null;
	}
</script>

<form
	method="POST"
	action="?/save"
	enctype="multipart/form-data"
	class="card stack"
	use:enhance={() => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	}}
>
	{#if error}<div class="notice error">{error}</div>{/if}

	<div class="field">
		<label for="title">Title</label>
		<input id="title" name="title" maxlength="80" required value={values.title} placeholder="e.g. iPhone 13, 128 GB, blue" />
	</div>

	<div class="field">
		<label for="description">Description</label>
		<textarea id="description" name="description" required placeholder="Condition, what's included, reason for selling…">{values.description}</textarea>
	</div>

	<div class="grid-2">
		<div class="field">
			<label for="price">Price</label>
			<div class="price-row">
				<select name="currency" aria-label="Currency" value={values.currency} required>
					{#each page.data.currencies as c}<option value={c.code}>{c.code}</option>{/each}
				</select>
				<input id="price" name="price" type="number" min="0.01" step="0.01" required value={values.price} />
			</div>
			<span class="hint">Buyers in other regions see it converted to their currency.</span>
		</div>
		<div class="field">
			<label for="stock">Quantity available</label>
			<input id="stock" name="stock" type="number" min="0" step="1" required value={values.stock} />
		</div>
		<div class="field">
			<label for="category">Category</label>
			<select id="category" name="category" required value={values.category}>
				<option value="" disabled>Choose…</option>
				{#each categories as c}<option>{c}</option>{/each}
			</select>
		</div>
		<div class="field">
			<label for="condition">Condition</label>
			<select id="condition" name="condition" required value={values.condition}>
				<option value="" disabled>Choose…</option>
				{#each conditions as c}<option>{c}</option>{/each}
			</select>
		</div>
		<div class="field">
			<label for="location">Ships from (city)</label>
			<input id="location" name="location" required value={values.location} />
		</div>
	</div>

	<div class="field">
		<label for="image">Photo</label>
		<div class="photo-row">
			<div class="thumb">
				{#if preview}
					<img src={preview} alt="Selected" />
				{:else}
					<ProductImage {image} category={values.category || 'Other'} title="Current photo" />
				{/if}
			</div>
			<div class="stack">
				<input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onchange={onFile} />
				<span class="hint">JPG, PNG, WEBP or GIF, up to 5 MB.{image ? ' Leave empty to keep the current photo.' : ''}</span>
			</div>
		</div>
	</div>

	<button class="btn primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
</form>

<style>
	.price-row {
		display: flex;
		gap: 8px;
	}
	.price-row select {
		width: 96px;
		flex: none;
	}
	.photo-row {
		display: flex;
		gap: 16px;
		align-items: center;
		flex-wrap: wrap;
	}
	.thumb {
		width: 160px;
		border-radius: 10px;
		overflow: hidden;
		border: 1px solid var(--border);
	}
	.thumb img {
		width: 100%;
		aspect-ratio: 4/3;
		object-fit: cover;
		display: block;
	}
	.photo-row .stack {
		flex: 1;
		min-width: 200px;
	}
</style>
