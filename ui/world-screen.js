import { dispatchWorldAction } from '../core/world-state.js'
import { GAME_TABS, getAvailableMissions, hydrateWorldState } from '../core/world-model.js'
import { WORLD_START } from '../data/world-start.js'
import { MISSION_CATALOG } from '../data/mission-catalog.js'
import { NPC_NAME_VERSION } from '../data/npc-names.js'
import { composeNpcIdentity } from '../core/npc-name.js'

// 최초 유저는 개발센터 신입이다. 가상의 샘플 도시나 임무는 실제 세이브에 포함하지 않는다.
export function initGameWorld() {
  const logoHost = document.getElementById('game-logo')
  const original = document.querySelector('#start-screen svg.symbol')
  if (original && logoHost) {
    const clone = original.cloneNode(true)
    const replacements = new Map()
    clone.querySelectorAll('[id]').forEach(item => {
      replacements.set(item.id, 'game-' + item.id)
      item.id = 'game-' + item.id
    })
    clone.querySelectorAll('*').forEach(item => {
      for (const attr of ['fill', 'stroke', 'filter']) {
        const value = item.getAttribute(attr)
        if (value?.includes('url(#')) item.setAttribute(attr,
          value.replace(/url\(#([^)]+)\)/g, (_, id) => 'url(#' + (replacements.get(id) || id) + ')'))
      }
    })
    clone.removeAttribute('role')
    clone.removeAttribute('aria-label')
    logoHost.replaceChildren(clone)
  }

  const regionView = document.getElementById('game-region-view')
  const name = document.getElementById('game-region-name')
  const story = document.getElementById('game-region-story')
  const content = document.getElementById('game-tab-content')
  const scroll = document.querySelector('#game-screen .game-content')
  const regionError = document.createElement('p')
  regionError.className = 'game-empty'
  regionError.setAttribute('role', 'alert')
  regionError.hidden = true
  regionView.append(regionError)
  const tabs = [...document.querySelectorAll('[data-game-tab]')]
  let world = null
  let lastError = null
  let sceneNpc = null // 기억하지 않은 엑스트라는 화면 메모리에서만 유지한다.
  let sceneReply = null
  let sceneStage = 'intro'
  let pending = Promise.resolve()

  const node = (tag, className = '', label = '') => {
    const element = document.createElement(tag)
    if (className) element.className = className
    if (label) element.textContent = label
    return element
  }
  const click = (label, className, handler) => {
    const button = node('button', className, label)
    button.type = 'button'
    button.addEventListener('click', () => { void handler() })
    return button
  }
  const sectionHead = (left, right = '') => {
    const head = node('div', 'game-sample-heading')
    head.append(node('span', '', left), node('span', '', right))
    return head
  }
  function draw() {
    if (!world) return
    const tab = world.ui.tab
    regionView.hidden = tab !== 'region'
    content.hidden = tab === 'region'
    tabs.forEach(button => {
      const selected = button.dataset.gameTab === tab
      button.classList.toggle('is-active', selected)
      button.setAttribute('aria-pressed', String(selected))
    })
    const place = WORLD_START.places[world.location.placeId]
    name.textContent = place?.name || '미확인 장소'
    story.textContent = place?.description || '아직 정보가 밝혀지지 않은 장소입니다.'
    regionError.hidden = !lastError
    regionError.textContent = lastError ? '저장 오류: ' + lastError.message : ''
    content.replaceChildren()
    if (lastError) {
      const message = node('p', 'game-empty', '저장 오류: ' + lastError.message)
      message.setAttribute('role', 'alert')
      if (tab !== 'region') content.append(message)
    }
    if (tab === 'region') return
    if (!lastError) content.replaceChildren()
    if (tab === 'missions') renderMissions()
    else if (tab === 'transport') renderTransport()
    else renderControls()
  }
  function renderMissions() {
    const available = getAvailableMissions(world)
    const list = node('div', 'game-sample-list')
    for (const mission of available) {
      const finished = world.missions.completed.some(item => item.id === mission.id)
      const entry = node('div', 'game-mission-detail')
      entry.append(node('p', 'game-detail-title', mission.title))
      if (mission.id === 'development-center-first-task') {
        if (finished && world.story.flags['first-meeting-choice']) {
          entry.append(node('p', 'game-small-note', '완료'))
        } else if (sceneNpc?.id === mission.encounterNpcId) {
          renderFirstDialogue(entry, mission)
        } else {
          entry.append(node('p', 'game-detail-text', mission.description))
          entry.append(click('임무 시작', 'game-action', () => {
            openEncounter(mission.encounterNpcId)
            draw()
          }))
        }
      } else if (finished) {
        entry.append(node('p', 'game-small-note', '완료'))
      } else if (mission.id === 'development-center-guided-tour') {
        renderGuidedTour(entry, mission)
      } else if (mission.id === 'development-center-self-tour') {
        renderSoloTour(entry, mission)
      }
      list.append(entry)
    }
    if (!available.length) {
      content.append(node('p', 'game-empty', '진행 가능한 임무가 없습니다.'))
    } else {
      content.append(list)
    }
    if (world.story.flags['first-meeting-choice'] &&
        available.every(m => world.missions.completed.some(done => done.id === m.id))) {
      content.append(node('p', 'game-empty', '다음 임무는 아직 준비 중입니다.'))
    }
  }

  function openEncounter(id) {
    const saved = world.npcs.remembered[id] || world.npcs.hidden[id] || world.npcs.encounters[id]
    const seed = saved ? saved.seed : crypto.getRandomValues(new Uint32Array(1))[0]
    sceneNpc = composeNpcIdentity(id, seed, saved?.nameVersion || NPC_NAME_VERSION)
    sceneNpc.seed = seed
    sceneNpc.nameVersion = saved?.nameVersion || NPC_NAME_VERSION
    sceneReply = null
    sceneStage = world.player.name ? 'reaction' : 'intro'
  }

  function chatLine(entry, speaker, message, fromUser = false) {
    const line = node('div', 'game-chat-line' + (fromUser ? ' is-user' : ''))
    line.append(node('span', 'game-chat-speaker', speaker))
    line.append(node('p', 'game-chat-bubble', message))
    entry.append(line)
  }

  function renderFirstDialogue(entry, mission) {
    const npc = sceneNpc
    const dialogue = mission.dialogue
    entry.append(node('p', 'game-detail-text', dialogue.intro))
    chatLine(entry, npc.name, dialogue.greeting)
    if (!world.player.name) {
      const playerName = node('input', 'game-input')
      playerName.type = 'text'
      playerName.placeholder = '유저 이름'
      playerName.maxLength = 20
      playerName.setAttribute('aria-label', '유저 이름')
      const gender = node('select', 'game-input')
      gender.setAttribute('aria-label', '유저 성별')
      for (const [value, label] of [['', '성별 선택'], ['남성', '남성'], ['여성', '여성']]) {
        const option = node('option', '', label)
        option.value = value
        gender.append(option)
      }
      const confirm = click('자기소개하기', 'game-action', async () => {
        await act({ type: 'player/set-identity', name: playerName.value, gender: gender.value })
        sceneStage = 'reaction'
        draw()
      })
      confirm.disabled = true
      const valid = () => { confirm.disabled = !playerName.value.trim() || !gender.value }
      playerName.addEventListener('input', valid)
      gender.addEventListener('change', valid)
      entry.append(playerName, gender, confirm)
      return
    }
    chatLine(entry, '나', world.player.name + '입니다.', true)
    chatLine(entry, npc.name,
      npc.gender !== world.player.gender ? dialogue.opposite : dialogue.same)
    if (sceneStage === 'reaction') {
      entry.append(click('다음', 'game-action', () => { sceneStage = 'talk'; draw() }))
      return
    }
    if (sceneReply === null) {
      for (const answer of dialogue.replies) {
        entry.append(click(answer, 'game-action game-reply', () => {
          sceneReply = answer
          draw()
        }))
      }
      return
    }
    chatLine(entry, '나', sceneReply, true)
    chatLine(entry, npc.name, dialogue.response)
    if (sceneStage === 'talk') {
      entry.append(click('다음', 'game-action', () => { sceneStage = 'offer'; draw() }))
      return
    }
    chatLine(entry, npc.name, dialogue.offer)
    entry.append(click('함께 가요', 'game-action', () => decideFirstMeeting('together')))
    entry.append(click('혼자 둘러볼게요', 'game-action game-reply',
      () => decideFirstMeeting('alone')))
  }

  async function decideFirstMeeting(choice) {
    if (!sceneNpc) return
    const { seed, nameVersion } = sceneNpc
    await act({ type: 'first/decide', choice, seed, nameVersion })
    sceneNpc = null
    sceneReply = null
    sceneStage = 'intro'
    draw()
  }

  function renderGuidedTour(entry, mission) {
    const saved = world.npcs.remembered[mission.connections.npcs[0]]
    if (!saved) {
      entry.append(node('p', 'game-empty', '함께하기로 한 직원의 기록을 확인할 수 없습니다.'))
      return
    }
    const npc = composeNpcIdentity(mission.connections.npcs[0], saved.seed, saved.nameVersion)
    const step = world.story.flags['first-tour-step'] || 0
    entry.append(node('p', 'game-detail-text', mission.description))
    if (step === 0) {
      chatLine(entry, npc.name, '그럼 제가 안내해 드릴게요. 이쪽으로 오세요.')
    } else {
      for (let i = 0; i < step; i++) {
        chatLine(entry, npc.name, mission.tourSteps[i])
      }
    }
    if (step < mission.tourSteps.length) {
      entry.append(click(step === 0 ? '안내 시작' : '다음 장소로', 'game-action',
        () => act({ type: 'first/tour-step', step: step + 1 })))
    } else {
      entry.append(click('안내 마치기', 'game-action',
        () => act({ type: 'mission/finish', id: mission.id })))
    }
  }

  function renderSoloTour(entry, mission) {
    entry.append(node('p', 'game-detail-text', mission.description))
    for (const detail of mission.discoveries) {
      entry.append(node('p', 'game-detail-text', detail))
    }
    entry.append(click('둘러보기 완료', 'game-action',
      () => act({ type: 'mission/finish', id: mission.id })))
  }
  function renderTransport() {
    // 이동 가능한 경로가 정의되기 전에는 메뉴만 유지한다.
    content.append(node('p', 'game-empty', '이동 가능한 지역이 없습니다.'))
  }
  function renderControls() {
    // 정식 기능이 추가될 때까지 샘플 컨트롤을 유저에게 노출하지 않는다.
    content.append(node('p', 'game-empty', '사용 가능한 기능이 없습니다.'))
  }
  // 작업 완료 후에만 메모리 상태를 갱신한다. 쓰기 실패 시 저장된 상태를 유지한다.
  function act(action) {
    const task = pending.catch(() => {}).then(async () => {
      const result = await dispatchWorldAction(action)
      world = result.state
      lastError = null
      draw()
      scroll.scrollTop = 0
    })
    pending = task.catch(error => { lastError = error; draw(); throw error })
    // 클릭 이벤트에서 사용되므로 저장 실패를 별도의 오류 안내로만 표시한다.
    pending.catch(() => {})
    return pending
  }
  tabs.forEach(button => button.addEventListener('click', () => {
    if (GAME_TABS.includes(button.dataset.gameTab)) void act({ type: 'ui/tab', tab: button.dataset.gameTab }).catch(() => {})
  }))
  return {
    load: saved => { world = hydrateWorldState(saved); lastError = null; sceneNpc = null; sceneReply = null; sceneStage = 'intro'; draw() },
    show: draw,
    flush: () => pending,
    reportError: message => { lastError = new Error(message); draw() },
  }
}
