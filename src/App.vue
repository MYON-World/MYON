<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import {
  checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts,
  cleanUpdateUrl, nextUpdateUrl, entryDecision
} from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import MonthCalendar from './components/MonthCalendar.vue'
import HolidayCountdown from './components/HolidayCountdown.vue'

const appOpened = ref(false)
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
    <section v-else class="rion-screen" aria-label="마이온">
      <header class="rion-header">
        <div class="rion-header-brand"><RionSymbol /><span>리온</span></div>
        <time class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="한국 표준시">
          <span class="standard-clock-time">{{ clockLabel.time }}</span>
          <span class="standard-clock-date">{{ clockLabel.date }}</span>
        </time>
      </header>
      <section class="rion-content" aria-label="콘텐츠 영역">
        <MonthCalendar :now-ms="clock.nowMs" />
        <HolidayCountdown :now-ms="clock.nowMs" />
        <section class="development-roadmap" aria-label="개발 로드맵">
          <h2>개발 로드맵</h2>
          <ul>
            <li>일정 추가 예정</li>
            <li>추가된 일정의 게임화 적용 예정</li>
          </ul>
        </section>
      </section>
    </section>
  </main>
</template>

<style scoped>
.development-roadmap { max-width: 600px; margin: 0 auto; padding: 0 12px 24px; }
.development-roadmap h2 { font-size: 15px; font-weight: 650; margin: 0 0 8px; }
.development-roadmap ul { margin: 0; padding: 0 0 0 18px; font-size: 13px; line-height: 1.7; color: #b7c9d6; }
</style>
