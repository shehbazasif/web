<script lang="ts">
	let { image, category, title }: { image: string | null; category: string; title: string } = $props();

	const ICONS: Record<string, string> = {
		Electronics: '🎧',
		Fashion: '👜',
		'Home & Garden': '🪴',
		Books: '📚',
		Sports: '🚴',
		Toys: '🧸',
		Vehicles: '🚗',
		Other: '📦'
	};
	const HUES: Record<string, number> = {
		Electronics: 200,
		Fashion: 330,
		'Home & Garden': 140,
		Books: 30,
		Sports: 10,
		Toys: 50,
		Vehicles: 260,
		Other: 180
	};
</script>

{#if image}
	<img class="img" src="/uploads/{image}" alt={title} loading="lazy" />
{:else}
	<div class="img placeholder" style="--h: {HUES[category] ?? 180}" role="img" aria-label={title}>
		<span>{ICONS[category] ?? '📦'}</span>
	</div>
{/if}

<style>
	.img {
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		display: block;
		background: var(--surface-2);
	}
	.placeholder {
		display: grid;
		place-items: center;
		background: linear-gradient(135deg, hsl(var(--h) 60% 88%), hsl(calc(var(--h) + 40) 55% 78%));
		font-size: 3rem;
	}
	@media (prefers-color-scheme: dark) {
		.placeholder {
			background: linear-gradient(135deg, hsl(var(--h) 35% 22%), hsl(calc(var(--h) + 40) 30% 16%));
		}
	}
</style>
