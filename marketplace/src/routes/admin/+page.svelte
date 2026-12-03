<script lang="ts">
	import { enhance } from '$app/forms';
	import { ago, date } from '$lib/format';

	let { data, form } = $props();
	const ID_LABEL: Record<string, string> = { national_id: 'National ID', passport: 'Passport', driving_license: 'Driving licence' };
</script>

<svelte:head><title>Admin review · Bazaar</title></svelte:head>

<div class="page-head"><h1>Verification review</h1></div>

<div class="stats">
	<div class="card"><span class="muted small">Users</span><b>{data.counts.users}</b></div>
	<div class="card"><span class="muted small">Verified sellers</span><b>{data.counts.verifiedSellers}</b></div>
	<div class="card"><span class="muted small">Active listings</span><b>{data.counts.listings}</b></div>
	<div class="card"><span class="muted small">Orders</span><b>{data.counts.orders}</b></div>
</div>

{#if form?.done}<div class="notice ok spaced">{form.done}</div>{/if}
{#if form?.error}<div class="notice error spaced">{form.error}</div>{/if}

<h2>Waiting for review ({data.pending.length})</h2>
{#if !data.pending.length}
	<div class="card empty">All caught up — no pending requests.</div>
{:else}
	<div class="stack">
		{#each data.pending as v (v.id)}
			<article class="card stack">
				<div class="row">
					<div>
						<b>{v.fullName}</b>
						<div class="small muted">{v.email} · account created {date(v.accountCreated)} · submitted {ago(v.submittedAt)}</div>
					</div>
					<span class="spacer"></span>
					<span class="badge warn">Pending</span>
				</div>
				<dl class="details">
					<dt>Account name</dt><dd>{v.accountName}{#if v.accountName !== v.fullName} <span class="badge warn">differs from ID name</span>{/if}</dd>
					<dt>ID</dt><dd>{ID_LABEL[v.idType]} · {v.idNumber}</dd>
					<dt>Phone</dt><dd>{v.phone}</dd>
					<dt>Address</dt><dd>{v.address}</dd>
					<dt>Document</dt>
					<dd>{#if v.documentFile}<a href="/uploads/{v.documentFile}" target="_blank" rel="noopener">Open uploaded document ↗</a>{:else}<span class="muted">None uploaded</span>{/if}</dd>
				</dl>
				<form method="POST" use:enhance class="stack">
					<input type="hidden" name="id" value={v.id} />
					<input name="note" placeholder="Note to the seller (required when rejecting)" aria-label="Review note" />
					<div class="row">
						<button class="btn primary" formaction="?/approve">✓ Approve</button>
						<button class="btn danger" formaction="?/reject">Reject</button>
					</div>
				</form>
			</article>
		{/each}
	</div>
{/if}

<h2 class="history-title">Exchange rates</h2>
<form method="POST" action="?/rates" use:enhance class="card stack">
	<p class="muted small">Units of each currency per 1 US dollar. Prices are converted with these for buyers in other regions. Last updated {ago(data.fx.updatedAt)}. Set <code>FX_API_URL</code> to refresh them automatically.</p>
	<div class="rates">
		{#each data.fx.rows as r (r.code)}
			<label class="field">
				<span class="small"><b>{r.code}</b> <span class="muted">{r.name}</span></span>
				<input name={r.code} type="number" step="any" min="0" value={r.rate} disabled={r.code === 'USD'} required />
			</label>
		{/each}
	</div>
	<div><button class="btn primary">Save rates</button></div>
</form>

<h2 class="history-title">Recent decisions</h2>
<div class="card table-wrap">
	<table>
		<thead><tr><th>Name</th><th>Email</th><th>Decision</th><th>Note</th><th>Reviewed</th><th></th></tr></thead>
		<tbody>
			{#each data.history as v (v.id)}
				<tr>
					<td>{v.fullName}</td>
					<td class="muted">{v.email}</td>
					<td><span class="badge {v.status === 'approved' ? 'ok' : 'danger'}">{v.status}</span></td>
					<td class="muted small">{v.reviewNote ?? ''}</td>
					<td class="muted">{v.reviewedAt ? date(v.reviewedAt) : ''}</td>
					<td>
						{#if v.status === 'approved'}
							<form method="POST" action="?/revoke" use:enhance onsubmit={(e) => { if (!confirm(`Revoke ${v.fullName}'s verification?`)) e.preventDefault(); }}>
								<input type="hidden" name="id" value={v.id} /><button class="btn small danger">Revoke</button>
							</form>
						{/if}
					</td>
				</tr>
			{:else}
				<tr><td colspan="6" class="muted">No decisions yet.</td></tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.stats {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: 16px;
		margin-bottom: 28px;
	}
	.stats .card {
		display: flex;
		flex-direction: column;
	}
	.stats b {
		font-size: 1.5rem;
	}
	.spaced {
		margin-bottom: 16px;
	}
	.details {
		display: grid;
		grid-template-columns: 130px 1fr;
		gap: 6px 16px;
		margin: 0;
		font-size: 0.92rem;
	}
	.details dt {
		color: var(--muted);
	}
	.details dd {
		margin: 0;
	}
	.rates {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 12px;
	}
	.history-title {
		margin-top: 40px;
	}
	@media (max-width: 560px) {
		.details {
			grid-template-columns: 1fr;
		}
		.details dd {
			margin-bottom: 8px;
		}
	}
</style>
