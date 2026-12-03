<script lang="ts">
	import { enhance } from '$app/forms';
	let { form } = $props();
</script>

<svelte:head><title>Log in · Bazaar</title></svelte:head>

<div class="auth-wrap stack">
	<div class="card stack">
		<h1>Log in</h1>
		{#if form?.error}<div class="notice error">{form.error}</div>{/if}
		<form method="POST" use:enhance class="stack">
			<div class="field">
				<label for="email">Email</label>
				<input id="email" name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
			</div>
			<div class="field">
				<label for="password">Password</label>
				<input id="password" name="password" type="password" autocomplete="current-password" required />
			</div>
			<button class="btn primary block">Log in</button>
		</form>
		<p class="small muted">New here? <a href="/register">Create an account</a></p>
	</div>
	<div class="notice info small">
		<b>Demo accounts</b><br />
		Admin: admin@market.test / admin123<br />
		Verified seller (prices in PKR): ayesha@market.test / password123<br />
		Verified seller (prices in GBP): james@market.test / password123<br />
		Pending seller: sara@market.test / password123
	</div>
</div>
