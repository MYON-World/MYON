<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts, cleanUpdateUrl, nextUpdateUrl, entryDecision } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import { catalog, acceptFlow, startFlow, advanceFlow, flowProgress, flowSearchProgress, loadFlow, saveFlow } from './quest-flow.js'
import { isMobileDevice, enterMobileFullscreen } from './fullscreen.js'

const appOpened = ref(false)
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('')
const menus = [
  { id: 'current', label: '현재' },
  { id: 'rion', label: '리온' },
  { id: 'management', label: '경영', locked: true },
]
const activeMenu = ref('current')
const requests = ref({ available: [], accepted: [], active: null, search: null, completed: [], unlocks: [] })
const availableMissions = computed(() => requests.value.available.map(id => catalog.find(m => m.id === id)).filter(Boolean))
const acceptedMissions = computed(() => requests.value.accepted.map(q => ({ ...q, mission: catalog.find(m => m.id === q.id) })))
const activeQuest = computed(() => acceptedMissions.value.find(q => q.id === requests.value.active?.id))
const activeMission = computed(() => activeQuest.value?.mission)
const missionNow = ref(Date.now())
const missionProgress = computed(() => flowProgress(requests.value, missionNow.value))
const missionSearchProgress = computed(() => flowSearchProgress(requests.value, missionNow.value))
let missionFrame = null
function setMissionState(next) {
  if (next === requests.value) return
  requests.value = next
  saveFlow(next)
}
function scheduleMissionFrame() {
  if (missionFrame !== null || document.hidden || (!requests.value.active && !requests.value.search)) return
  missionFrame = requestAnimationFrame(() => {
    missionFrame = null
    refreshMissions()
  })
}
function refreshMissions() {
  if (!appOpened.value) return
  missionNow.value = Date.now()
  setMissionState(advanceFlow(requests.value, missionNow.value))
  scheduleMissionFrame()
}
function acceptMission(id) {
  if (!appOpened.value) return
  refreshMissions()
  setMissionState(acceptFlow(requests.value, id, missionNow.value))
  scheduleMissionFrame()
}
function startMission(id) {
  if (!appOpened.value) return
  refreshMissions()
  setMissionState(startFlow(requests.value, id, missionNow.value))
  activeMenu.value = 'current'
  scheduleMissionFrame()
}
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
let clockTimer
function refreshClock() { clock.value = sampleClock(clock.value) }

async function openRion(requestFullscreen = false) {
  if (checking.value || appOpened.value) return
  checking.value = true
  if (requestFullscreen) void enterMobileFullscreen(document, isMobileDevice(navigator))
  let navigating = false
  updateBlocked.value = false
  try {
    const href = window.location.href
    const version = await runEntryChecks({
      revisionCheck: () => checkRevision({ fetcher: fetch, url: revisionRequestUrl(new URL(`${import.meta.env.BASE_URL}revision.txt`, document.baseURI)), revision: import.meta.env.VITE_BUILD_REVISION }),
      onStep: message => { status.value = message },
      requireVerified: updateAttempts(href) > 0
    })
    const decision = entryDecision(version, href)
    if (decision === 'reload') {
      const target = nextUpdateUrl(href)
      window.location.replace(target)
      navigating = true
      return
    }
    if (decision === 'blocked') {
      updateBlocked.value = true
      status.value = '업데이트 확인 실패 · 다시 시도해 주세요'
      return
    }
    if (version === 'current' && updateAttempts(href) > 0) {
      try { window.history.replaceState(window.history.state, '', cleanUpdateUrl(href)) } catch { /* URL cleanup is optional */ }
    }
    // Restore only after the version checks; older builds must not overwrite the save.
    missionNow.value = Date.now()
    setMissionState(loadFlow(undefined, missionNow.value))
    appOpened.value = true
    scheduleMissionFrame()
  } catch {
    updateBlocked.value = true
    status.value = '업데이트 확인 실패 · 다시 시도해 주세요'
  } finally {
    if (!navigating && !updateBlocked.value) checking.value = false
  }
}

function retryUpdate() {
  const target = nextUpdateUrl(cleanUpdateUrl(window.location.href))
  window.location.replace(target)
}

