import { loadWorldState } from '../core/world-state.js'
import { SAMPLE_WORLD } from '../data/sample-world.js'

const startScreen = document.getElementById('start-screen')
const enterButton = document.getElementById('enter-game')
const overlay = document.getElementById('entry-overlay')
const statusText = document.getElementById('entry-status')
const progressFill = document.getElementById('entry-progress-fill')
const gameScreen = document.getElementById('game-screen')
const worldSubtitle = document.getElementById('world-subtitle')
const dataMode = document.getElementById('data-mode')
const returnButton = document.getElementById('return-start')
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
let transitioning = false

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)) }
function updateProgress(message, percent) {
  statusText.textContent = message
  progressFill.style.width = percent + '%'
}

async function enterGame() {
  if (transitioning) return
  transitioning = true
  enterButton.disabled = true
  document.body.classList.add('is-entering')
  overlay.hidden = false
  requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add('is-visible')))

  updateProgress('사용 환경 확인 중', 16)
  await sleep(reducedMotion ? 0 : 420)
  updateProgress('저장 데이터 확인 중', 46)
  const state = await Promise.race([
    loadWorldState(),
    sleep(3000).then(() => ({ kind: 'unavailable', reason: '저장소 응답 시간 초과' })),
  ])

  if (state.kind === 'unavailable') {
    updateProgress('저장 데이터 확인 불가 · 샘플 화면 준비 중', 80)
  } else if (state.kind === 'saved') {
    updateProgress('저장 데이터 확인 완료 · 샘플 화면 준비 중', 80)
  } else {
    updateProgress('새로운 마이온 준비 중', 80)
  }

  // 현재 게임 엔진 및 저장 스키마가 없으므로 실제 플레이 상태는 복구하지 않는다.
  worldSubtitle.textContent = SAMPLE_WORLD.subtitle
  dataMode.textContent = state.kind === 'unavailable' ? '샘플 모드 · 저장소 확인 불가' : SAMPLE_WORLD.mode
  await sleep(reducedMotion ? 0 : 720)
  updateProgress('시스템 준비 완료', 100)
  await sleep(reducedMotion ? 0 : 330)

  gameScreen.hidden = false
  startScreen.hidden = true
  document.body.classList.remove('is-entering')
  document.body.classList.add('is-in-game')
  overlay.classList.remove('is-visible')
  await sleep(reducedMotion ? 0 : 480)
  overlay.hidden = true
  transitioning = false
  returnButton.focus({ preventScroll: true })
}

function returnToStart() {
  if (transitioning) return
  gameScreen.hidden = true
  startScreen.hidden = false
  document.body.classList.remove('is-in-game')
  enterButton.disabled = false
  progressFill.style.width = '0%'
  enterButton.focus({ preventScroll: true })
}

enterButton.addEventListener('click', enterGame)
returnButton.addEventListener('click', returnToStart)
