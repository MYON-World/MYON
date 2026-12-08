import { dispatchWorldAction } from '../core/world-state.js'
import { getCharacterAge, isCharacterComplete } from '../core/character-profile.js'

// 이 단계에서는 기존 게임 화면을 표시하지 않는다. 생성 결과만 안내한다.
export function initCharacterCreation(onBack) {
  const screen = document.getElementById('character-screen')
  const formPanel = document.getElementById('character-form-panel')
  const completePanel = document.getElementById('character-complete-panel')
  const form = document.getElementById('character-form')
  const nameInput = document.getElementById('character-name')
  const ageInput = document.getElementById('character-age')
  const submit = document.getElementById('character-submit')
  const errorBox = document.getElementById('character-error')
  let world = null
  let writing = Promise.resolve()
  let busy = false

  function showError(message) {
    errorBox.textContent = message
    errorBox.hidden = !message
  }

  function render() {
    const ready = isCharacterComplete(world?.player)
    formPanel.hidden = ready
    completePanel.hidden = !ready
    showError('')
    if (ready) {
      const player = world.player
      document.getElementById('character-summary-name').textContent = player.name
      document.getElementById('character-summary-gender').textContent = player.gender
      document.getElementById('character-summary-age').textContent = getCharacterAge(player) + '세'
      document.getElementById('character-summary-job').textContent =
        player.preferredJob === '미정' ? '자유 탐색' : player.preferredJob
    } else {
      // 구버전의 이름·성별만 기록된 상태라면 다시 입력할 필요가 없도록 채워둔다.
      nameInput.value = world?.player?.name || ''
      ageInput.value = '18'
      const previousGender = world?.player?.gender
      form.querySelectorAll('input[name="character-gender"]').forEach(input => {
        input.checked = input.value === previousGender
      })
      form.querySelector('input[name="character-job"][value="미정"]').checked = true
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault()
    if (busy || isCharacterComplete(world?.player)) return
    const gender = form.querySelector('input[name="character-gender"]:checked')?.value
    const preferredJob = form.querySelector('input[name="character-job"]:checked')?.value
    const age = Number(ageInput.value)
    const name = nameInput.value.trim()
    if (!name || [...name].length > 20) {
      showError('캐릭터 이름을 1~20자로 입력해 주세요.')
      nameInput.focus()
      return
    }
    if (!gender) {
      showError('성별을 선택해 주세요.')
      return
    }
    if (!ageInput.value.trim() || !Number.isInteger(age) || age < 1 || age > 120) {
      showError('시작 나이는 1~120세 사이의 정수로 입력해 주세요.')
      ageInput.focus()
      return
    }
    if (!preferredJob) {
      showError('선호 직업을 선택해 주세요.')
      return
    }
    busy = true
    submit.disabled = true
    submit.querySelector('span').textContent = '캐릭터 저장 중…'
    showError('')
    writing = dispatchWorldAction({ type: 'player/create-character', name, gender, age, preferredJob })
    void writing.then(result => {
      world = result.state
      render()
      const heading = completePanel.querySelector('h2')
      heading.setAttribute('tabindex', '-1')
      heading.focus({ preventScroll: true })
      screen.scrollTop = 0
    }).catch(error => {
      showError(error instanceof Error ? error.message : '캐릭터를 저장하지 못했습니다. 다시 시도해 주세요.')
    }).finally(() => {
      busy = false
      submit.disabled = false
      submit.querySelector('span').textContent = '캐릭터 생성 완료'
    })
  })

  document.getElementById('character-return').addEventListener('click', () => {
    if (!busy) onBack()
  })
  document.getElementById('character-complete-back').addEventListener('click', () => {
    if (!busy) onBack()
  })
  return {
    load(state) { world = state; render() },
    show() {
      render()
      screen.hidden = false
      const target = isCharacterComplete(world?.player)
        ? completePanel.querySelector('h2') : formPanel.querySelector('h2')
      target?.setAttribute('tabindex', '-1')
      target?.focus({ preventScroll: true })
      screen.scrollTop = 0
    },
    hide() { screen.hidden = true },
    // 저장 실패가 이미 화면에 표시된 경우에도 시작 화면으로 돌아갈 수 있다.
    flush() { return writing.catch(() => {}) },
  }
}
