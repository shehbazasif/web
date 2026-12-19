<script setup lang="ts">
// Live sites on a MacBook + iPhone, built in code so they can move:
// the laptop leans up as you scroll in, the screens scroll through the real
// site, and the stage tilts slightly with the pointer.
import { projects } from '~/data/site'

const props = defineProps<{ only?: string; heading?: boolean }>()
const items = computed(() => projects.filter(p => p.live && (!props.only || p.slug === props.only)))
const active = ref(0)
const p = computed(() => items.value[active.value]!)

const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
let raf = 0
function update() {
  raf = 0
  const el = stage.value, r = root.value
  if (!el || !r) return
  const b = el.getBoundingClientRect()
  const prog = Math.min(1, Math.max(0, (innerHeight - b.top) / (innerHeight * 0.85)))
  r.style.setProperty('--p', prog.toFixed(3))
}
const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
function onMove(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || !root.value) return
  const b = root.value.getBoundingClientRect()
  root.value.style.setProperty('--mx', (((e.clientX - b.left) / b.width) - 0.5).toFixed(3))
  root.value.style.setProperty('--my', (((e.clientY - b.top) / b.height) - 0.5).toFixed(3))
}
function onLeave() { root.value?.style.setProperty('--mx', '0'); root.value?.style.setProperty('--my', '0') }
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { root.value?.style.setProperty('--p', '1'); return }
  update()
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onScroll)
})
onBeforeUnmount(() => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf) })
</script>

<template>
  <section
    ref="root"
    class="showcase relative overflow-hidden bg-[#0E0D16] text-white"
    :style="{ '--accent': p.live!.accent }"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <div class="glow pointer-events-none absolute inset-0" aria-hidden="true" />
    <div class="grain pointer-events-none absolute inset-0 opacity-[.07]" aria-hidden="true" />

    <div class="relative mx-auto max-w-6xl px-5 pb-20 pt-20 sm:px-8 md:pb-28 md:pt-28">
      <div v-if="heading !== false" class="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p class="eyebrow !text-white/55">Live work · in the browser</p>
          <h2 class="t-h2 mt-4"><span class="display-wide">Designed,</span> <span class="display-narrow text-white/60">built &amp; live</span></h2>
          <p class="t-lead mt-5 max-w-xl text-white/70">Not just Figma frames. These two products are designed by me and running today. Scroll, hover or tap a tab.</p>
        </div>
        <div v-if="items.length > 1" role="tablist" aria-label="Live projects" class="flex gap-1 self-start rounded-full bg-white/8 p-1 ring-1 ring-white/12 md:self-end">
          <button
            v-for="(it, i) in items" :key="it.slug" type="button" role="tab" :aria-selected="i === active"
            class="h-12 rounded-full px-5 text-[15px] font-medium transition"
            :class="i === active ? 'bg-white text-ink' : 'text-white/70 hover:text-white'"
            @click="active = i"
          >{{ it.client }}</button>
        </div>
      </div>

      <!-- STAGE -->
      <div ref="stage" class="stage relative mx-auto mt-14 max-w-[980px] md:mt-20">
        <div class="device-tilt">
          <!-- MacBook -->
          <div class="laptop relative mx-auto w-[94%]">
            <div class="lid relative rounded-[18px] bg-[#0b0b0f] p-[1.6%] shadow-[0_0_0_1.5px_#3a3a44,0_50px_100px_-30px_rgba(0,0,0,.8)] sm:rounded-[24px]">
              <span class="absolute left-1/2 top-[0.6%] z-10 h-[2.2%] w-[11%] -translate-x-1/2 rounded-b-[8px] bg-[#0b0b0f]" aria-hidden="true" />
              <div class="screen relative aspect-[16/10] overflow-hidden rounded-[6px] bg-white sm:rounded-[10px]">
                <!-- browser bar -->
                <div class="flex h-[6.5%] min-h-5 items-center gap-2 border-b border-black/8 bg-[#F4F4F6] px-[2%]">
                  <span class="flex gap-1" aria-hidden="true"><i class="size-[7px] rounded-full bg-[#FF5F57] sm:size-2.5" /><i class="size-[7px] rounded-full bg-[#FEBC2E] sm:size-2.5" /><i class="size-[7px] rounded-full bg-[#28C840] sm:size-2.5" /></span>
                  <span class="mx-auto flex max-w-[50%] items-center gap-1.5 truncate rounded-md bg-white px-3 py-0.5 font-mono text-[9px] text-black/60 ring-1 ring-black/5 sm:text-[12px]">
                    <svg viewBox="0 0 12 12" class="size-2.5 shrink-0" aria-hidden="true"><path d="M3.5 5V3.8a2.5 2.5 0 015 0V5M2.5 5h7v5.5h-7z" fill="none" stroke="currentColor" stroke-width="1.2" /></svg>
                    {{ p.live!.host }}
                  </span>
                </div>
                <div class="scroller relative h-[93.5%] overflow-hidden">
                  <img :key="p.slug + 'd'" :src="p.live!.desk" :alt="`${p.client} live website, desktop`" class="shot w-full" loading="lazy" decoding="async">
                </div>
              </div>
            </div>
            <!-- base -->
            <div class="base relative mx-auto -mt-[2px] h-[clamp(10px,2.4vw,22px)] w-[112%] -translate-x-[5.36%] rounded-b-[40%_100%] bg-gradient-to-b from-[#d7d8de] via-[#b9bac2] to-[#6f7079]" aria-hidden="true">
              <span class="absolute left-1/2 top-0 h-[38%] w-[14%] -translate-x-1/2 rounded-b-xl bg-[#9c9da6]" />
            </div>
            <div class="mx-auto h-6 w-[90%] rounded-[50%] bg-black/60 blur-xl" aria-hidden="true" />
          </div>

          <!-- iPhone -->
          <div class="phone absolute bottom-[4%] right-[-1%] w-[24%] max-w-[230px] sm:right-[1%]">
            <div class="relative rounded-[18%/8.5%] bg-[#0b0b0f] p-[4%] shadow-[0_0_0_1.5px_#3a3a44,0_40px_80px_-20px_rgba(0,0,0,.85)]">
              <span class="absolute left-1/2 top-[3.4%] z-10 h-[3.2%] w-[30%] -translate-x-1/2 rounded-full bg-black" aria-hidden="true" />
              <div class="scroller relative aspect-[9/19.5] overflow-hidden rounded-[14%/6.6%] bg-white">
                <img :key="p.slug + 'p'" :src="p.live!.phone" :alt="`${p.client} live website, mobile`" class="shot shot-slow w-full" loading="lazy" decoding="async">
              </div>
            </div>
          </div>

          <!-- floating cards (Figma-comment style) -->
          <div class="float f1 absolute -left-[4%] top-[10%] hidden w-56 rounded-2xl bg-white/95 p-4 text-ink shadow-2xl ring-1 ring-black/5 lg:block">
            <p class="font-mono text-[12px] uppercase tracking-[0.1em] text-muted">My role</p>
            <p class="mt-1.5 text-[15px] font-semibold leading-snug">{{ p.role }}</p>
            <p class="mt-2 text-[13px] text-muted">{{ p.platform }} · {{ p.year }}</p>
          </div>
          <div class="float f2 absolute -right-[5%] top-[2%] hidden w-52 rounded-2xl bg-white/95 p-4 text-ink shadow-2xl ring-1 ring-black/5 lg:block">
            <p class="font-display text-[34px] font-bold leading-none tracking-[-0.04em]" :style="{ color: p.live!.accent }">{{ p.outcome[0]!.value }}</p>
            <p class="mt-2 text-[14px] leading-snug text-muted">{{ p.outcome[0]!.label }}</p>
          </div>
          <div class="float f3 absolute -left-[2%] bottom-[16%] hidden items-center gap-2 rounded-full bg-white/95 py-2 pl-2 pr-4 text-ink shadow-2xl ring-1 ring-black/5 lg:flex">
            <span class="relative flex size-6 items-center justify-center rounded-full" :style="{ background: p.live!.accent }"><span class="absolute inline-flex size-full animate-ping rounded-full opacity-40" :style="{ background: p.live!.accent }" /><span class="size-2 rounded-full bg-white" /></span>
            <span class="text-[14px] font-medium">Live now · {{ p.live!.host }}</span>
          </div>
        </div>
      </div>

      <!-- caption + actions -->
      <div class="mt-12 grid gap-6 border-t border-white/12 pt-8 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p class="t-h3">{{ p.client }}: <span class="text-white/60">{{ p.title }}</span></p>
          <p class="t-body mt-2 max-w-2xl text-white/60">{{ p.summary }}</p>
        </div>
        <div class="flex flex-wrap gap-3">
          <a :href="p.live!.url" target="_blank" rel="noopener" class="btn text-white" :style="{ background: p.live!.accent }">Visit live site <span aria-hidden="true">↗</span></a>
          <NuxtLink v-if="!only" :to="`/work/${p.slug}`" class="btn bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15">Case study</NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.showcase { --p: 0; --mx: 0; --my: 0; }
