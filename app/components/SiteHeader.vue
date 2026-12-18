<script setup lang="ts">
import { profile } from '~/data/site'
const { on, toggle } = useSpecs()
const open = ref(false)
const nav = [
  { label: 'Work', to: '/#work' },
  { label: 'Process', to: '/#process' },
  { label: 'About', to: '/#about' },
  { label: 'Contact', to: '/#contact' },
]
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
  const t = e.target as HTMLElement
  if (t.closest('input, textarea, select, [contenteditable]')) return
  if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey && !e.altKey) toggle()
}
const route = useRoute()
watch(() => route.fullPath, () => { open.value = false })
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <header class="sticky top-0 z-40 px-3 pt-3 sm:px-6">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 rounded-full bg-sheet/85 pl-5 pr-2 shadow-[0_10px_30px_-18px_rgba(20,20,40,.35)] ring-1 ring-line backdrop-blur-md">
      <NuxtLink to="/" class="flex items-center gap-2.5 text-[16px] font-semibold tracking-tight">
        <span class="relative inline-block size-3.5 outline-[1.5px] outline outline-select" aria-hidden="true">
          <span class="absolute -left-[3px] -top-[3px] size-[5px] border border-select bg-white" />
          <span class="absolute -right-[3px] -bottom-[3px] size-[5px] border border-select bg-white" />
        </span>
        {{ profile.name }}
      </NuxtLink>

      <nav aria-label="Primary" class="hidden md:block">
        <ul class="flex items-center gap-1 text-[15px] text-muted">
          <li v-for="n in nav" :key="n.to">
            <NuxtLink :to="n.to" class="rounded-full px-4 py-2 transition-colors hover:bg-paper hover:text-ink">{{ n.label }}</NuxtLink>
          </li>
        </ul>
      </nav>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="group flex h-12 items-center gap-2 rounded-full bg-paper pl-2 pr-2 font-mono text-[13px] text-muted ring-1 ring-line transition hover:ring-redline/50 sm:pr-4"
          :aria-pressed="on"
          aria-label="Spec mode"
          @click="toggle"
        >
          <span class="relative h-5 w-9 rounded-full transition-colors" :class="on ? 'bg-redline' : 'bg-line'">
            <span class="absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-all" :class="on ? 'left-[18px]' : 'left-0.5'" />
          </span>
          <span class="hidden sm:inline" :class="on ? 'text-redline' : ''">Spec mode</span>
          <kbd class="hidden rounded border border-line px-1.5 text-[12px] lg:inline">S</kbd>
        </button>
        <a :href="`mailto:${profile.email}`" class="btn btn-dark !h-12 hidden lg:inline-flex">Let's talk</a>
        <button
          type="button"
          class="grid size-12 place-items-center rounded-full bg-ink text-white md:hidden"
          :aria-expanded="open"
          aria-controls="mobile-nav"
          :aria-label="open ? 'Close menu' : 'Open menu'"
          @click="open = !open"
        >
          <svg viewBox="0 0 20 20" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <path v-if="!open" d="M3 7h14M3 13h14" />
            <path v-else d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>
    </div>

    <Transition enter-from-class="opacity-0 -translate-y-2" leave-to-class="opacity-0 -translate-y-2" enter-active-class="transition duration-200" leave-active-class="transition duration-150">
      <nav v-if="open" id="mobile-nav" aria-label="Primary mobile" class="mx-auto mt-2 max-w-6xl rounded-[28px] bg-sheet p-3 shadow-xl ring-1 ring-line md:hidden">
        <ul>
          <li v-for="n in nav" :key="n.to">
            <NuxtLink :to="n.to" class="flex items-center justify-between rounded-2xl px-4 py-4 font-display text-2xl font-semibold tracking-[-0.03em] hover:bg-paper" @click="open = false">
              {{ n.label }} <span class="text-muted" aria-hidden="true">→</span>
            </NuxtLink>
          </li>
        </ul>
        <a :href="`mailto:${profile.email}`" class="btn btn-dark mt-2 w-full">Email me</a>
      </nav>
    </Transition>
  </header>
</template>
