<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts, cleanUpdateUrl, nextUpdateUrl, entryDecision } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import { createPlayer, nextDrive, unlockTaxiTime, startTaxiRide, tickTaxiRide, rideProgress, availableTaxiUpgrades } from './player.js'
import { selectedContent } from './level-data.js'

const appOpened = ref(false)
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('업데이트 확인 중…')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
const player = ref(createPlayer())
const activeContent = computed(() => selectedContent(player.value.contentId, player.value.level))
const taxiUpgrades = computed(() => availableTaxiUpgrades(player.value))
const progress = computed(() => rideProgress(player.value, clock.value.nowMs))
const isDriving = computed(() => player.value.timeUnlocked && player.value.startedAtMs !== null && !player.value.arrived)
function rideTimeLabel(seconds) {
  const whole = Math.max(0, Math.ceil(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2,'0')}`
}

let clockTimer
function refreshClock() {
  clock.value = sampleClock(clock.value)
  player.value = tickTaxiRide(player.value, clock.value.nowMs)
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
  if (isDriving.value) return
  player.value = player.value.arrived ? nextDrive(player.value) : startTaxiRide(player.value, Date.now())
}

function unlockTime() {
  player.value = unlockTaxiTime(player.value)
}

function retryUpdate() {
  const target = nextUpdateUrl(cleanUpdateUrl(window.location.href))
  if (target) window.location.replace(target)
}

onMounted(() => {
  // Testing mode: no player progress is loaded or persisted.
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
          <p class="taxi-completed-count">완료 운행 {{ player.tripsCompleted }}회</p>
          <section class="taxi-card" aria-label="택시 운행">
            <span class="taxi-label">{{ player.timeUnlocked ? '운행 시간' : '운행 거리' }}</span>
            <strong class="taxi-distance">
              {{ player.timeUnlocked ? player.durationMinutes : player.distanceKm }}
              <small>{{ player.timeUnlocked ? '분' : 'km' }}</small>
            </strong>
            <template v-if="player.timeUnlocked">
              <p v-if="isDriving" class="taxi-time-detail" role="status">남은 시간 {{ rideTimeLabel(progress.remainingSeconds) }}</p>
              <p class="taxi-time-detail">이동 {{ progress.distanceKm.toFixed(2) }} / {{ progress.totalKm.toFixed(2) }} km · 50 km/h 기준</p>
            </template>
            <p v-if="player.arrived" class="taxi-arrival" role="status">도착 완료 · 경험치 +1</p>
          </section>
          <button class="story-action taxi-button" type="button" :disabled="isDriving" @click="drive">
            {{ player.arrived ? '다음 운행' : isDriving ? '운행 중' : '운행 시작' }}
          </button>
          <div v-if="taxiUpgrades.length" class="taxi-upgrades" aria-label="택시 업그레이드">
            <template v-for="upgrade in taxiUpgrades" :key="upgrade.id">
              <button v-if="upgrade.id === 'time' && !player.timeUnlocked"
                class="story-action taxi-upgrade" type="button" @click="unlockTime">시간운행 해금</button>
              <p v-else-if="upgrade.id === 'time'" class="taxi-upgrade-status">시간운행 · 해금 완료</p>
              <button v-else class="story-action taxi-upgrade" type="button" disabled>
                {{ upgrade.label }} 해금 · 세부 조건 미정
              </button>
            </template>
          </div>
        </div>
      </section>
    </section>
  </main>
</template>