.glow {
  background:
    radial-gradient(60% 50% at 50% 62%, color-mix(in oklab, var(--accent) 55%, transparent), transparent 70%),
    radial-gradient(40% 40% at 85% 10%, color-mix(in oklab, var(--accent) 25%, transparent), transparent 70%);
  transition: background .6s ease;
}
.grain { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E"); }

.stage { perspective: 1800px; }
.device-tilt {
  transform-style: preserve-3d;
  transform-origin: 50% 100%;
  transform:
    translateY(calc((1 - var(--p)) * 60px))
    rotateX(calc((1 - var(--p)) * 28deg + var(--my) * -4deg))
    rotateY(calc(var(--mx) * 6deg))
    scale(calc(.9 + var(--p) * .1));
  transition: transform .25s ease-out;
  will-change: transform;
}
.phone { transform: translateY(calc((1 - var(--p)) * 120px)) translateZ(60px); opacity: calc(.2 + var(--p)); }
.phone > div { animation: bob 6s ease-in-out infinite; }

.scroller { container-type: size; }
.shot { display: block; animation: shot-scroll 26s cubic-bezier(.65,0,.35,1) infinite alternate; }
.shot-slow { animation-duration: 32s; animation-delay: -6s; }
.showcase:hover .shot { animation-play-state: paused; }
@keyframes shot-scroll {
  0%, 8% { transform: translateY(0); }
  92%, 100% { transform: translateY(calc(-100% + 100cqh)); }
}

.float { animation: bob 7s ease-in-out infinite; transform: translateZ(90px); }
.f2 { animation-delay: -2s; }
.f3 { animation-delay: -4s; }
@keyframes bob { 50% { translate: 0 -10px; } }
</style>
