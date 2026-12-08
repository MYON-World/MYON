import { prepareWorldSave } from '../core/world-state.js'
import { initCharacterCreation } from './character-create.js'
import { initGameWorld } from './world-screen.js'

const startScreen = document.getElementById('start-screen')
const gameScreen = document.getElementById('game-screen')
const characterScreen = document.getElementById('character-screen')
const startButton = document.getElementById('start-game')
const entryVeil = document.getElementById('entry-veil')
const retryButton = document.getElementById('retry-check')
const returnButton = document.getElementById('return-start')
const launchMessage = document.getElementById('launch-message')
const updateRow = document.getElementById('update-row')
const updateStatus = document.getElementById('update-status')
const saveRow = document.getElementById('save-row')
const saveStatus = document.getElementById('save-status')
const gameUpdateNotice = document.getElementById('game-update-notice')
const gameUpdateMessage = document.getElementById('game-update-message')
const gameUpdateReminder = document.getElementById('game-update-reminder')
const gameUpdateLater = document.getElementById('game-update-later')
const gameUpdateApply = document.getElementById('game-update-apply')
const BUILD_REVISION = import.meta.env.VITE_BUILD_REVISION || ''
const UPDATE_HANDOFF_KEY = 'myon-updated-build-v1'
const gameWorld = initGameWorld()
const characterUI = initCharacterCreation(() => { void returnToStart() })

let checking = false
let ready = false
let inGame = false
let entering = false
let lastVerifiedAt = 0
let nextGameUpdateCheckAt = 0
let gameUpdateChecking = false
let availableRevision = ''
let deferredRevision = ''
const GAME_UPDATE_INTERVAL = 30 * 60 * 1000
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 데이터 작업은 지연시키지 않고, 성공 화면만 약 3초 동안 단계적으로 연출한다.
const PRESENTATION = Object.freeze({
  updateDone: 800,
  saveDone: 1900,
  ready: 3000,
})
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
async function holdPresentationUntil(startedAt, elapsedMs) {
  const remaining = elapsedMs - (performance.now() - startedAt)
  if (remaining > 0) await sleep(remaining)
}

function setCheck(row, label, state, message) {
  row.dataset.state = state
  label.textContent = message
  row.querySelector('.launch-indicator').textContent =
    state === 'done' ? '✓' : state === 'error' ? '!' : state === 'working' ? '◌' : '○'
}

async function fetchLatestRevision() {
  if (import.meta.env.DEV) return null
  if (!/^[a-f0-9]{40}$/i.test(BUILD_REVISION)) {
    throw new Error('현재 실행 중인 게임 버전을 확인할 수 없습니다.')
  }
  const url = new URL('./revision.txt', window.location.href)
  url.searchParams.set('_', String(Date.now()))
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  let revision
  try {
    const response = await fetch(url, { cache: 'no-store', signal: controller.signal })
    if (!response.ok) throw new Error('최신 버전 정보를 가져올 수 없습니다.')
    revision = (await response.text()).trim()
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('업데이트 확인 시간이 초과됐습니다. 연결을 확인해 주세요.')
    throw new Error('업데이트 확인에 실패했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.')
  } finally {
    clearTimeout(timeout)
  }
  if (!/^[a-f0-9]{40}$/i.test(revision)) throw new Error('배포 버전 정보가 올바르지 않습니다.')
  return revision
}

async function checkLatestVersion() {
  const revision = await fetchLatestRevision()
  if (revision === null) return { kind: 'development' }
  if (revision !== BUILD_REVISION) {
    const target = new URL(window.location.href)
    if (target.searchParams.get('revision') === revision) {
      throw new Error('최신 게임 파일이 적용되지 않았습니다. 캐시를 새로고침한 뒤 다시 확인해 주세요.')
    }
    setCheck(updateRow, updateStatus, 'working', '새 업데이트 적용 중…')
    launchMessage.textContent = '최신 게임 파일을 불러오는 중'
    try { sessionStorage.setItem(UPDATE_HANDOFF_KEY, revision) } catch { /* 기록 불가 시 일반 확인 문구 사용 */ }
    target.searchParams.set('revision', revision)
    window.location.replace(target.href)
    return { kind: 'reloading' }
  }
  return { kind: 'current' }
}

