import { prepareWorldSave } from '../core/world-state.js'
import { SAMPLE_WORLD } from '../data/sample-world.js'
import { initGameSample } from './game-screen.js'

const startScreen = document.getElementById('start-screen')
const gameScreen = document.getElementById('game-screen')
const startButton = document.getElementById('start-game')
const entryVeil = document.getElementById('entry-veil')
const retryButton = document.getElementById('retry-check')
const returnButton = document.getElementById('return-start')
const launchMessage = document.getElementById('launch-message')
const updateRow = document.getElementById('update-row')
const updateStatus = document.getElementById('update-status')
const saveRow = document.getElementById('save-row')
const saveStatus = document.getElementById('save-status')
const dataMode = document.getElementById('data-mode')
const BUILD_REVISION = import.meta.env.VITE_BUILD_REVISION || ''
const gameSample = initGameSample()

let checking = false
let ready = false
let inGame = false
let entering = false
let lastVerifiedAt = 0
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

async function checkLatestVersion() {
  if (import.meta.env.DEV) return { kind: 'development' }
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

  if (revision !== BUILD_REVISION) {
    const target = new URL(window.location.href)
    if (target.searchParams.get('revision') === revision) {
      throw new Error('최신 게임 파일이 적용되지 않았습니다. 캐시를 새로고침한 뒤 다시 확인해 주세요.')
    }
    setCheck(updateRow, updateStatus, 'working', '새 업데이트 적용 중…')
    launchMessage.textContent = '최신 게임 파일을 불러오는 중'
    target.searchParams.set('revision', revision)
    window.location.replace(target.href)
    return { kind: 'reloading' }
  }
  return { kind: 'current' }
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
    setCheck(updateRow, updateStatus, 'done', update.kind === 'development' ? '개발 환경에서 실행 중' : '게임 업데이트 최신 버전 확인 완료')
    setCheck(saveRow, saveStatus, 'working', '유저 세이브 준비 중…')

    const result = await saveResult
    if (!result.ok) throw result.error

    await holdPresentationUntil(startedAt, PRESENTATION.saveDone)
    setCheck(saveRow, saveStatus, 'done', result.value.status === 'created' ? '새 유저 세이브 준비 완료' : '유저 세이브 최신 상태 확인 완료')
    launchMessage.textContent = '최종 진입 준비 중…'

    await holdPresentationUntil(startedAt, PRESENTATION.ready)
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

function showGame() {
  if (!ready || checking || inGame) return
  inGame = true
  gameSample.show()
  dataMode.textContent = SAMPLE_WORLD.mode
  gameScreen.hidden = false
  startScreen.hidden = true
  document.body.classList.add('is-in-game')
  returnButton.focus({ preventScroll: true })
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
    showGame()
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

function returnToStart() {
  if (!inGame) return
  inGame = false
  gameScreen.hidden = true
  startScreen.hidden = false
  document.body.classList.remove('is-in-game')
  // 게임 중에는 확인하지 않고 시작 화면으로 돌아온 시점에만 재검사한다.
  ready = false
  startButton.disabled = true
  void prepareLaunch().then(() => {
    if (!inGame && !startButton.disabled) startButton.focus({ preventScroll: true })
  })
}

startButton.addEventListener('click', () => { void requestStart() })
retryButton.addEventListener('click', () => { void prepareLaunch() })
returnButton.addEventListener('click', returnToStart)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !inGame && !checking && !entering &&
      Date.now() - lastVerifiedAt > 30000) void prepareLaunch()
})
// 시작 화면을 켜둔 상태에서는 새 배포를 60초 간격으로 감지하고 자동 적용한다.
// 플레이 중에는 확인하거나 강제 새로고침하지 않는다.
setInterval(() => {
  if (!inGame && !entering && !checking && document.visibilityState === 'visible' &&
      Date.now() - lastVerifiedAt >= 60000) void prepareLaunch()
}, 60000)
void prepareLaunch()
