<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts, cleanUpdateUrl, nextUpdateUrl, entryDecision } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import Management from './components/Management.vue'
import { loadPlayerSave, persistPlayerSave, snapshotPlayerForSave } from './save.js'
import { createManagementPlayer, advanceManagement, buyManagementVehicle, sellManagementVehicle,
  repairManagementVehicle, acceptManagementMission, startManagementUpgrade } from './management.js'
import { buyLotteryTicket } from './lottery.js'

const appOpened = ref(false)
const checking = ref(false)
const updateBlocked = ref(false)
const saveBlocked = ref(false)
const saveFailed = ref(false)
const status = ref('업데이트 확인 중…')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
const player = ref(createManagementPlayer())

let clockTimer
let canSave = false
let saveQueue = Promise.resolve()
let latestSave = 0

// Save every real state transition in order; never overwrite a loaded game with
// the temporary new-player state created before IndexedDB has finished reading.
function queueSave(state) {
  if (!canSave) return
  const snapshot = snapshotPlayerForSave(state)
  const revision = ++latestSave
  saveQueue = saveQueue.catch(() => {}).then(() => persistPlayerSave(snapshot))
    .then(() => { if (revision === latestSave) saveFailed.value = false })
    .catch(() => { saveFailed.value = true })
}

watch(player, state => queueSave(state), { flush: 'sync' })

function refreshClock() {
  clock.value = sampleClock(clock.value)
  player.value = advanceManagement(player.value, clock.value.nowMs)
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

function handleManagementAction({kind,id}) {
  const now=Date.now()
  const latest=advanceManagement(player.value,now)
  if (kind === 'buy') player.value = buyManagementVehicle(latest,id,now)
  else if (kind === 'sell') player.value = sellManagementVehicle(latest,id,now)
  else if (kind === 'repair') player.value = repairManagementVehicle(latest,id)
  else if (kind === 'accept') player.value = acceptManagementMission(latest,now)
  else if (kind === 'upgrade') player.value = startManagementUpgrade(latest,id,now)
  else if (kind === 'lotteryBuy') player.value = buyLotteryTicket(latest,now)
}

function retryUpdate() {
  if (saveBlocked.value) {
    window.location.reload()
    return
  }
  const target = nextUpdateUrl(cleanUpdateUrl(window.location.href))
  if (target) window.location.replace(target)
}

async function initialize() {
  try {
    status.value = '저장 데이터 불러오는 중…'
    const saved = await loadPlayerSave()
    if (saved) player.value = saved
    // Persist the migrated management-only state before opening the game.
    // On write failure the original IndexedDB record remains intact.
    await persistPlayerSave(snapshotPlayerForSave(player.value))
    canSave = true
    refreshClock() // Catch up elapsed rides and unlock timers after reopening.
    clockTimer = setInterval(refreshClock, 1000)
    document.addEventListener('visibilitychange', refreshClock)
    await openRion()
  } catch {
    saveBlocked.value = true
    updateBlocked.value = true
    status.value = '저장소 연결 실패 · 다시 시도해 주세요'
  }
}

onMounted(() => { void initialize() })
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
      <div class="rion-notice" role="note" aria-label="공지사항">
        <strong>공지</strong><span>MYON 게임 방향을 전면 재설계할 예정입니다.</span>
      </div>
      <section class="rion-content" aria-label="콘텐츠 영역">
        <Management :player="player" :now-ms="clock.nowMs" @action="handleManagementAction"/>
      </section>
    </section>
  </main>
</template>
