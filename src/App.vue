<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts, cleanUpdateUrl, nextUpdateUrl, entryDecision } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import TaxiManagement from './components/TaxiManagement.vue'
import { loadPlayerSave, persistPlayerSave, snapshotPlayerForSave } from './save.js'
import { EXP_PER_LEVEL, createPlayer, nextDrive, startTaxiUpgrade, startTaxiRide, advanceTaxi, rideProgress, availableTaxiUpgrades, isUpgradeUnlocked, canStartTaxiUpgrade, upgradeBlockReason, upgradeRemainingSeconds, buyTaxiGrowth, taxiGrowthPrice } from './player.js'
import { selectedContent } from './level-data.js'
import { selectableContents, chooseLevelContent } from './content-selection.js'
import { createManagementPlayer, advanceManagement, buyManagementVehicle, sellManagementVehicle,
  repairManagementVehicle, acceptManagementMission, startManagementUpgrade } from './taxi-management.js'

const appOpened = ref(false)
const checking = ref(false)
const updateBlocked = ref(false)
const saveBlocked = ref(false)
const saveFailed = ref(false)
const status = ref('업데이트 확인 중…')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
const player = ref(createPlayer())
const activeContent = computed(() => selectedContent(player.value.contentId, player.value.level))
const taxiUpgrades = computed(() => availableTaxiUpgrades(player.value).filter(upgrade => !isUpgradeUnlocked(player.value, upgrade.id)))
// Register a new content starter only with its complete implementation.
const contentStarters = {
  taxi: () => createPlayer(),
  'taxi-management': () => createManagementPlayer(Date.now())
}
const levelChoices = computed(() => selectableContents(player.value.level, contentStarters, undefined, player.value))
const levelExperience = computed(() => player.value.experience % EXP_PER_LEVEL)
const progress = computed(() => rideProgress(player.value, clock.value.nowMs))
const isDriving = computed(() => player.value.timeUnlocked && player.value.startedAtMs !== null && !player.value.arrived)
const upgradeClock = computed(() => upgradeRemainingSeconds(player.value, clock.value.nowMs))
const krw = value => Number(value).toLocaleString('ko-KR') + '원'
function rideTimeLabel(seconds) {
  const whole = Math.max(0, Math.ceil(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2,'0')}`
}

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
  player.value = player.value.contentId === 'taxi-management'
    ? advanceManagement(player.value, clock.value.nowMs)
    : advanceTaxi(player.value, clock.value.nowMs)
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
  if (isDriving.value || player.value.autoUnlocked) return
  player.value = player.value.arrived ? nextDrive(player.value) : startTaxiRide(player.value, Date.now())
}

function beginUpgrade(id) {
  player.value = startTaxiUpgrade(player.value, id, Date.now())
}

function buyGrowth(kind) {
  player.value = buyTaxiGrowth(player.value, kind)
}

function selectLevelContent(id) {
  player.value = chooseLevelContent(player.value, id, contentStarters)
}

function handleManagementAction({kind,id}) {
  const now=Date.now()
  const latest=advanceManagement(player.value,now)
  if (kind === 'buy') player.value = buyManagementVehicle(latest,id,now)
  else if (kind === 'sell') player.value = sellManagementVehicle(latest,id,now)
  else if (kind === 'repair') player.value = repairManagementVehicle(latest,id)
  else if (kind === 'accept') player.value = acceptManagementMission(latest,now)
  else if (kind === 'upgrade') player.value = startManagementUpgrade(latest,id,now)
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
    if (saved) {
      player.value = saved
    } else {
      // A first visit must have a durable initial game before opening.
      await persistPlayerSave(snapshotPlayerForSave(player.value))
    }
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
      <div class="user-level" aria-label="유저 레벨과 경험치">
        <div class="user-level-row">
          <strong>Lv.{{ player.level }}</strong>
          <span class="user-exp">{{ levelExperience.toLocaleString('ko-KR') }} / 1,000 EXP</span>
        </div>
        <div class="user-exp-track" role="progressbar" :aria-valuenow="levelExperience"
          aria-valuemin="0" :aria-valuemax="EXP_PER_LEVEL" aria-label="레벨 경험치">
          <div class="user-exp-fill" :style="{ width: (levelExperience / EXP_PER_LEVEL * 100) + '%' }"></div>
        </div>
      </div>
      <section class="rion-content" aria-label="콘텐츠 영역">
        <section v-if="player.pendingLevelChoices > 0" class="level-choice" aria-label="레벨업 콘텐츠 선택">
          <h2 class="level-choice-title">Lv.{{ player.level }} · 콘텐츠 선택</h2>
          <p v-if="player.pendingLevelChoices > 1" class="level-choice-note">남은 선택 {{ player.pendingLevelChoices }}회</p>
          <button v-for="choice in levelChoices" :key="choice.id"
            class="story-action level-choice-button" type="button" @click="selectLevelContent(choice.id)">
            {{ choice.title }} · {{ choice.id === player.contentId ? '계속하기' : '새로 시작' }}
          </button>
        </section>
        <div v-if="player.contentId === 'taxi'" class="taxi-page">
          <h1 class="taxi-title">{{ activeContent?.title }}</h1>
          <p v-if="player.fundsUnlocked" class="taxi-wallet">택시 전용 자금 <strong>{{ krw(player.taxiFunds) }}</strong></p>
          <p v-if="saveFailed" class="taxi-upgrade-hint" role="alert">자동저장 실패</p>
          <section class="taxi-card" aria-label="택시 운행">
            <span class="taxi-label">{{ player.timeUnlocked ? '운행 시간' : '운행 거리' }}</span>
            <strong class="taxi-distance">
              {{ player.timeUnlocked ? player.durationMinutes : player.distanceKm }}
              <small>{{ player.timeUnlocked ? '분' : 'km' }}</small>
            </strong>
            <template v-if="player.timeUnlocked">
              <p v-if="isDriving" class="taxi-time-detail" role="status">남은 시간 {{ rideTimeLabel(progress.remainingSeconds) }}</p>
              <p class="taxi-time-detail">이동 {{ progress.distanceKm.toFixed(2) }} / {{ progress.totalKm.toFixed(2) }} km</p>
            </template>
            <p v-if="player.arrived" class="taxi-arrival" role="status">
              도착 완료 · 경험치 +1
              <span v-if="player.fundsUnlocked"> · 순수입 {{ krw(player.lastNetWon) }}</span>
            </p>
          </section>
          <button class="story-action taxi-button" type="button" :disabled="isDriving || player.autoUnlocked" @click="drive">
            {{ player.autoUnlocked ? '자동운행 중' : player.arrived ? '다음 운행' : isDriving ? '운행 중' : '운행 시작' }}
          </button>
          <div v-if="taxiUpgrades.length" class="taxi-upgrades" aria-label="택시 업그레이드">
            <div v-for="upgrade in taxiUpgrades" :key="upgrade.id" class="taxi-upgrade-item">
              <p v-if="player.upgradeInProgress?.id === upgrade.id" class="taxi-upgrade-status" role="status">
                {{ upgrade.label }} · 해금 중 {{ rideTimeLabel(upgradeClock) }}
              </p>
              <template v-else>
                <button class="story-action taxi-upgrade" type="button"
                  :disabled="!canStartTaxiUpgrade(player, upgrade.id)"
                  @click="beginUpgrade(upgrade.id)">
                  {{ upgrade.label }} 해금 · {{ upgrade.costWon ? krw(upgrade.costWon) : '무료' }} ·
                  {{ upgrade.durationSeconds ? upgrade.durationSeconds / 60 + '분' : '즉시' }}
                </button>
                <p v-if="upgradeBlockReason(player, upgrade.id)" class="taxi-upgrade-hint">
                  {{ upgradeBlockReason(player, upgrade.id) }}
                </p>
              </template>
            </div>
          </div>
          <section v-if="player.fundsUnlocked" class="taxi-growth" aria-label="택시 차량 성장">
            <h2 class="taxi-growth-title">차량 성장 · {{ player.vehicleTier }}단계</h2>
            <p class="taxi-growth-note">정비비 · 운임의 10% 자동 차감</p>
            <button class="story-action taxi-growth-button" type="button"
              :disabled="player.taxiFunds < taxiGrowthPrice(player, 'comfort')"
              @click="buyGrowth('comfort')">
              편의시설 Lv.{{ player.comfortLevel }} · {{ krw(taxiGrowthPrice(player, 'comfort')) }}
              · 보너스 +200원/회
            </button>
            <button class="story-action taxi-growth-button" type="button"
              :disabled="player.taxiFunds < taxiGrowthPrice(player, 'service')"
              @click="buyGrowth('service')">
              서비스 Lv.{{ player.serviceLevel }} · {{ krw(taxiGrowthPrice(player, 'service')) }}
              · 보너스 +400원/회
            </button>
            <button v-if="player.vehicleTier === 1" class="story-action taxi-growth-button"
              type="button" :disabled="player.taxiFunds < taxiGrowthPrice(player, 'replace')"
              @click="buyGrowth('replace')">
              차량 교체 · 1,000,000원 · 2단계
            </button>
          </section>
        </div>
        <TaxiManagement v-else-if="player.contentId === 'taxi-management'"
          :player="player" :now-ms="clock.nowMs" @action="handleManagementAction"/>
      </section>
    </section>
  </main>
</template>
