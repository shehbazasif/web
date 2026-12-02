<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.status} · Bazaar</title></svelte:head>

<div class="card empty">
	<h1>{page.status === 404 ? 'Page not found' : 'Something went wrong'}</h1>
	<p>{page.error?.message}</p>
	<a class="btn primary" href="/">Back to the marketplace</a>
</div>
