<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts, cleanUpdateUrl, nextUpdateUrl, entryDecision } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import { TRIP_MS, createTaxi, settleTaxi, startTaxi, stopTaxi, taxiDisplay, formatDuration } from './taxi.js'
import { isMobileDevice, enterMobileFullscreen } from './fullscreen.js'

const appOpened = ref(false)
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('')
const menus = [
  { id: 'drive', label: '운행' },
  { id: 'record', label: '현황' },
  { id: 'rion', label: '리온' },
]
const activeMenu = ref('drive')
const entered = ref(false)
const taxi = ref(createTaxi())
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
const display = computed(() => taxiDisplay(taxi.value, clock.value.nowMs))
const fmt = n => n.toLocaleString('ko-KR')
let clockTimer
function refreshClock() {
  clock.value = sampleClock(clock.value)
  taxi.value = settleTaxi(taxi.value, clock.value.nowMs)
}
function enterTaxi() {
  if (!appOpened.value || entered.value) return
  entered.value = true
}
function toggleTaxi() {
  if (!appOpened.value || !entered.value) return
  const now = Date.now()
  taxi.value = taxi.value.running ? stopTaxi(taxi.value, now) : startTaxi(taxi.value, now)
  refreshClock()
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
    // Taxi progress is session-only; existing saves are not loaded.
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
        <div v-if="!entered" class="menu-layout current-layout">
          <p class="story-meta">플레이 선택</p>
          <section class="layout-region content-region">
            <span>운송 / 교통</span>
            <h1 class="taxi-title">택시</h1>
            <button class="story-action" type="button" @click="enterTaxi">시작</button>
          </section>
        </div>
        <div v-else-if="activeMenu === 'drive'" class="menu-layout current-layout" aria-label="운행">
          <div class="story-heading"><strong>개인택시</strong><span class="taxi-accent">{{ taxi.running ? '영업 중' : '영업 종료' }}</span></div>
          <section class="layout-region content-region">
            <div class="story-heading"><span class="story-meta">운행 차량</span><strong>1대</strong></div>
            <div class="story-heading"><span class="story-meta">운전자</span><strong>유저</strong></div>
            <div class="story-meta">영업 수입</div>
            <strong class="taxi-number">{{ fmt(taxi.revenue) }} M</strong>
            <span class="story-meta">{{ taxi.running ? '승객 운송 중 · ' + display.seconds + '초' : '운행 대기' }}</span>
            <progress class="taxi-progress" :max="TRIP_MS" :value="display.progress" aria-label="승객 운송 진행률"></progress>
          </section>
          <button class="story-action" type="button" @click="toggleTaxi">{{ taxi.running ? '영업 종료' : '영업 시작' }}</button>
        </div>
        <div v-else-if="activeMenu === 'record'" class="menu-layout current-layout" aria-label="현황">
          <section class="layout-region content-region">
            <strong>운행 현황</strong>
            <div class="story-heading"><span class="story-meta">운송 완료</span><strong>{{ fmt(taxi.trips) }}건</strong></div>
            <div class="story-heading"><span class="story-meta">누적 운행 시간</span><strong>{{ formatDuration(display.elapsed) }}</strong></div>
            <div class="story-heading"><span class="story-meta">누적 운임 수입</span><strong>{{ fmt(taxi.revenue) }} M</strong></div>
          </section>
        </div>
        <div v-else-if="activeMenu === 'rion'" class="menu-layout current-layout" aria-label="리온">
          <section class="layout-region content-region">
            <div class="story-heading"><strong>교통리온</strong><span class="taxi-accent">Lv.0</span></div>
            <span class="story-meta">택시 · 개인 운행</span>
          </section>
        </div>
      </div>
      <nav v-if="entered" class="rion-navigation" aria-label="주 메뉴">
        <button v-for="menu in menus" :key="menu.id" type="button" class="navigation-button"
          :class="{ 'is-active': activeMenu === menu.id }"
          :aria-current="activeMenu === menu.id ? 'page' : undefined"
          @click="activeMenu = menu.id">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <g v-if="menu.id === 'drive'"><path d="m5 9 2-5h10l2 5M4 9h16a2 2 0 0 1 2 2v6H2v-6a2 2 0 0 1 2-2ZM5 17v3M19 17v3M5 13h2M17 13h2"/></g>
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
