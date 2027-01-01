<script setup>
import {gameDeviceId} from './game-device.js'
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import {deviceGameApi} from './game-storage.js'
import {DEVICE_ACCOUNT} from './device-game-engine.js'
import {
  checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts,
  cleanUpdateUrl, nextUpdateUrl, entryDecision
} from './entry-check.js'
import { applyLiveUpdate } from './live-update.js'
import RionSymbol from './components/RionSymbol.vue'
import ScheduleBoard from './components/ScheduleBoard.vue'
import BasicGame from './components/BasicGame.vue'
const RailTest=defineAsyncComponent(()=>import('./components/RailTest.vue'))
import { developmentRoadmap } from './development-roadmap.js'

const props=defineProps({staged:Boolean,initialPage:String,initialGameView:Object})
const basicGameView=ref(null)
const appOpened = ref(false)
let resumePage = 'home'
try { resumePage = sessionStorage.getItem('myon-update-page') || sessionStorage.getItem('myon-active-page') || 'home' } catch {}
if (resumePage === 'test-game') resumePage = 'roadmap'
if (!['home','schedule','game','roadmap','rail-test'].includes(resumePage)) resumePage='home'
const page = ref(props.initialPage||resumePage)
watch(page, value => { try { sessionStorage.setItem('myon-active-page', value) } catch {} }, {flush:'sync'})
// No account or backend dependency: the game runs on this browser.
const authReady=ref(true),loginBusy=ref(false)
const noAccountAction=()=>{}
const checking = ref(false)
const updateBlocked = ref(false)
const status = ref('업데이트 확인 중…')
const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))
function readMovementTime(){return Date.now()}
const clockSource=ref('기기 표준시간')
const serverClockReady=ref(true)
let clockTimer
let revisionTimer
let revisionChecking = false
let revisionReloading = false
const liveUpdating = ref(false)

async function checkLiveRevision() {
  if (!appOpened.value || !authReady.value || loginBusy.value || revisionChecking || revisionReloading || document.hidden) return
  revisionChecking = true
  try {
    const version = await checkRevision({fetcher: fetch, url: revisionRequestUrl(new URL(import.meta.env.BASE_URL + 'revision.txt', document.baseURI)), revision: import.meta.env.VITE_BUILD_REVISION})
    if (version !== 'update' || document.hidden) return
    // Do not interrupt existing personal schedule edits. Apply when leaving that page.
    if (page.value==='schedule'||page.value==='rail-test') return
    revisionReloading = true
    try { sessionStorage.setItem('myon-update-page', page.value) } catch {}
    liveUpdating.value = true
    const applied=await applyLiveUpdate({baseUrl:new URL(import.meta.env.BASE_URL,document.baseURI),revision:import.meta.env.VITE_BUILD_REVISION,getPage:()=>page.value,getGameView:()=>basicGameView.value?.captureGameView?.()})
    if(!applied){revisionReloading=false;liveUpdating.value=false;try{sessionStorage.removeItem('myon-update-page')}catch{}}
  } finally { revisionChecking = false }
}
function onVisible() {
  refreshClock()
  if (!document.hidden) void checkLiveRevision()
}

function refreshClock(){clock.value=sampleClock(clock.value,Date.now())}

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
        liveUpdating.value = true
        await new Promise(resolve => setTimeout(resolve, 800))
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
    try { sessionStorage.removeItem('myon-update-page') } catch {}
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
  if(props.staged){appOpened.value=true;try{sessionStorage.removeItem('myon-update-page')}catch{}}
  else void openRion()
})

onUnmounted(() => {
  clearInterval(clockTimer)
  document.removeEventListener('visibilitychange', onVisible)
  window.removeEventListener('focus', checkLiveRevision)
  clearInterval(revisionTimer)
})
</script>

