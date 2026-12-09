<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import { checkRevision, runEntryChecks } from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import { isMobileDevice, enterMobileFullscreen } from './fullscreen.js'

const appOpened = ref(false)
const checking = ref(false)
const status = ref('')
const menus = [
  { id: 'current', label: '현재' },
  { id: 'rion', label: '리온' },
  { id: 'wiki', label: '위키' },
]
const activeMenu = ref('current')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
let clockTimer
function refreshClock() { clock.value = sampleClock(clock.value) }

async function openRion(requestFullscreen = false) {
  if (checking.value || appOpened.value) return
  checking.value = true
  if (requestFullscreen) void enterMobileFullscreen(document, isMobileDevice(navigator))
  try {
    await runEntryChecks({
      revisionCheck: () => checkRevision({ fetcher: fetch, url: new URL(`${import.meta.env.BASE_URL}revision.txt`, document.baseURI), revision: import.meta.env.VITE_BUILD_REVISION }),
      onStep: message => { status.value = message }
    })
    appOpened.value = true
  } finally { checking.value = false }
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
          <section class="layout-region information-region" aria-label="정보 전달 영역"><h2>정보 전달 영역</h2></section>
          <section class="layout-region primary-region" aria-label="현재 진행 영역"><h2>현재 진행 영역</h2></section>
          <section class="layout-region choice-region" aria-label="선택 및 갈림길 영역"><h2>선택 및 갈림길 영역</h2></section>
        </div>
        <div v-else-if="activeMenu === 'rion'" class="menu-layout user-rion-layout" aria-label="리온">
          <h1>리온</h1>
          <section class="layout-region information-region" aria-label="유저 리온 상태"><h2>유저 리온 상태</h2></section>
          <section class="layout-region primary-region" aria-label="보유 리온 및 단계별 상태"><h2>보유 리온 및 단계별 상태</h2></section>
          <section class="layout-region detail-region" aria-label="상세 정보 및 위키 연결"><h2>상세 정보 · 위키 연결</h2></section>
        </div>
        <div v-else class="menu-layout wiki-layout" aria-label="위키">
          <h1>마이온 위키</h1>
          <section class="layout-region search-region" aria-label="검색 영역"><h2>검색 영역</h2></section>
          <section class="layout-region category-region" aria-label="분류 및 탐색 영역"><h2>분류 및 탐색 영역</h2></section>
          <section class="layout-region primary-region" aria-label="정보 열람 영역"><h2>정보 열람 영역</h2></section>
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
