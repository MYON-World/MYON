<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import { isMobileDevice, enterMobileFullscreen } from './fullscreen.js'

const appOpened = ref(false)
const checking = ref(false)
const status = ref('')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
let clockTimer
function refreshClock() { clock.value = sampleClock(clock.value) }

async function openRion(requestFullscreen = false) {
  if (checking.value || appOpened.value) return
  checking.value = true
  if (requestFullscreen) void enterMobileFullscreen(document, isMobileDevice(navigator))
  try {
    await runEntryChecks({
      revisionCheck: () => checkRevision({ fetcher: fetch, url: new URL(`${import.meta.env.BASE_URL}revision.txt`, document.baseURI), revision: import.meta.env.VITE_BUILD_REVISION }),
      onStep: message => { status.value = message }
    })
    appOpened.value = true
  } finally { checking.value = false }
}

onMounted(() => {
  refreshClock()
  clockTimer = setInterval(refreshClock, 1000)
  document.addEventListener('visibilitychange', refreshClock)
  void openRion()
})
onUnmounted(() => {
  clearInterval(clockTimer)
  document.removeEventListener('visibilitychange', refreshClock)
})
</script>

<template>
  <main class="entry-screen" :class="{ 'app-open': appOpened }">
    <section v-if="!appOpened && !checking" class="rion-home" aria-label="마이온 시작 화면">
      <button class="rion-app" type="button" @click="openRion(true)" aria-label="리온 앱 실행">
        <RionSymbol />
        <span class="app-label">리온</span>
      </button>
    </section>
    <section v-else-if="checking" class="rion-check" aria-label="리온 연결 확인">
      <div class="rion-check-content">
        <RionSymbol />
        <p role="status" aria-live="polite">{{ status }}</p>
      </div>
    </section>
    <section v-else class="rion-screen" aria-label="리온 앱 화면">
      <header class="rion-header">
        <div class="rion-header-brand"><RionSymbol /><span>리온</span></div>
        <time class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="한국 표준시">
          <span class="standard-clock-time">{{ clockLabel.time }}</span>
          <span class="standard-clock-date">{{ clockLabel.date }}</span>
        </time>
      </header>
    </section>
  </main>
</template>
