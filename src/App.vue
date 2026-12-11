<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts, cleanUpdateUrl, nextUpdateUrl, entryDecision } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import openingText from '../story/0.md?raw'
import { createTransportMission, acceptTransportMission, moveTransport, refreshTransportMission, remainingMissionSeconds, readOpening } from './transport-mission.js'
import TransportMission from './components/TransportMission.vue'
import { isMobileDevice, enterMobileFullscreen } from './fullscreen.js'

const appOpened = ref(false)
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('')
const menus = [
  { id: 'world', label: '월드' },
  { id: 'missions', label: '임무' },
  { id: 'rion', label: '리온' },
]
const activeMenu = ref('world')
const opening = readOpening(openingText)
const mission = ref(createTransportMission())
const rionAvailable = computed(() => mission.value.kind === 'repeat' || mission.value.phase === 'accepted')
function acceptMission() {
  if (!appOpened.value) return
  mission.value = acceptTransportMission(mission.value)
}
function move() {
  if (!appOpened.value) return
  const now = Date.now()
  const next = moveTransport(mission.value, now)
  if (next === mission.value) return
  mission.value = next
  refreshClock()
  clearTimeout(missionTimer)
  missionTimer = setTimeout(refreshClock, Math.max(0, next.nextAt - Date.now()))
}
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
let clockTimer
let missionTimer
const remainingSeconds = computed(() => remainingMissionSeconds(mission.value, clock.value.nowMs))
function refreshClock() {
  clock.value = sampleClock(clock.value)
  mission.value = refreshTransportMission(mission.value, clock.value.nowMs)
}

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
    if (version === 'world' && updateAttempts(href) > 0) {
      try { window.history.replaceState(window.history.state, '', cleanUpdateUrl(href)) } catch { /* URL cleanup is optional */ }
    }
    // The new opening runs in session memory only; legacy saves are not loaded.
    appOpened.value = true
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
  document.addEventListener('visibilitychange', refreshClock)
  void openRion()
})
onUnmounted(() => {
  clearInterval(clockTimer)
  clearTimeout(missionTimer)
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
        <div v-if="activeMenu === 'world' || activeMenu === 'missions'" class="menu-layout current-layout" :aria-label="activeMenu === 'world' ? '월드' : '임무'">
          <section v-if="activeMenu === 'world' && mission.kind === 'check'" class="layout-region content-region information-region" aria-label="첫 이야기">
            <div class="story-block"><p>{{ opening.narration }}</p></div>
            <div class="story-message"><strong>{{ opening.speaker }}</strong><p>{{ opening.dialogue }}</p></div>
          </section>
          <TransportMission :mission="mission" :remaining-seconds="remainingSeconds" @accept="acceptMission" @move="move" />
        </div>
        <div v-else-if="activeMenu === 'rion'" class="menu-layout user-rion-layout" aria-label="리온">
          <section v-if="rionAvailable" class="layout-region content-region">
            <div class="story-heading"><strong>교통리온</strong><span class="story-meta">Lv.0</span></div>
          </section>
        </div>
      </div>
      <nav class="rion-navigation" aria-label="주 메뉴">
        <button v-for="menu in menus" :key="menu.id" type="button" class="navigation-button"
          :class="{ 'is-active': activeMenu === menu.id }"
          :aria-current="activeMenu === menu.id ? 'page' : undefined"
          :disabled="menu.id === 'rion' && !rionAvailable" @click="activeMenu = menu.id">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <g v-if="menu.id === 'world'"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20M4.5 6.5h15M4.5 17.5h15"/></g>
            <g v-else-if="menu.id === 'rion'">
              <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(35 12 12)" />
              <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-35 12 12)" />
              <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
            </g>
            <g v-else><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></g>
          </svg>
          <span>{{ menu.label }}</span>
        </button>
      </nav>
    </section>
  </main>
</template>
