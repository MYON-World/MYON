<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import {
  checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts,
  cleanUpdateUrl, nextUpdateUrl, entryDecision
} from './entry-check.js'
import RionSymbol from './components/RionSymbol.vue'
import ScheduleBoard from './components/ScheduleBoard.vue'

const appOpened = ref(false)
const page = ref('home')
const user = ref(null)
const authReady = ref(false)
const authError = ref('')
const googleButton = ref(null)
const API = 'https://myon-api.evepoi.workers.dev'
const CLIENT = '180344237319-187jaj1muse3u94u1soqjhljb1pcihaf.apps.googleusercontent.com'
let token = ''
try { token = sessionStorage.getItem('myon-session') || '' } catch {}
async function api(path, options = {}) {
  const response = await fetch(API + path, {...options, headers: {...options.headers, ...(token ? {Authorization: 'Bearer '+token} : {})}})
  if (!response.ok) throw Object.assign(new Error('인증 요청 실패'), {status: response.status})
  return response.json()
}
async function googleLogin(result) {
  authError.value = ''
  try {
    const data = await api('/api/auth/google', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({credential:result.credential})})
    token = data.token
    try { sessionStorage.setItem('myon-session',token) } catch {}
    user.value = data.user
  } catch { authError.value = '로그인에 실패했습니다. 다시 시도해 주세요.' }
}
async function initAuth() {
  if(token) {
    try { user.value = (await api('/api/auth/me')).user }
    catch(e) { if(e.status===401){token='';try{sessionStorage.removeItem('myon-session')}catch{}}else authError.value='서버 연결을 확인해 주세요.' }
  }
  authReady.value = true
}
function mountGoogle() {
  if(!googleButton.value || user.value) return
  const render = () => {
    if(!googleButton.value || !window.google?.accounts?.id) return
    window.google.accounts.id.initialize({client_id:CLIENT,callback:googleLogin})
    googleButton.value.replaceChildren()
    window.google.accounts.id.renderButton(googleButton.value,{theme:'filled_black',size:'large',text:'signin_with',shape:'rectangular',logo_alignment:'center',width:Math.min(302,Math.floor(googleButton.value.clientWidth || 260)),locale:'ko'})
  }
  if(window.google?.accounts?.id) {render();return}
  let script=document.getElementById('myon-google-gis')
  if(!script){script=document.createElement('script');script.id='myon-google-gis';script.src='https://accounts.google.com/gsi/client';script.async=true;document.head.append(script)}
  script.addEventListener('load',render,{once:true})
  script.addEventListener('error',()=>{authError.value='Google 로그인 로딩 실패. 새로고침해 주세요.'},{once:true})
}
async function logout() {
  try { await api('/api/auth/logout',{method:'POST'}) } catch {authError.value='로그아웃 실패. 다시 시도해 주세요.';return}
  token='';try{sessionStorage.removeItem('myon-session')}catch{}
  user.value=null;page.value='home';window.google?.accounts?.id?.disableAutoSelect()
}
watch(googleButton, mountGoogle, {flush:'post'})
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('업데이트 확인 중…')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))

let clockTimer
let revisionTimer
let revisionChecking = false
let revisionReloading = false
const liveUpdating = ref(false)

async function checkLiveRevision() {
  if (!appOpened.value || !authReady.value || revisionChecking || revisionReloading || document.hidden) return
  revisionChecking = true
  try {
    const version = await checkRevision({fetcher: fetch, url: revisionRequestUrl(new URL(import.meta.env.BASE_URL + 'revision.txt', document.baseURI)), revision: import.meta.env.VITE_BUILD_REVISION})
    if (version !== 'update' || document.hidden) return
    const target = nextUpdateUrl(window.location.href)
    if (!target) return
    revisionReloading = true
    liveUpdating.value = true
    await new Promise(resolve => setTimeout(resolve, 800))
    window.location.replace(target)
  } finally { revisionChecking = false }
}
function onVisible() {
  refreshClock()
  if (!document.hidden) void checkLiveRevision()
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
    await initAuth()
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
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('focus', checkLiveRevision)
  revisionTimer = setInterval(checkLiveRevision, 30000)
  void openRion()
})

onUnmounted(() => {
  clearInterval(clockTimer)
  document.removeEventListener('visibilitychange', onVisible)
  window.removeEventListener('focus', checkLiveRevision)
  clearInterval(revisionTimer)
})
</script>

