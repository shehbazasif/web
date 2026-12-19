<script setup lang="ts">
import { projects, profile } from '~/data/site'
const route = useRoute()
const i = projects.findIndex(p => p.slug === route.params.slug)
if (i < 0) throw createError({ statusCode: 404, statusMessage: 'Case study not found', fatal: true })
const p = projects[i]!
const next = projects[(i + 1) % projects.length]!
useSeoMeta({ title: `${p.client}: ${p.title} — ${profile.name}`, description: p.summary })
</script>

<template>
  <article>
    <header class="canvas-dots">
      <div class="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 md:pt-14">
        <NuxtLink to="/#work" class="chip hover:!text-ink">← All work</NuxtLink>
        <p class="eyebrow mt-10">{{ p.client }} · {{ p.year }}</p>
        <h1 class="t-h2 mt-5 max-w-4xl text-balance">{{ p.title }}</h1>
        <dl class="mt-10 grid max-w-3xl grid-cols-2 gap-6 border-t border-line pt-6 sm:grid-cols-4 t-body">
          <div><dt class="eyebrow">Role</dt><dd class="mt-1.5">{{ p.role }}</dd></div>
          <div><dt class="eyebrow">Platform</dt><dd class="mt-1.5">{{ p.platform }}</dd></div>
          <div v-for="o in p.outcome" :key="o.label"><dt class="eyebrow">{{ o.label }}</dt><dd class="t-num mt-2">{{ o.value }}</dd></div>
        </dl>
      </div>
    </header>

    <div class="mx-auto max-w-6xl px-4 sm:px-8">
      <SelectionFrame :label="`${p.client} / Final`">
        <div class="w-full bg-sheet ring-1 ring-line"  :class="'flex min-h-[460px] md:min-h-[540px]'"><ProjectMock :kind="p.mock" /></div>
      </SelectionFrame>
    </div>

    <DeviceShowcase v-if="p.live" :only="p.slug" :heading="false" class="mt-24" />

    <div class="mx-auto grid max-w-6xl gap-16 px-4 py-24 sm:px-8 md:grid-cols-[1fr_2fr]">
      <h2 class="eyebrow">The problem</h2>
      <p class="t-lead !text-[clamp(1.25rem,2vw,1.625rem)]">{{ p.problem }}</p>

      <h2 class="eyebrow">What I did</h2>
      <ol class="space-y-10">
        <li v-for="(a, n) in p.approach" :key="a.title" class="grid grid-cols-[2.5rem_1fr]">
          <span class="font-mono text-[13px] text-select pt-2">{{ String(n + 1).padStart(2, '0') }}</span>
          <div>
            <h3 class="t-h3 !text-[1.5rem]">{{ a.title }}</h3>
            <p class="t-body mt-2 text-muted">{{ a.body }}</p>
          </div>
        </li>
      </ol>

      <h2 class="eyebrow">What I learned</h2>
      <blockquote class="border-l-2 border-redline pl-6 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-light leading-snug tracking-[-0.02em]">{{ p.learned }}</blockquote>
    </div>

    <NuxtLink :to="`/work/${next.slug}`" class="group block border-t border-line">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-12 sm:px-8">
        <div>
          <p class="eyebrow">Next case study</p>
          <p class="t-h3 mt-3 group-hover:text-select">{{ next.client }}: {{ next.title }}</p>
        </div>
        <span class="text-3xl transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
      </div>
    </NuxtLink>
  </article>
</template>