<template>
  <main class="entry-screen" :data-myon-ready="String(appOpened&&authReady&&(page!=='game'||serverClockReady))" data-myon-signed-in="false">
    <section v-if="page === 'home'" class="rion-screen myon-home-screen" aria-label="마이온 시작 페이지">
      <header class="rion-header">
        <div class="rion-header-brand"><RionSymbol /><span>MYON</span></div>
        <time v-if="serverClockReady" class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="기기 표준시간" :title="clockSource">
          <span class="standard-clock-time">{{ clockLabel.time }}</span>
          <span class="standard-clock-date">{{ clockLabel.date }}</span>
        </time>
        <div v-else class="standard-clock" role="status" aria-label="기기 표준시간 확인 중">
          <span class="standard-clock-time">--:--</span>
          <span class="standard-clock-date">{{ clockSource === '기기 시간 확인 중' ? '시간 확인 중' : '시간 확인 실패' }}</span>
        </div>
      </header>
      <section class="rion-content myon-home">
        <div class="myon-launch"><div class="myon-launch-brand"><RionSymbol /><span v-if="liveUpdating || !appOpened" class="myon-launch-update" role="status">{{ updateBlocked ? status : liveUpdating || checking ? '새 버전 적용 중…' : status }}</span></div>
        <button v-if="updateBlocked" class="myon-back" type="button" @click="retryUpdate">다시 시도</button>
        <aside class="myon-reset-notice" role="status"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3 2.5 20h19L12 3Z" stroke-linejoin="round"/><path d="M12 9v5m0 3v.1" stroke-linecap="round"/></svg><div><strong>동기화 기능 제거</strong><small>마이온 게임 전반 재설정 중 · 기존 게임 기록은 자동 이전되지 않습니다.</small></div></aside>
        <button class="myon-menu-button" type="button" :disabled="!appOpened || liveUpdating" @click="page = 'schedule'"><span class="myon-service-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h3"/></svg></span><span class="myon-service-copy"><strong>개인 일정 관리</strong><small>이 기기에 일정 저장</small></span><span aria-hidden="true">›</span></button>
        <button class="myon-menu-button" type="button" :disabled="!appOpened || liveUpdating" @click="page = 'game'"><span class="myon-service-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 7h10c3 0 4 3 5 8s-2 6-5 3l-2-2H9l-2 2c-3 3-6 2-5-3s2-8 5-8Z"/><path d="M7 10v5m-2.5-2.5h5m6.5-1h2m0 3h2"/></svg></span><span class="myon-service-copy"><strong>게임 시작</strong><small>이 기기에서 플레이</small></span><span aria-hidden="true">›</span></button>
        <button class="myon-menu-button myon-test-button" type="button" :disabled="!appOpened || liveUpdating" @click="page = 'rail-test'"><span class="myon-service-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M8 18l-3 3m11-3 3 3M9 15h.01M15 15h.01"/></svg></span><span class="myon-service-copy"><strong>철도 테스트</strong><small>DTS 열차 그래픽 · 편성 및 주행</small></span><span aria-hidden="true">›</span></button>
        <button class="myon-menu-button myon-test-button" type="button" :disabled="!appOpened || liveUpdating" @click="page = 'roadmap'"><span class="myon-service-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 3h6M10 3v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8"/></svg></span><span class="myon-service-copy"><strong>개발 로드맵</strong><small>개발 현황 및 예정 기능</small></span><span aria-hidden="true">›</span></button>
        </div>
      </section>
    </section>
    <section v-else-if="page === 'rail-test'" class="rion-screen rail-test-screen" aria-label="철도 테스트">
      <header class="rion-header myon-clock-header"><div class="rion-header-brand"><button class="myon-back" type="button" aria-label="뒤로 가기" @click="page = 'home'">←</button><RionSymbol /><span>MYON · 철도 테스트</span></div>
        <time v-if="serverClockReady" class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="기기 표준시간" :title="clockSource"><span class="standard-clock-time">{{clockLabel.time}}</span><span class="standard-clock-date">{{clockLabel.date}}</span></time>
      </header>
      <section class="rion-content rail-test-content"><RailTest /></section>
    </section>
    <section v-else-if="page === 'roadmap'" class="rion-screen" aria-label="개발 로드맵">
      <header class="rion-header myon-clock-header"><div class="rion-header-brand"><button class="myon-back" type="button" aria-label="뒤로 가기" @click="page = 'home'">←</button><RionSymbol /><span>MYON · 개발 로드맵</span></div>
        <time v-if="serverClockReady" class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="기기 표준시간" :title="clockSource">
          <span class="standard-clock-time">{{ clockLabel.time }}</span>
          <span class="standard-clock-date">{{ clockLabel.date }}</span>
        </time>
        <div v-else class="standard-clock" role="status" aria-label="기기 표준시간 확인 중">
          <span class="standard-clock-time">--:--</span>
          <span class="standard-clock-date">{{ clockSource === '기기 시간 확인 중' ? '시간 확인 중' : '시간 확인 실패' }}</span>
        </div>
        <Transition name="revision-notice"><div v-if="liveUpdating || !appOpened" class="myon-revision-notice" role="status">새 버전 적용 중…</div></Transition></header>
      <section class="rion-content test-character-screen">
        <div class="test-character-form">
          <section class="test-roadmap" aria-labelledby="test-roadmap-title">
            <h2 id="test-roadmap-title">개발 로드맵</h2>
            <ol>
              <li v-for="item in developmentRoadmap" :key="item.id">
                <div class="test-roadmap-row"><strong>{{ item.title }}</strong><span :class="{'test-roadmap-current': item.status !== '개발 예정'}">{{ item.status }}</span></div>
                <small>{{ item.detail }}</small>
              </li>
            </ol>
          </section>
        </div>
      </section>
    </section>
    <section v-else-if="page === 'game'" class="rion-screen myon-game-screen" aria-label="게임">
      <header class="rion-header myon-clock-header"><div class="rion-header-brand"><button class="myon-back" type="button" @click="page = 'home'">←</button><RionSymbol /><span>MYON</span></div>
        <time v-if="serverClockReady" class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="기기 표준시간" :title="clockSource">
          <span class="standard-clock-time">{{ clockLabel.time }}</span>
          <span class="standard-clock-date">{{ clockLabel.date }}</span>
        </time>
        <div v-else class="standard-clock" role="status" aria-label="기기 표준시간 확인 중">
          <span class="standard-clock-time">--:--</span>
          <span class="standard-clock-date">{{ clockSource === '기기 시간 확인 중' ? '시간 확인 중' : '시간 확인 실패' }}</span>
        </div>
        <Transition name="revision-notice"><div v-if="liveUpdating || !appOpened" class="myon-revision-notice" role="status">새 버전 적용 중…</div></Transition></header>
      <section class="rion-content" aria-label="게임 콘텐츠"><BasicGame v-if="authReady" :now-ms="clock.nowMs" :clock-ready="serverClockReady" :api="deviceGameApi" ref="basicGameView" :initial-view="props.initialGameView" :staged="props.staged" :read-movement-time="readMovementTime" :account="DEVICE_ACCOUNT" :login="noAccountAction" :logout="noAccountAction" />
      </section>
    </section>
    <section v-else-if="page === 'schedule'" class="rion-screen" aria-label="MYON">
      <header class="rion-header">
        <div class="rion-header-brand"><button class="myon-back" type="button" aria-label="시작 페이지로 돌아가기" @click="page = 'home'">←</button><RionSymbol /><span>MYON</span></div>
        <time class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="한국 표준시" :title="clockSource">
          <span class="standard-clock-time">{{ clockLabel.time }}</span>
          <span class="standard-clock-date">{{ clockLabel.date }}</span>
        </time>
      <Transition name="revision-notice"><div v-if="liveUpdating || !appOpened" class="myon-revision-notice" role="status">새 버전 적용 중…</div></Transition></header>
      <section class="rion-content" aria-label="콘텐츠 영역">
        <ScheduleBoard :now-ms="clock.nowMs" />
      </section>
    </section>
  </main>