// 플레이 중에는 최신 revision.txt만 확인한다. 게임 코드·규칙·메뉴는 현재 빌드에 고정된다.
function syncUpdateNotice() {
  const pending = inGame && Boolean(availableRevision) && availableRevision !== BUILD_REVISION
  const deferred = pending && deferredRevision === availableRevision
  gameUpdateNotice.hidden = !pending || deferred
  gameUpdateReminder.hidden = !deferred
}

async function checkGameUpdate() {
  if (!inGame || entering || checking || gameUpdateChecking ||
      document.visibilityState !== 'visible' || Date.now() < nextGameUpdateCheckAt) return
  nextGameUpdateCheckAt = Date.now() + GAME_UPDATE_INTERVAL
  gameUpdateChecking = true
  try {
    const revision = await fetchLatestRevision()
    if (!inGame || !revision || revision === BUILD_REVISION) return
    if (availableRevision !== revision) {
      availableRevision = revision
      deferredRevision = ''
      gameUpdateMessage.textContent = '지금 적용하거나 기존 버전으로 계속 플레이할 수 있어요.'
      syncUpdateNotice()
    }
  } catch {
    // 연결 오류가 플레이를 중단하지 않도록 다음 감지 주기에 다시 확인한다.
  } finally {
    gameUpdateChecking = false
  }
}

function applyDetectedUpdate() {
  if (!inGame || !availableRevision || entering || checking) return
  // 게임 진행은 각 행동 완료 시 IndexedDB에 저장된다. 대기 중인 쓰기까지 마친 뒤 이동한다.
  void returnToStart()
}

async function prepareLaunch() {
  if (checking || inGame || entering) return false
  checking = true
  ready = false
  const startedAt = performance.now()
  startButton.disabled = true
  retryButton.hidden = true
  launchMessage.textContent = '게임 시작 준비 중'
  setCheck(updateRow, updateStatus, 'working', '업데이트 확인 중…')
  setCheck(saveRow, saveStatus, 'pending', '세이브 확인 대기')
  let phase = 'update'

  try {
    const update = await checkLatestVersion()
    if (update.kind === 'reloading') return false

    // 버전 확인이 끝나면 세이브 작업은 곧바로 수행한다.
    // 시각적인 표시를 기다리느라 실제 데이터 처리가 느려지지 않도록 한다.
    phase = 'save'
    const saveResult = prepareWorldSave().then(
      value => ({ ok: true, value }),
      error => ({ ok: false, error }),
    )

    await holdPresentationUntil(startedAt, PRESENTATION.updateDone)
    let appliedHere = false
    try { appliedHere = sessionStorage.getItem(UPDATE_HANDOFF_KEY) === BUILD_REVISION } catch { /* 저장소 제한 시 기본 상태 표시 */ }
    setCheck(updateRow, updateStatus, 'done', update.kind === 'development' ? '개발 환경에서 실행 중' : appliedHere ? '새 업데이트 적용 완료' : '게임 업데이트 최신 버전 확인 완료')
    setCheck(saveRow, saveStatus, 'working', '유저 세이브 준비 중…')

    const result = await saveResult
    if (!result.ok) throw result.error
    gameWorld.load(result.value.state)
    characterUI.load(result.value.state)

    await holdPresentationUntil(startedAt, PRESENTATION.saveDone)
    setCheck(saveRow, saveStatus, 'done', result.value.status === 'created' ? '새 유저 세이브 준비 완료' : '유저 세이브 최신 상태 확인 완료')
    launchMessage.textContent = '최종 진입 준비 중…'

    await holdPresentationUntil(startedAt, PRESENTATION.ready)
    if (appliedHere) {
      try { sessionStorage.removeItem(UPDATE_HANDOFF_KEY) } catch { /* 저장소 제한 시 무시 */ }
    }
    ready = true
    lastVerifiedAt = Date.now()
    launchMessage.textContent = '게임 시작 준비 완료'
    startButton.disabled = false
    return true
  } catch (error) {
    setCheck(phase === 'update' ? updateRow : saveRow, phase === 'update' ? updateStatus : saveStatus,
      'error', phase === 'update' ? '업데이트 확인 실패' : '유저 세이브 확인 실패')
    launchMessage.textContent = error instanceof Error ? error.message : '게임 시작 준비에 실패했습니다.'
    retryButton.hidden = false
    return false
  } finally {
    checking = false
  }
}

