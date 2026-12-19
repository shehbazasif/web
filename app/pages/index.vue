<script setup lang="ts">
import { profile, projects, process, skills, experience } from '~/data/site'
// @ts-ignore plain JS module shared with the static preview
import { heroResize } from '~/lib/hero-resize.js'
const heroRoot = ref<HTMLElement | null>(null)
onMounted(() => heroResize(heroRoot.value))

const stats = [
  { value: '6+', label: 'years designing for web & mobile' },
  { value: '2', label: 'live client products in 2026' },
  { value: '3', label: 'countries: Pakistan, Greece, Qatar' },
]
const brands = ['FeroFerto', 'RantevouOS', 'La Victoire DBD', 'Grey Owls Technologies', 'Chic and Clicks', 'Fast Academy', 'Upwork']
const pad = (n: number) => String(n + 1).padStart(2, '0')
</script>

<template>
  <div>
    <!-- HERO: the headline is a selected layer on a canvas -->
    <section class="canvas-dots relative overflow-hidden">
      <div data-hero-bounds class="mx-auto max-w-6xl px-5 pb-12 pt-14 sm:px-8 md:pb-16 md:pt-20">
        <div class="flex flex-wrap items-center gap-3">
          <p class="chip !text-ink">{{ profile.role }} · {{ profile.location }}</p>
          <p class="chip">
            <span class="relative flex size-2"><span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span class="relative inline-flex size-2 rounded-full bg-emerald-500" /></span>
            Available from January
          </p>
        </div>

        <div ref="heroRoot" class="relative mt-12 inline-block max-w-full md:mt-14">
          <SelectionFrame label="Headline" class="hero-in" data-hero-frame>
            <h1 class="hero-h1 px-3 py-2 sm:px-5 sm:py-3">
              <span class="hero-word display-wide block">Interfaces</span>
              <span class="hero-word display-narrow block pb-[0.06em] text-muted">that get out</span>
              <span class="hero-word display-wide block whitespace-nowrap">of the way.</span>
            </h1>
          </SelectionFrame>

          <!-- cursor + name tag, like a collaborator in the file -->
          <div data-hero-cursor class="pointer-events-none absolute -bottom-12 right-[8%] z-10 flex items-start sm:-bottom-10" aria-hidden="true">
            <svg width="18" height="20" viewBox="0 0 18 20" class="origin-top-left drop-shadow-sm"><path d="M1 1l15 7.5-6.5 1.8L6.7 18z" fill="#E5337A" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" /></svg>
            <span class="ml-0.5 mt-4 rounded-md rounded-tl-none bg-redline px-2 py-1 text-[13px] font-medium text-white">{{ profile.first }}</span>
          </div>

          <div class="spec absolute left-0 top-full mt-4" aria-hidden="true">
            <div class="flex flex-wrap gap-1">
              <span data-spec="bold" class="spec-tag">Sora 700 · 136px</span>
              <span data-spec="light" class="spec-tag">Sora 300 · 136px</span>
              <span data-spec="lh" class="spec-tag">line-height 0.98 · 133px</span>
            </div>
          </div>
        </div>

        <div class="mt-20 grid gap-10 md:mt-24 md:grid-cols-[1.4fr_1fr] md:items-end">
          <p class="spec-outline t-lead max-w-xl text-ink/80">{{ profile.intro }}</p>
          <div class="flex flex-wrap gap-3 md:justify-end">
            <NuxtLink to="/#work" class="btn btn-dark">See selected work <span aria-hidden="true">↓</span></NuxtLink>
            <a :href="`mailto:${profile.email}`" class="btn btn-line">Email me</a>
          </div>
        </div>

        <dl class="mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-[28px] bg-line ring-1 ring-line sm:grid-cols-3">
          <div v-for="s in stats" :key="s.label" class="flex items-baseline gap-4 bg-sheet px-6 py-5 sm:block">
            <dt class="sr-only">{{ s.label }}</dt>
            <dd class="t-num">{{ s.value }}</dd>
            <dd class="t-body text-muted sm:mt-2">{{ s.label }}</dd>
          </div>
        </dl>
      </div>

      <!-- Brands & companies I've designed for -->
      <div class="border-t border-line bg-paper/70 py-6 backdrop-blur-sm">
        <div class="mx-auto mb-4 max-w-6xl px-5 sm:px-8"><p class="eyebrow">Brands &amp; teams I've designed for</p></div>
        <div class="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <ul class="marquee flex w-max gap-12 pr-12" aria-label="Clients and employers">
            <li v-for="(b, i) in [...brands, ...brands]" :key="i" :aria-hidden="i >= brands.length" class="flex items-center gap-12 whitespace-nowrap font-display text-[clamp(1.375rem,2.4vw,1.875rem)] font-semibold tracking-[-0.03em] text-ink/70">
              {{ b }}<span class="size-2 rotate-45 bg-select/70" aria-hidden="true" />
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- LIVE WORK on animated device mockups -->
    <DeviceShowcase />

    <SpecGap :px="96" />

    <!-- WORK -->
    <section id="work" class="scroll-mt-24">
      <div class="mx-auto max-w-6xl px-5 pb-24 pt-12 sm:px-8">
        <div class="mb-14 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p class="eyebrow">Selected work · 2023 — 2026</p>
            <h2 class="t-h2 mt-4"><span class="display-wide">Selected</span> <span class="display-narrow text-muted">work</span></h2>
          </div>
          <p class="t-body max-w-sm text-muted">Six projects, two of them live client work. Hover a project, or scroll on your phone, to play its key flow.</p>
        </div>

        <ul class="grid gap-8 md:grid-cols-2">
          <li v-for="(p, i) in projects" :key="p.slug" :class="i < 2 ? 'md:col-span-2' : ''">
            <!-- The interactive card can't be one big link, or every click in the demo would navigate. -->
            <article class="card group p-3 transition-shadow hover:shadow-[0_24px_60px_-30px_rgba(20,20,40,.35)] sm:p-4" :class="i < 2 ? 'lg:grid lg:grid-cols-[1.35fr_1fr] lg:gap-4' : 'flex flex-col'" data-demo-host>
              <SelectionFrame :always="false">
                <div class="spec-outline flex min-h-[400px] flex-col overflow-hidden rounded-[20px] bg-paper md:min-h-[460px]"><div class="flex flex-1 transition-colors group-hover:bg-white">
                  <ProjectMock :kind="p.mock" trigger="hover" />
                </div></div>
              </SelectionFrame>

              <div class="flex flex-1 flex-col px-3 pb-3 pt-7 sm:px-5" :class="i < 2 ? 'lg:py-8' : ''">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-[13px] text-select">{{ pad(i) }}</span>
                  <span class="chip !text-ink">{{ p.client }}</span>
                  <span class="chip">{{ p.platform }}</span>
                  <span class="chip">{{ p.year }}</span>
                  <span v-if="p.status" class="chip !bg-redline/10 !text-redline !ring-redline/20">{{ p.status }}</span>
                </div>
                <h3 class="t-h3 mt-5 text-balance">
                  <NuxtLink :to="`/work/${p.slug}`" class="hover:text-select">{{ p.title }}</NuxtLink>
                </h3>
                <p class="t-body mt-3 text-muted">{{ p.summary }}</p>
                <dl class="mt-7 grid grid-cols-2 gap-6 border-t border-line pt-6">
                  <div v-for="o in p.outcome" :key="o.label">
                    <dt class="sr-only">{{ o.label }}</dt>
                    <dd class="t-num">{{ o.value }}</dd>
                    <dd class="mt-2 text-[15px] leading-snug text-muted">{{ o.label }}</dd>
                  </div>
                </dl>
                <div class="mt-auto flex flex-wrap gap-3 pt-8">
                  <NuxtLink :to="`/work/${p.slug}`" class="btn btn-line flex-1 sm:flex-none">Read the case study <span aria-hidden="true" class="transition-transform group-hover:translate-x-1">→</span></NuxtLink>
                  <a v-if="p.live" :href="p.live.url" target="_blank" rel="noopener" class="btn btn-dark flex-1 sm:flex-none">Live site <span aria-hidden="true">↗</span></a>
                </div>
              </div>
            </article>
          </li>
        </ul>
      </div>
    </section>

    <SpecGap :px="96" />

    <!-- PROCESS: a real sequence, so it's numbered -->
    <section id="process" class="scroll-mt-24 border-y border-line bg-sheet">
      <div class="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <div class="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div>
            <p class="eyebrow">Process</p>
            <h2 class="t-h2 mt-4"><span class="display-wide block">How I</span><span class="display-narrow block text-muted">work</span></h2>
            <p class="t-body mt-6 max-w-xs text-muted">The same six steps, whether it's a single feature or a whole product. Steps 3–5 usually loop.</p>
          </div>
          <ol class="grid gap-px overflow-hidden rounded-[28px] bg-line ring-1 ring-line sm:grid-cols-2 lg:grid-cols-3">
            <li v-for="(s, i) in process" :key="s.step" class="group bg-sheet p-7 transition-colors hover:bg-white">
              <span class="font-mono text-[13px] text-select">{{ pad(i) }}</span>
              <h3 class="t-h3 mt-8 transition-colors group-hover:text-select">{{ s.step }}</h3>
              <p class="t-body mt-3 text-muted">{{ s.body }}</p>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <SpecGap :px="96" />

    <!-- ABOUT -->
    <section id="about" class="scroll-mt-24">
      <div class="mx-auto grid max-w-6xl gap-16 px-5 py-24 sm:px-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p class="eyebrow">About</p>
          <h2 class="t-h2 mt-4"><span class="display-wide">Designer</span> <span class="display-narrow text-muted">who builds</span></h2>
          <div class="t-lead mt-8 space-y-5 text-ink/80">
            <p>I'm {{ profile.first }}, a UI/UX designer who also builds the interfaces I design. Since 2019 I've worked with e-commerce brands, delivery and booking startups and agencies across Pakistan, Greece and Qatar.</p>
            <p>I'm happiest in the space between research and pixels: turning interview notes into a flow, then a prototype that settles an argument faster than a meeting would.</p>
          </div>

          <h3 class="eyebrow mt-16">Experience</h3>
          <ul class="mt-5 divide-y divide-line border-y border-line">
            <li v-for="x in experience" :key="x.org + x.years" class="grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[9rem_1fr]">
              <span class="font-mono text-[13px] text-muted sm:pt-1">{{ x.years }}</span>
              <div class="min-w-0">
                <p class="text-[17px] font-semibold">{{ x.org }} <span class="font-normal text-muted">· {{ x.role }}</span></p>
                <p class="mt-1 text-[15px] text-muted">{{ x.place }}</p>
                <p class="mt-2 text-[15px] leading-relaxed text-ink/75">{{ x.note }}</p>
              </div>
            </li>
          </ul>
        </div>

        <div class="grid content-start gap-5">
          <div v-for="(items, group) in skills" :key="group" class="card p-7">
            <h3 class="eyebrow">{{ group }}</h3>
            <ul class="mt-5 flex flex-wrap gap-2">
              <li v-for="it in items" :key="it" class="rounded-full bg-paper px-4 py-2 text-[15px] ring-1 ring-line">{{ it }}</li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <ContactSection />
  </div>
</template>

<style scoped>
.hero-h1 { font-size: calc(clamp(3rem, 12.5vw, 8.5rem) * var(--k, 1)); }
.hero-word { transition: color .3s ease; }
.hero-word:hover { color: var(--color-select); }

@media (prefers-reduced-motion: no-preference) {
  .hero-in { animation: frame-in .9s cubic-bezier(.2,.8,.2,1) backwards; }
  .hero-in .hero-word { animation: word-in .9s cubic-bezier(.2,.8,.2,1) both; }
  .hero-in .hero-word:nth-child(2) { animation-delay: .08s; }
  .hero-in .hero-word:nth-child(3) { animation-delay: .16s; }
}
@media (prefers-reduced-motion: reduce) { .marquee { animation: none; } }
@keyframes frame-in { from { clip-path: inset(-12px 100% -40px -12px); } to { clip-path: inset(-12px -20% -40px -12px); } }
@keyframes word-in { from { transform: translateY(.35em); opacity: 0; } }
</style>