</template>


<style scoped>
.rail-test-content { overflow:auto; scrollbar-width:none; background:#111e2b; }
.rail-test-content::-webkit-scrollbar { display:none; }
.game-auth-world { height:100%; min-height:0; display:grid; place-items:center; padding:24px; color:#e2f5f4; background-color:#111e2b; background-image:linear-gradient(#83d9d009 1px,transparent 1px),linear-gradient(90deg,#83d9d009 1px,transparent 1px); background-size:32px 32px; overflow:auto; }
.game-auth-card { width:min(100%,360px); display:grid; gap:14px; padding:24px; background:#192c39; border:1px solid #83d9d055; border-radius:12px; text-align:center; }
.game-auth-card h2 { margin:0; font-size:20px; }
.game-auth-card p { margin:0; font-size:14px; line-height:1.6; color:#b7c9d6; }
.game-auth-button { min-height:48px; border:0; border-radius:8px; color:#10232b; background:#83d9d0; font:inherit; font-weight:650; cursor:pointer; }
.game-auth-button:disabled { opacity:.6; cursor:wait; }
.game-auth-card .game-auth-error { color:#f3b8af; overflow-wrap:anywhere; }

/* The game owns its visible viewport; schedule and home keep their original layout. */
.myon-game-screen { position:fixed; inset-inline:0; top:var(--game-viewport-top,0px); height:100vh; height:var(--game-viewport-height,100dvh); min-height:0; }
.myon-game-screen > .rion-content { overflow:hidden; }
.myon-account { display:flex; align-items:center; gap:8px; min-width:0; }
.myon-account-name { max-width: min(24vw, 220px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12px; }
.myon-account .myon-google-button { width:auto; min-height:36px; padding:6px 12px; white-space:nowrap; }
.myon-menu-button small { display:block; margin-top:6px; font-size:13px; line-height:1.5; opacity:.8; }
.myon-menu-button:disabled { opacity:.6; cursor:not-allowed; }
.myon-home { display: flex; flex-direction: column; gap: 12px; padding: 16px; }
.myon-menu-button { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 16px; border: 1px solid currentColor; border-radius: 10px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.myon-back { background: transparent; border: 0; color: inherit; font: inherit; padding: 8px; cursor: pointer; }
.myon-login-screen { grid-template-rows: minmax(0, 1fr); }
.myon-login { display: grid; place-items: center; padding: 32px 24px; background: transparent; }
.myon-login-inner { display: flex; flex-direction: column; align-items: center; width: min(100%, 320px); text-align: center; }
.myon-login-symbol { width: 76px; height: 76px; display: grid; place-items: center; }
.myon-login-symbol :deep(.rion-symbol) { width: 100%; height: 100%; }
.myon-login-inner h1 { margin: 16px 0 36px; font-size: 30px; font-weight: 650; letter-spacing: .18em; line-height: 1.2; }
.myon-login-action { width: 100%; min-height: 48px; }
.myon-google-button { width: 100%; min-height: 52px; display: flex; align-items: center; justify-content: center; gap: 12px; background: #172b38; border: 1px solid #83d9d066; border-radius: 12px; color: #e2f5f4; font-weight: 600; cursor: pointer; transition: background .2s, border-color .2s; }
.myon-google-button:hover:not(:disabled) { background: #203d49; border-color: #83d9d0; }
.myon-google-button:disabled { opacity: .6; cursor: wait; }
.myon-google-mark { font-size: 20px; color: #83d9d0; font-weight: 750; }
.myon-login-error { margin: 16px 0 0; font-size: 13px; line-height: 1.5; }
.myon-revision-notice { position:absolute; z-index:10; top:100%; left:50%; transform:translateX(-50%); padding:4px 12px; background:#111e2b; color:#e2f5f4; font-size:12px; white-space:nowrap; pointer-events:none; }
.revision-notice-enter-active, .revision-notice-leave-active { transition: opacity .2s ease; }
.revision-notice-enter-from, .revision-notice-leave-to { opacity: 0; }
.rion-check, .myon-login-screen, .myon-home-screen {
  background-color: #111e2b;
  background-image: radial-gradient(ellipse at 25% 15%, #24464b66 0%, transparent 55%), radial-gradient(ellipse at 85% 90%, #23344f66 0%, transparent 60%), linear-gradient(145deg, #101c29, #0b121d);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
/* Desktop home artwork; mobile, game and schedule screens retain their existing backgrounds. */
@media (min-width: 1024px) and (hover: hover) and (pointer: fine) {
  .myon-home-screen {
    background-image: linear-gradient(180deg, rgba(8, 18, 33, .12), rgba(8, 18, 33, .18)), url('/myon-bg-pc.png');
    background-size: cover;
    background-position: center;
  }
}
.myon-home-screen .rion-header { background: #111e2b99; }
.myon-home-screen .myon-menu-button { background: #111e2bb3; }
.myon-login-inner, .rion-check-content { text-shadow: 0 2px 12px #000; }
.rion-check-content p { color: #f3f6ff; }
.myon-home-screen .myon-home { display:flex; flex-direction:column; padding:clamp(20px,5vw,48px); }
.myon-launch { width:min(100%,460px); margin:auto; display:flex; flex-direction:column; gap:14px; padding:24px 0; }
.myon-launch-brand { display:flex; flex-direction:column; align-items:center; gap:12px; margin-bottom:24px; }
.myon-launch-brand :deep(.rion-symbol) { width:144px; height:144px; }
.myon-launch-brand h1 { margin:0; font-size:32px; font-weight:650; letter-spacing:.18em; }
.myon-home-screen .myon-menu-button { min-height:100px; padding:20px; border:1px solid #8daebc55; border-radius:16px; background:#203847aa; box-shadow:0 8px 24px #0002; gap:16px; }
.myon-home-screen .myon-menu-button strong { font-size:18px; font-weight:650; }
.myon-home-screen .myon-menu-button:hover:not(:disabled) { background:#294858; border-color:#83d9d0; }
.myon-home-screen .myon-menu-button:focus-visible { outline:2px solid #83d9d0; outline-offset:3px; }
.myon-home-screen .myon-home { padding:clamp(20px,5vw,48px); }
.myon-launch { width:min(100%,460px); margin:auto; display:flex; flex-direction:column; gap:14px; padding:24px 0; }
.myon-launch-brand { display:flex; flex-direction:column; align-items:center; gap:12px; margin-bottom:24px; }
.myon-launch-brand :deep(.rion-symbol) { width:144px; height:144px; }
.myon-launch-brand h1 { margin:0; font-size:32px; font-weight:650; letter-spacing:.18em; }
.myon-home-screen .myon-menu-button { min-height:104px; padding:18px; border:1px solid #8daebc40; border-radius:26px; background:linear-gradient(125deg,#294955,#1b2e40); box-shadow:0 8px 24px #0002; gap:14px; }
.myon-service-icon { display:grid; place-items:center; flex:0 0 48px; height:48px; border-radius:17px; background:#83d9d022; color:#a7e7df; }
.myon-service-icon svg { width:25px; height:25px; }
.myon-service-copy { flex:1; min-width:0; }
.myon-home-screen .myon-menu-button strong { font-size:17px; font-weight:650; }
.myon-home-screen .myon-menu-button:hover:not(:disabled) { background:#294858; border-color:#83d9d0; }
.myon-home-screen .myon-menu-button:focus-visible { outline:2px solid #83d9d0; outline-offset:3px; }
.myon-reset-notice { display:flex; align-items:center; gap:10px; padding:12px 15px; border:1px solid #e0bb5f90; border-radius:14px; background:#e0bb5f12; color:#f2d38c; text-align:left; }
.myon-reset-notice svg { width:24px; height:24px; flex:0 0 24px; }
.myon-reset-notice strong { display:block; font-size:15px; font-weight:650; }
.myon-reset-notice small { display:block; margin-top:4px; font-size:12px; line-height:1.45; color:#e6d3ad; }
.myon-launch-brand { position:relative; min-height:168px; justify-content:center; }
.myon-launch-update { position:absolute; bottom:0; font-size:12px; opacity:.85; white-space:nowrap; }
.myon-home-screen .myon-menu-button.myon-test-button { background:linear-gradient(125deg,#263746,#182634); border-color:#8daebc33; }
.myon-home-screen .myon-menu-button.myon-test-button:hover:not(:disabled) { background:#304657; border-color:#83d9d0; }
.myon-test-button .myon-service-icon { background:#8daebc22; color:#b4c9d5; }
.rion-header { position:relative; }
.myon-clock-header { gap:8px; }
.myon-clock-header .rion-header-brand { min-width:0; }
.myon-clock-header .rion-header-brand span { min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.myon-clock-header .standard-clock { flex-shrink:0; }
.test-character-screen { display:flex; align-items:flex-start; justify-content:center; padding:clamp(20px,5vw,48px); overflow:auto; background:linear-gradient(145deg,#101c29,#0b121d); color:#e2f5f4; }
.test-character-form { width:min(100%,420px); display:flex; flex-direction:column; gap:20px; margin:24px auto; }
.test-character-form h1 { font-size:24px; margin:0 0 8px; }
.test-character-form label,.test-character-form fieldset { display:flex; flex-direction:column; gap:8px; font-size:14px; margin:0; padding:0; border:0; min-width:0; }
.test-character-form legend { padding:0; margin-bottom:8px; }
.test-character-form input,.test-gender button,.test-create { box-sizing:border-box; min-height:48px; border:1px solid #8daebc55; border-radius:12px; background:#203847; color:inherit; font:inherit; padding:12px; color-scheme:dark; }
.test-character-form input { width:100%; }
.test-gender { display:flex; gap:10px; }
.test-gender button { flex:1; cursor:pointer; }
.test-gender button[aria-pressed="true"] { border-color:#83d9d0; background:#31595e; }
.test-create { background:#83d9d0; color:#10232b; font-weight:700; cursor:pointer; }
.test-create:disabled { opacity:.45; cursor:not-allowed; }
.test-roadmap { padding:0; }
.test-roadmap h2 { font-size:18px; margin:0 0 12px; }
.test-roadmap ol { margin:0; padding-left:24px; }
.test-roadmap li { padding:10px 0; border-bottom:1px solid #8daebc33; }
.test-roadmap li:last-child { border-bottom:0; }
.test-roadmap-row { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.test-roadmap-row strong { font-size:14px; font-weight:600; }
.test-roadmap-row span { font-size:11px; color:#adbac8; white-space:nowrap; }
.test-roadmap-row .test-roadmap-current { color:#83d9d0; }
.test-roadmap small { display:block; margin-top:4px; font-size:12px; color:#b9c9d4; line-height:1.5; }
.test-character-screen { flex-direction:column; align-items:center; justify-content:flex-start; }
.test-roster { margin-top:0; gap:10px; }
.test-roster h2 { font-size:17px; margin:0; }
.test-roster p { opacity:.7; font-size:13px; }
.test-roster-item { display:flex; justify-content:space-between; align-items:center; padding:12px; border-bottom:1px solid #8daebc33; }
.test-roster-item small { display:block; opacity:.7; margin-top:4px; }
.test-roster-item button { background:transparent; color:inherit; border:1px solid #8daebc55; border-radius:8px; padding:8px; cursor:pointer; }
/* Compact mobile launch: keep the reset notice and all three entries visible. */
@media (max-width:767px) {
 .myon-home-screen .myon-home { padding:12px 16px; }
 .myon-launch { gap:8px; padding:8px 0; }
 .myon-launch-brand { min-height:112px; margin-bottom:6px; gap:4px; }
 .myon-launch-brand :deep(.rion-symbol) { width:92px; height:92px; }
 .myon-home-screen .myon-menu-button { min-height:84px; padding:13px 15px; border-radius:20px; gap:11px; }
 .myon-home-screen .myon-menu-button strong { font-size:17px; }
 .myon-menu-button small { margin-top:3px; font-size:13px; line-height:1.35; }
 .myon-service-icon { flex-basis:44px; height:44px; border-radius:15px; }
 .myon-service-icon svg { width:23px; height:23px; }
 .myon-reset-notice { padding:9px 11px; gap:8px; border-radius:12px; }
 .myon-reset-notice strong { font-size:14px; }
 .myon-reset-notice small { margin-top:3px; font-size:11px; line-height:1.35; }
}
</style>