onMounted(() => {
  refreshClock()
  clockTimer = setInterval(refreshClock, 1000)
  document.addEventListener('visibilitychange', refreshMissions)
  window.addEventListener('pageshow', refreshMissions)
  document.addEventListener('visibilitychange', refreshClock)
  void openRion()
})
onUnmounted(() => {
  clearInterval(clockTimer)
  if (missionFrame !== null) cancelAnimationFrame(missionFrame)
  document.removeEventListener('visibilitychange', refreshMissions)
  window.removeEventListener('pageshow', refreshMissions)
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
        <button v-if="updateBlocked" class="story-action update-retry" type="button" @click="retryUpdate">다시 시도</button>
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
      <div class="rion-content">
        <div v-if="activeMenu === 'current'" class="menu-layout current-layout" aria-label="현재">
          <section class="layout-region information-region content-region" aria-label="정보 전달 영역">
            <div class="story-message" aria-live="polite"><strong>리온</strong><p>{{ activeMission ? activeMission.request : '필요한 임무를 선택해 봐.' }}</p></div>
          </section>
          <section v-if="activeMission" class="layout-region content-region repeat-board" aria-label="현재 진행 영역">
            <div class="story-heading"><strong>{{ activeMission.title }}</strong><span class="story-meta">{{ activeMission.type === 'single' ? '단일' : '반복' }} · Lv{{ activeMission.level }}</span></div>
            <div class="story-block quest-line">
              <div v-for="(step, i) in activeMission.steps.slice(0, activeQuest.step + 1)" :key="i" class="quest-step">
                <strong>{{ step }}</strong>
                <span v-if="i < activeQuest.step" class="story-status">완료</span>
                <div v-else class="repeat-progress">
                  <span class="story-status">진행 중</span>
                  <progress class="mission-progress" :value="missionProgress" max="100" aria-label="업무 진행률"></progress>
                </div>
              </div>
            </div>
          </section>
          <section v-else class="layout-region choice-region content-region repeat-board" aria-label="선택 및 갈림길 영역">
            <div class="story-heading"><strong>임무 목록</strong><span class="story-meta">{{ availableMissions.length }}개</span></div>
            <div v-for="mission in availableMissions" :key="mission.id" class="story-block linked-mission repeat-card">
              <div class="story-heading"><h3>{{ mission.title }}</h3><span class="story-status">{{ mission.type === 'single' ? '단일' : '반복' }} · Lv{{ mission.level }}</span></div>
              <p>{{ mission.request }}</p>
              <button class="story-action" type="button" @click="acceptMission(mission.id)">임무 수락</button>
            </div>
            <div v-if="requests.search" class="story-block repeat-card repeat-progress">
              <span class="story-status">신규 임무 탐색 중...</span>
              <progress class="mission-progress" :value="missionSearchProgress" max="100" aria-label="신규 임무 탐색 진행률"></progress>
            </div>
            <p v-if="!availableMissions.length && !requests.search" class="story-meta">현재 수락 가능한 임무가 없습니다.</p>
            <button v-if="acceptedMissions.length" class="story-action" type="button" @click="activeMenu = 'rion'">수락한 임무 보기 · {{ acceptedMissions.length }}개</button>
          </section>
        </div>
        <div v-else-if="activeMenu === 'rion'" class="menu-layout user-rion-layout" aria-label="리온">
          <h1>리온</h1>
          <section class="layout-region information-region content-region" aria-label="유저 리온 상태"><div class="story-block"><div class="story-heading"><h3>유저 리온</h3><span class="story-meta">Lv0</span></div><p class="story-meta">연결 완료</p></div></section>
          <section class="layout-region content-region repeat-board" aria-label="수락한 임무">
            <div class="story-heading"><strong>수락한 임무</strong><span class="story-meta">{{ acceptedMissions.length }}개</span></div>
            <div v-for="quest in acceptedMissions" :key="quest.id" class="story-block linked-mission repeat-card">
              <div class="story-heading"><h3>{{ quest.mission.title }}</h3><span class="story-meta">{{ requests.active?.id === quest.id ? '진행 중' : quest.step || quest.remaining < quest.duration ? '진행 보류' : '수락 완료' }}</span></div>
              <button class="story-action" type="button" @click="startMission(quest.id)">{{ requests.active?.id === quest.id ? '현재 진행 보기' : '임무 진행' }}</button>
            </div>
            <p v-if="!acceptedMissions.length" class="story-meta">수락한 임무가 없습니다.</p>
          </section>
          <section class="layout-region content-region" aria-label="발견한 리온">
            <strong>발견한 리온</strong>
            <div v-for="name in requests.unlocks" :key="name" class="story-block">{{ name }}</div>
            <p v-if="!requests.unlocks.length" class="story-meta">추가로 발견한 리온이 없습니다.</p>
          </section>
        </div>
      </div>
      <nav class="rion-navigation" aria-label="주 메뉴">
        <button v-for="menu in menus" :key="menu.id" type="button" class="navigation-button"
          :class="{ 'is-active': activeMenu === menu.id }"
          :aria-current="activeMenu === menu.id ? 'page' : undefined"
          :disabled="menu.locked" @click="activeMenu = menu.id">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path v-if="menu.id === 'current'" d="M2 12h4l3-7 5 14 3-7h5" />
            <g v-else-if="menu.id === 'rion'">
              <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(35 12 12)" />
              <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-35 12 12)" />
              <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
            </g>
            <g v-else><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></g>
          </svg>
          <span>{{ menu.label }}</span>
        </button>
      </nav>
    </section>
  </main>
</template>
