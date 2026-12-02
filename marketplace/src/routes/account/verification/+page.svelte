<script lang="ts">
	import { enhance } from '$app/forms';
	import { date } from '$lib/format';

	let { data, form } = $props();
	let busy = $state(false);
	const status = $derived(data.sellerStatus);
	const canSubmit = $derived(data.emailVerified && (status === 'none' || status === 'rejected'));
</script>

<svelte:head><title>Verification · Bazaar</title></svelte:head>

<div class="narrow stack">
	<div>
		<h1>Seller verification</h1>
		<p class="muted">Two checks keep Bazaar safe. Once both are done, you can list items and you get the verified badge.</p>
	</div>

	<ol class="steps">
		<li class="card" class:done={data.emailVerified}>
			<span class="dot">{data.emailVerified ? '✓' : '1'}</span>
			<div>
				<b>Email address</b>
				<div class="small muted">{data.emailVerified ? 'Confirmed.' : 'Confirm with the 6-digit code we sent you.'}</div>
			</div>
			{#if !data.emailVerified}<a class="btn small primary" href="/verify-email?next=/account/verification">Verify email</a>{/if}
		</li>
		<li class="card" class:done={status === 'verified'}>
			<span class="dot">{status === 'verified' ? '✓' : '2'}</span>
			<div>
				<b>Identity</b>
				<div class="small muted">
					{#if status === 'verified'}Approved{data.latest?.reviewedAt ? ` on ${date(data.latest.reviewedAt)}` : ''}. You're a verified seller.
					{:else if status === 'pending'}Submitted{data.latest ? ` on ${date(data.latest.submittedAt)}` : ''}. Our team usually reviews within 24 hours.
					{:else if status === 'rejected'}Not approved. Please fix the issue below and resubmit.
					{:else}Submit a government ID. Only our review team can see it.{/if}
				</div>
			</div>
			{#if status === 'verified'}<span class="badge ok">Verified</span>
			{:else if status === 'pending'}<span class="badge warn">In review</span>
			{:else if status === 'rejected'}<span class="badge danger">Rejected</span>{/if}
		</li>
	</ol>

	{#if status === 'verified'}
		<a class="btn primary" href="/sell">List an item →</a>
	{/if}

	{#if form?.submitted}<div class="notice ok">Thanks! Your documents were submitted for review.</div>{/if}
	{#if status === 'rejected' && data.latest?.reviewNote}
		<div class="notice error"><b>Reviewer note:</b> {data.latest.reviewNote}</div>
	{/if}

	{#if canSubmit}
		<form
			method="POST"
			action="?/submit"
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
			<h2>Identity details</h2>
			{#if form?.error}<div class="notice error">{form.error}</div>{/if}
			<div class="grid-2">
				<div class="field">
					<label for="fullName">Full legal name</label>
					<input id="fullName" name="fullName" required value={form?.fullName ?? data.name} />
				</div>
				<div class="field">
					<label for="phone">Phone number</label>
					<input id="phone" name="phone" type="tel" required placeholder="+92 300 1234567" value={form?.phone ?? ''} />
				</div>
				<div class="field">
					<label for="idType">ID type</label>
					<select id="idType" name="idType" required value={form?.idType ?? ''}>
						<option value="" disabled>Choose…</option>
						<option value="national_id">National ID card (CNIC)</option>
						<option value="passport">Passport</option>
						<option value="driving_license">Driving licence</option>
					</select>
				</div>
				<div class="field">
					<label for="idNumber">ID number</label>
					<input id="idNumber" name="idNumber" required value={form?.idNumber ?? ''} />
				</div>
			</div>
			<div class="field">
				<label for="address">Address</label>
				<textarea id="address" name="address" rows="2" required>{form?.address ?? ''}</textarea>
			</div>
			<div class="field">
				<label for="document">Photo or scan of your ID</label>
				<input id="document" name="document" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required />
				<span class="hint">JPG, PNG, WEBP or PDF, up to 5 MB. Make sure all four corners are visible.</span>
			</div>
			<label class="consent"><input type="checkbox" name="consent" required /> I confirm these details are accurate and belong to me.</label>
			<button class="btn primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit for review'}</button>
		</form>
	{/if}
</div>

<style>
	.narrow {
		max-width: 720px;
		margin: 0 auto;
	}
	.steps {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 12px;
	}
	.steps li {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.steps li > div {
		flex: 1;
	}
	.dot {
		width: 32px;
		height: 32px;
		flex: none;
		border-radius: 50%;
		display: grid;
		place-items: center;
		font-weight: 700;
		background: var(--surface-2);
		color: var(--muted);
	}
	.done .dot {
		background: var(--ok-soft);
		color: var(--ok);
	}
	.consent {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		font-size: 0.92rem;
	}
	.consent input {
		width: auto;
		margin-top: 4px;
	}
</style>