<template>
  <main class="entry-screen">
    <Transition name="revision-notice"><div v-if="liveUpdating" class="myon-revision-notice" role="status">새 버전 적용 중…</div></Transition>
    <section v-if="!appOpened" class="rion-check" aria-label="리온 연결 확인">
      <div class="rion-check-content">
        <RionSymbol />
        <p role="status" aria-live="polite">{{ status }}</p>
        <button v-if="updateBlocked" class="story-action update-retry" type="button" @click="retryUpdate">다시 시도</button>
      </div>
    </section>
    <template v-else>
    <section v-if="!authReady || !user" class="rion-screen myon-login-screen" aria-label="마이온 로그인">
      <section class="rion-content myon-login">
        <div class="myon-login-inner">
          <div class="myon-login-symbol"><RionSymbol /></div>
          <h1>MYON</h1>
          <div class="myon-login-action">
            <p v-if="!authReady" role="status">로그인 확인 중…</p>
            <div v-else ref="googleButton" class="myon-google-button"></div>
          </div>
          <p v-if="authError" class="myon-login-error" role="alert">{{ authError }}</p>
        </div>
      </section>
    </section>
    <section v-else-if="page === 'home'" class="rion-screen" aria-label="마이온 시작 페이지">
      <header class="rion-header">
        <div class="rion-header-brand"><RionSymbol /><span>MYON</span></div>
        <button class="myon-back" type="button" @click="logout">로그아웃</button>
      </header>
      <section class="rion-content myon-home">
        <p v-if="authError" role="alert">{{ authError }}</p>
        <button class="myon-menu-button" type="button" @click="page = 'schedule'">일정관리 <span aria-hidden="true">›</span></button>
      </section>
    </section>
    <section v-else class="rion-screen" aria-label="일정관리">
      <header class="rion-header">
        <div class="rion-header-brand"><button class="myon-back" type="button" aria-label="시작 페이지로 돌아가기" @click="page = 'home'">←</button><RionSymbol /><span>일정관리</span></div>
        <time class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="한국 표준시">
          <span class="standard-clock-time">{{ clockLabel.time }}</span>
          <span class="standard-clock-date">{{ clockLabel.date }}</span>
        </time>
      </header>
      <section class="rion-content" aria-label="콘텐츠 영역">
        <ScheduleBoard :now-ms="clock.nowMs" />
      </section>
    </section>
    </template>
  </main>
</template>


<style scoped>
.myon-home { display: flex; flex-direction: column; gap: 12px; padding: 16px; }
.myon-menu-button { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 16px; border: 1px solid currentColor; border-radius: 10px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.myon-back { background: transparent; border: 0; color: inherit; font: inherit; padding: 8px; cursor: pointer; }
.myon-login-screen { grid-template-rows: minmax(0, 1fr); }
.myon-login { display: grid; place-items: center; padding: 32px 24px; background: radial-gradient(ellipse at 50% 40%, #1b3440 0%, #111e2b 58%); }
.myon-login-inner { display: flex; flex-direction: column; align-items: center; width: min(100%, 320px); text-align: center; }
.myon-login-symbol { width: 76px; height: 76px; display: grid; place-items: center; }
.myon-login-symbol :deep(.rion-symbol) { width: 100%; height: 100%; }
.myon-login-inner h1 { margin: 16px 0 36px; font-size: 30px; font-weight: 650; letter-spacing: .18em; line-height: 1.2; }
.myon-login-action { width: 100%; min-height: 58px; padding: 8px; border: 1px solid #83d9d044; border-radius: 14px; background: #090e1840; display: grid; place-items: center; }
.myon-google-button { width: 100%; display: flex; justify-content: center; }
.myon-login-error { margin: 16px 0 0; font-size: 13px; line-height: 1.5; }
.myon-revision-notice { position: fixed; z-index: 9999; top: 12px; left: 50%; transform: translateX(-50%); padding: 9px 18px; border-radius: 999px; background: #24272c; color: #fff; font-size: 13px; box-shadow: 0 3px 12px #0002; white-space: nowrap; }
.revision-notice-enter-active, .revision-notice-leave-active { transition: opacity .2s ease; }
.revision-notice-enter-from, .revision-notice-leave-to { opacity: 0; }
</style>
