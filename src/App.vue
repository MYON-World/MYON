<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts, cleanUpdateUrl, nextUpdateUrl, entryDecision } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import { createPlayer, loadPlayer, savePlayer, arrive, nextDrive } from './player.js'
import { selectedContent } from './level-data.js'

const appOpened = ref(false)
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('업데이트 확인 중…')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
const player = ref(createPlayer())
const activeContent = computed(() => selectedContent(player.value.contentId, player.value.level))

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
        url: revisionRequestUrl(new URL(`${import.meta.env.BASE_URL}revision.txt`, document.baseURI)),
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
      try { window.history.replaceState(window.history.state, '', cleanUpdateUrl(href)) } catch { /* URL cleanup is optional */ }
    }
    appOpened.value = true
  } catch {
    updateBlocked.value = true
    status.value = '업데이트 확인 실패 · 다시 시도해 주세요'
  } finally {
    checking.value = false
  }
}

function drive() {
  player.value = player.value.arrived ? nextDrive(player.value) : arrive(player.value)
  savePlayer(window.localStorage, player.value)
}

function retryUpdate() {
  const target = nextUpdateUrl(cleanUpdateUrl(window.location.href))
  if (target) window.location.replace(target)
}

onMounted(() => {
  player.value = loadPlayer(window.localStorage)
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
      <div class="user-level" aria-label="유저 레벨과 경험치">
        <span>유저 레벨 <strong>Lv.{{ player.level }}</strong></span>
        <span class="user-exp">경험치 {{ player.experience.toLocaleString('ko-KR') }}</span>
      </div>
      <section class="rion-content" aria-label="콘텐츠 영역">
        <div class="taxi-page">
          <h1 class="taxi-title">{{ activeContent?.title }}</h1>
          <section class="taxi-card" aria-label="택시 운행">
            <span class="taxi-label">운행 거리</span>
            <strong class="taxi-distance">{{ player.distanceKm }} <small>km</small></strong>
            <p v-if="player.arrived" class="taxi-arrival" role="status">도착 완료 · 경험치 +1</p>
          </section>
          <button class="story-action taxi-button" type="button" @click="drive">
            {{ player.arrived ? '다음 운행' : '운행 시작' }}
          </button>
        </div>
      </section>
    </section>
  </main>
</template>
