<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import {
  checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts,
  cleanUpdateUrl, nextUpdateUrl, entryDecision
} from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import ScheduleBoard from './components/ScheduleBoard.vue'

const appOpened = ref(false)
const page = ref('home')
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('업데이트 확인 중…')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))

let clockTimer

function refreshClock() {
  clock.value = sampleClock(clock.value)
}

async function openRion() {
  if (checking.value || appOpened.value) return
  checking.value = true
  updateBlocked.value = false
  try {
    const href = window.location.href
    const version = await runEntryChecks({
      revisionCheck: () => checkRevision({
        fetcher: fetch,
        url: revisionRequestUrl(new URL(import.meta.env.BASE_URL + 'revision.txt', document.baseURI)),
        revision: import.meta.env.VITE_BUILD_REVISION
      }),
      onStep: message => { status.value = message },
      requireVerified: updateAttempts(href) > 0
    })
    const decision = entryDecision(version, href)
    if (decision === 'reload') {
      const target = nextUpdateUrl(href)
      if (target) {
        window.location.replace(target)
        return
      }
    }
    if (decision === 'blocked') {
      updateBlocked.value = true
      status.value = '업데이트 확인 실패 · 다시 시도해 주세요'
      return
    }
    if (updateAttempts(href) > 0) {
      try { window.history.replaceState(window.history.state, '', cleanUpdateUrl(href)) } catch { /* optional */ }
    }
    appOpened.value = true
  } catch {
    updateBlocked.value = true
    status.value = '업데이트 확인 실패 · 다시 시도해 주세요'
  } finally {
    checking.value = false
  }
}

function retryUpdate() {
  const target = nextUpdateUrl(cleanUpdateUrl(window.location.href))
  if (target) window.location.replace(target)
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
  <main class="entry-screen">
    <section v-if="!appOpened" class="rion-check" aria-label="리온 연결 확인">
      <div class="rion-check-content">
        <RionSymbol />
        <p role="status" aria-live="polite">{{ status }}</p>
        <button v-if="updateBlocked" class="story-action update-retry" type="button" @click="retryUpdate">다시 시도</button>
      </div>
    </section>
    <template v-else>
    <section v-if="page === 'home'" class="rion-screen" aria-label="마이온 시작 페이지">
      <header class="rion-header">
        <div class="rion-header-brand"><RionSymbol /><span>MYON</span></div>
      </header>
      <section class="rion-content myon-home">
        <button class="myon-menu-button" type="button" @click="page = 'schedule'">일정관리 <span aria-hidden="true">›</span></button>
      </section>
    </section>
    <section v-else class="rion-screen" aria-label="일정관리">
      <header class="rion-header">
        <div class="rion-header-brand"><button class="myon-back" type="button" aria-label="시작 페이지로 돌아가기" @click="page = 'home'">←</button><RionSymbol /><span>일정관리</span></div>
        <time class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="한국 표준시">
          <span class="standard-clock-time">{{ clockLabel.time }}</span>
          <span class="standard-clock-date">{{ clockLabel.date }}</span>
        </time>
      </header>
      <section class="rion-content" aria-label="콘텐츠 영역">
        <ScheduleBoard :now-ms="clock.nowMs" />
      </section>
    </section>
    </template>
  </main>
</template>


<style scoped>
.myon-home { display: flex; flex-direction: column; gap: 12px; padding: 16px; }
.myon-menu-button { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 16px; border: 1px solid currentColor; border-radius: 10px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.myon-back { background: transparent; border: 0; color: inherit; font: inherit; padding: 8px; cursor: pointer; }
</style>
