<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts, cleanUpdateUrl, nextUpdateUrl, entryDecision } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import { repeatMissions, initialRequests, acceptRequest, advanceRequests, requestProgress, searchProgress, missionWiki } from './repeat-missions.js'
import { isMobileDevice, enterMobileFullscreen } from './fullscreen.js'
import { loadMissionState, saveMissionState } from './mission-save.js'

const appOpened = ref(false)
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('')
const menus = [
  { id: 'current', label: '현재' },
  { id: 'rion', label: '리온' },
  { id: 'wiki', label: '위키' },
]
const activeMenu = ref('current')
const requests = ref({ available: [], active: null, search: null })
const availableMissions = computed(() => requests.value.available.map(id => repeatMissions.find(m => m.id === id)).filter(Boolean))
const activeMission = computed(() => repeatMissions.find(m => m.id === requests.value.active?.id))
const missionNow = ref(Date.now())
const missionProgress = computed(() => requestProgress(requests.value, missionNow.value))
const missionSearchProgress = computed(() => searchProgress(requests.value, missionNow.value))
let missionFrame = null
function setMissionState(next) {
  if (next === requests.value) return
  requests.value = next
  saveMissionState(next)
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
  setMissionState(advanceRequests(requests.value, missionNow.value))
  scheduleMissionFrame()
}
function acceptMission(id) {
  if (!appOpened.value) return
  refreshMissions()
  setMissionState(acceptRequest(requests.value, id, missionNow.value))
  scheduleMissionFrame()
}
const wikiQuery = ref('')
const wikiCategory = ref('전체')
const wikiSelected = ref('')
const unlockedWiki = computed(() => missionWiki)
const wikiCategories = computed(() => ['전체', ...new Set(unlockedWiki.value.map(entry => entry.category))])
const visibleWiki = computed(() => unlockedWiki.value.filter(entry =>
  (wikiCategory.value === '전체' || entry.category === wikiCategory.value) &&
  (entry.title + ' ' + entry.text).toLowerCase().includes(wikiQuery.value.trim().toLowerCase())
))
const selectedWiki = computed(() => visibleWiki.value.find(entry => entry.id === wikiSelected.value))
function chooseWikiCategory(category) { wikiCategory.value = category; wikiSelected.value = '' }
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
    setMissionState(advanceRequests(loadMissionState() ?? initialRequests(), missionNow.value))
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
            <div class="story-message" aria-live="polite"><strong>리온</strong><p>{{ activeMission ? activeMission.request : '필요한 업무를 선택해 봐.' }}</p></div>
          </section>
          <section class="layout-region choice-region content-region repeat-board" aria-label="선택 및 갈림길 영역">
            <div class="story-heading"><strong>반복 업무</strong><span class="story-meta">{{ availableMissions.length }}개</span></div>
            <div v-for="mission in availableMissions" :key="mission.id" class="story-block linked-mission repeat-card">
              <div class="story-heading"><h3>{{ mission.title }}</h3><span class="story-status">Lv{{ mission.level }}</span></div>
              <p>{{ mission.request }}</p>
              <div v-if="requests.active?.id === mission.id" class="repeat-progress">
                <span class="story-status">진행 중</span>
                <progress class="mission-progress" :value="missionProgress" max="100" aria-label="업무 진행률"></progress>
              </div>
              <button v-else class="story-action" type="button" :disabled="requests.active !== null" @click="acceptMission(mission.id)">업무 수락</button>
            </div>
            <div v-if="requests.search" class="story-block repeat-card repeat-progress">
              <span class="story-status">신규 임무 탐색 중...</span>
              <progress class="mission-progress" :value="missionSearchProgress" max="100" aria-label="신규 임무 탐색 진행률"></progress>
            </div>
          </section>
        </div>
        <div v-else-if="activeMenu === 'rion'" class="menu-layout user-rion-layout" aria-label="리온">
          <h1>리온</h1>
          <section class="layout-region information-region content-region" aria-label="유저 리온 상태"><div class="story-block"><h3>유저 리온</h3><p class="story-meta">연결 완료</p></div></section>
          
          
        </div>
        <div v-else class="menu-layout wiki-layout" aria-label="위키">
          <h1>마이온 위키</h1>
          <section class="layout-region search-region content-region" aria-label="검색 영역">
            <input v-model="wikiQuery" type="search" class="wiki-search" placeholder="정보 검색" aria-label="위키 정보 검색" />
          </section>
          <section class="layout-region category-region content-region" aria-label="분류 및 탐색 영역">
            
            <div class="wiki-categories"><button v-for="category in wikiCategories" :key="category" type="button" class="wiki-category" :class="{ 'is-selected': wikiCategory === category }" :aria-pressed="wikiCategory === category" @click="chooseWikiCategory(category)">{{ category }}</button></div>
          </section>
          <section class="layout-region primary-region content-region" aria-label="정보 열람 영역">
            
            <div class="wiki-list">
              <template v-for="entry in visibleWiki" :key="entry.id">
                <button type="button" class="wiki-entry" :aria-expanded="selectedWiki?.id === entry.id" @click="wikiSelected = wikiSelected === entry.id ? '' : entry.id">
                  <span>{{ entry.title }}</span><small>{{ entry.category }}</small>
                </button>
                <article v-if="selectedWiki?.id === entry.id" class="story-block"><h3>{{ entry.title }}</h3><p>{{ entry.text }}</p></article>
              </template>
              <p v-if="!visibleWiki.length" class="story-meta">검색 결과가 없습니다.</p>
            </div>
          </section>
        </div>
      </div>
      <nav class="rion-navigation" aria-label="주 메뉴">
        <button v-for="menu in menus" :key="menu.id" type="button" class="navigation-button"
          :class="{ 'is-active': activeMenu === menu.id }"
          :aria-current="activeMenu === menu.id ? 'page' : undefined"
          @click="activeMenu = menu.id">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path v-if="menu.id === 'current'" d="M2 12h4l3-7 5 14 3-7h5" />
            <g v-else-if="menu.id === 'rion'">
              <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(35 12 12)" />
              <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-35 12 12)" />
              <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
            </g>
            <g v-else><path d="M12 6c-3-3-6-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2Z" /><path d="M12 6v15" /></g>
          </svg>
          <span>{{ menu.label }}</span>
        </button>
      </nav>
    </section>
  </main>
</template>
