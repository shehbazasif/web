<script lang="ts">
	import { enhance } from '$app/forms';
	let { form } = $props();
</script>

<svelte:head><title>Create account · Bazaar</title></svelte:head>

<div class="auth-wrap card stack">
	<div>
		<h1>Create your account</h1>
		<p class="muted">We'll email you a 6-digit code to confirm it's you.</p>
	</div>
	{#if form?.error}<div class="notice error">{form.error}</div>{/if}
	<form method="POST" use:enhance class="stack">
		<div class="field">
			<label for="name">Full name</label>
			<input id="name" name="name" autocomplete="name" required value={form?.name ?? ''} />
		</div>
		<div class="field">
			<label for="email">Email</label>
			<input id="email" name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
		</div>
		<div class="field">
			<label for="password">Password</label>
			<input id="password" name="password" type="password" autocomplete="new-password" minlength="8" required />
			<span class="hint">At least 8 characters.</span>
		</div>
		<button class="btn primary block">Create account</button>
	</form>
	<p class="small muted">Already have an account? <a href="/login">Log in</a></p>
</div>
