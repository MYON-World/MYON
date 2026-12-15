<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import {
  checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts,
  cleanUpdateUrl, nextUpdateUrl, entryDecision
} from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import { GOOGLE_CLIENT_ID, GOOGLE_READ_SCOPE, loadGoogleIdentity, fetchMonthEvents, calendarMonthLabel } from './google-calendar.js'

const appOpened = ref(false)
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('업데이트 확인 중…')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))

let clockTimer

const authReady = ref(false)
const authLoading = ref(false)
const authFailed = ref(false)
const connecting = ref(false)
const connected = ref(false)
const fetchingEvents = ref(false)
const calendarStatus = ref('구글 인증 기능을 준비하는 중…')
const calendarEvents = ref([])
const displayedMonth = ref('')
let googleTokenClient = null
let googleAccessToken = ''
let isActive = true

async function prepareGoogle() {
  if (authLoading.value) return
  authLoading.value = true
  authFailed.value = false
  try {
    const oauth = await loadGoogleIdentity()
    if (!isActive) return
    googleTokenClient = oauth.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: GOOGLE_READ_SCOPE,
      callback: response => {
        if (!isActive) return
        connecting.value = false
        if (!response?.access_token || response.error) {
          calendarStatus.value = '구글 인증이 완료되지 않았어. 다시 연결해 줘.'
          return
        }
        googleAccessToken = response.access_token
        connected.value = true
        calendarEvents.value = []
        displayedMonth.value = ''
        calendarStatus.value = '구글 계정 연결 성공! 일정 불러오기를 눌러 줘.'
      },
      error_callback: error => {
        if (!isActive) return
        connecting.value = false
        calendarStatus.value = error?.type === 'popup_closed'
          ? '인증창이 닫혔어. 연결하려면 다시 눌러 줘.'
          : '인증창을 열 수 없어. 팝업 차단 설정을 확인해 줘.'
      }
    })
    authReady.value = true
    calendarStatus.value = '구글 연결을 눌러서 읽기 권한을 승인해 줘.'
  } catch {
    if (!isActive) return
    authFailed.value = true
    calendarStatus.value = '인증 기능을 불러오지 못했어. 인터넷 연결을 확인해 줘.'
  } finally {
    if (isActive) authLoading.value = false
  }
}

function connectGoogle() {
  if (!authReady.value || connecting.value || !googleTokenClient) return
  connecting.value = true
  calendarStatus.value = '구글 인증창에서 계정과 읽기 권한을 선택해 줘.'
  try {
    // Must be invoked directly from the button click to avoid popup blockers.
    googleTokenClient.requestAccessToken()
  } catch {
    connecting.value = false
    calendarStatus.value = '인증창 실행 실패. 다시 시도해 줘.'
  }
}

async function loadGoogleEvents() {
  if (!connected.value || fetchingEvents.value) return
  fetchingEvents.value = true
  calendarEvents.value = []
  const now = Date.now()
  displayedMonth.value = calendarMonthLabel(now)
  calendarStatus.value = '구글 캘린더 일정을 불러오는 중…'
  try {
    const items = await fetchMonthEvents(googleAccessToken, now)
    if (!isActive) return
    calendarEvents.value = items
    calendarStatus.value = items.length
      ? displayedMonth.value + ' 일정 ' + items.length + '건을 불러왔어.'
      : displayedMonth.value + '에는 캘린더 일정이 없어.'
  } catch (error) {
    if (!isActive) return
    if (error?.status === 401) {
      googleAccessToken = ''
      connected.value = false
      calendarStatus.value = '인증이 만료됐어. 구글 연결 버튼을 다시 눌러 줘.'
    } else if (error?.status === 403) {
      calendarStatus.value = '접근이 거부됐어. 구글 다시 연결로 캘린더 목록 및 일정 읽기 권한을 승인해 줘. (403)'
    } else {
      calendarStatus.value = '일정을 불러오지 못했어. 네트워크나 API 설정을 확인해 줘.'
    }
  } finally {
    if (isActive) fetchingEvents.value = false
  }
}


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
  void prepareGoogle()
})

onUnmounted(() => {
  isActive = false
  googleAccessToken = ''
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
        <div class="calendar-test" aria-label="구글 캘린더 연동 테스트">
          <h2>구글 캘린더 연결 테스트</h2>
          <p class="calendar-test-note">읽을 수 있는 모든 구글 캘린더의 이번 달 일정을 확인해. 일정은 저장하거나 변경하지 않아.</p>
          <div class="calendar-test-actions">
            <button type="button" class="story-action" :disabled="!authReady || connecting || fetchingEvents" @click="connectGoogle">{{ connecting ? '연결 중…' : connected ? '구글 다시 연결' : '구글 연결' }}</button>
            <button type="button" class="story-action" :disabled="!connected || fetchingEvents || connecting" @click="loadGoogleEvents">{{ fetchingEvents ? '불러오는 중…' : '일정 불러오기' }}</button>
          </div>
          <p class="calendar-test-status" role="status" aria-live="polite">{{ calendarStatus }}</p>
          <button v-if="authFailed" type="button" class="story-action calendar-retry" @click="prepareGoogle">인증 준비 재시도</button>
          <ul v-if="calendarEvents.length" class="calendar-test-list" :aria-label="displayedMonth + ' 일정'">
            <li v-for="event in calendarEvents" :key="JSON.stringify([event.calendarId, event.id])">
              <strong>{{ event.title }}</strong>
              <time>{{ event.startLabel }} · {{ event.calendarName }}</time>
            </li>
          </ul>
        </div>
      </section>
    </section>
  </main>
</template>