function showCharacter() {
  if (!ready || checking || inGame) return
  inGame = true
  nextGameUpdateCheckAt = Date.now() + GAME_UPDATE_INTERVAL
  gameScreen.hidden = true
  startScreen.hidden = true
  characterUI.show()
  characterScreen.hidden = false
  document.body.classList.add('is-in-character')
  syncUpdateNotice()
}

async function requestStart() {
  if (!ready || checking || inGame || entering) return
  // 시작 화면을 오래 열어둔 경우 최신 버전·세이브를 진입 전에 재확인한다.
  if (Date.now() - lastVerifiedAt > 30000) {
    const verified = await prepareLaunch()
    if (!verified) return
  }

  // 데이터 검사를 다시 기다리는 대신, 이미 검증된 상태에서 화면 진입 연출만 진행한다.
  entering = true
  startButton.disabled = true

  // 진입 중 심볼 위치·크기와 문서 스크롤은 그대로 고정한다.
  entryVeil.hidden = false
  document.documentElement.classList.add('is-transitioning')
  document.body.classList.add('is-transitioning')
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (entering && !entryVeil.hidden) entryVeil.classList.add('is-visible')
  }))

  try {
    await sleep(reducedMotion ? 0 : 1700)
    showCharacter()
    // 바뀐 큐브가 사라지는 지점에서 화면을 교체하고 암전을 걷어낸다.
    await sleep(reducedMotion ? 0 : 120)
    entryVeil.classList.remove('is-visible')
    await sleep(reducedMotion ? 0 : 430)
  } finally {
    entryVeil.classList.remove('is-visible')
    entryVeil.hidden = true
    document.body.classList.remove('is-transitioning')
    document.documentElement.classList.remove('is-transitioning')
    entering = false
    startButton.disabled = false
  }
}

let returningToStart = false
async function returnToStart() {
  if (!inGame || returningToStart) return
  returningToStart = true
  try {
    // 저장 실패 시 기존 화면을 유지한다. 새 버전도 시작 화면에서만 적용한다.
    await characterUI.flush()
    await gameWorld.flush()
    inGame = false
    characterUI.hide()
    gameScreen.hidden = true
    startScreen.hidden = false
    document.body.classList.remove('is-in-game', 'is-in-character')
    ready = false
    startButton.disabled = true
    await prepareLaunch()
    if (!inGame && !startButton.disabled) startButton.focus({ preventScroll: true })
  } catch (error) {
    launchMessage.textContent = error instanceof Error ? error.message : '화면 복귀 중 저장 작업에 실패했습니다.'
  } finally {
    returningToStart = false
  }
}

startButton.addEventListener('click', () => { void requestStart() })
retryButton.addEventListener('click', () => { void prepareLaunch() })
returnButton.addEventListener('click', returnToStart)
gameUpdateLater.addEventListener('click', () => {
  deferredRevision = availableRevision
  syncUpdateNotice()
})
gameUpdateReminder.addEventListener('click', () => {
  deferredRevision = ''
  syncUpdateNotice()
})
gameUpdateApply.addEventListener('click', applyDetectedUpdate)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return
  if (inGame) void checkGameUpdate()
  else if (!checking && !entering && Date.now() - lastVerifiedAt > 30000) void prepareLaunch()
})
// 시작 화면은 60초마다 자동 적용, 게임 중에는 30분 간격 감지·알림만 한다.
setInterval(() => {
  if (document.visibilityState !== 'visible' || entering) return
  if (inGame) void checkGameUpdate()
  else if (!checking && Date.now() - lastVerifiedAt >= 60000) void prepareLaunch()
}, 60000)
void prepareLaunch()
