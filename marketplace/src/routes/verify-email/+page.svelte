<script lang="ts">
	import { enhance } from '$app/forms';
	let { data, form } = $props();
</script>

<svelte:head><title>Verify email · Bazaar</title></svelte:head>

<div class="auth-wrap stack">
	<div class="card stack">
		<div>
			<h1>Check your email</h1>
			<p class="muted">We sent a 6-digit code to <b>{data.email}</b>. It expires in 15 minutes.</p>
		</div>
		{#if form?.error}<div class="notice error">{form.error}</div>{/if}
		{#if form?.resent}<div class="notice ok">A new code is on its way.</div>{/if}
		<form method="POST" action="?/verify" use:enhance class="stack">
			<div class="field">
				<label for="code">Verification code</label>
				<input
					id="code"
					name="code"
					inputmode="numeric"
					autocomplete="one-time-code"
					pattern={"[0-9]{6}"}
					maxlength="6"
					required
					class="code"
				/>
			</div>
			<button class="btn primary block">Verify email</button>
		</form>
		<form method="POST" action="?/resend" use:enhance>
			<button class="btn block">Send a new code</button>
		</form>
	</div>
	{#if data.demoCode}
		<div class="notice warn small">
			<b>Demo inbox</b> — no email provider is connected, so here is your code:
			<span class="demo-code">{data.demoCode}</span>
		</div>
	{/if}
</div>

<style>
	.code {
		font-size: 1.5rem;
		letter-spacing: 0.5em;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.demo-code {
		font-family: ui-monospace, monospace;
		font-weight: 700;
		font-size: 1.05rem;
		letter-spacing: 0.15em;
	}
</style>
