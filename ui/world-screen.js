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
    if (!available.length) {
      content.append(node('p', 'game-empty', '진행 가능한 임무가 없습니다.'))
      return
    }
    const list = node('div', 'game-sample-list')
    for (const mission of available) {
      const finished = world.missions.completed.some(item => item.id === mission.id)
      const entry = node('div', 'game-mission-detail')
      entry.append(node('p', 'game-detail-title', mission.title))
      const npcId = mission.encounterNpcId
      const greetingNeeded = npcId && !world.player.name
      if (finished && !greetingNeeded) {
        entry.append(node('p', 'game-small-note', '완료'))
      } else if (npcId && sceneNpc?.id === npcId) {
        renderFirstDialogue(entry, mission, finished)
      } else if (npcId) {
        entry.append(click(finished ? '자기소개하기' : '확인하기',
          'game-action', () => { openEncounter(npcId); draw() }))
      } else if (!finished) {
        entry.append(click('확인 완료', 'game-action',
          () => act({ type: 'mission/finish', id: mission.id })))
      }
      list.append(entry)
    }
    content.append(list)
    if (world.missions.completed.some(done => done.id === 'development-center-first-task') &&
        !available.some(mission => !world.missions.completed.some(done => done.id === mission.id))) {
      content.append(node('p', 'game-empty', '다음 임무는 아직 준비 중입니다.'))
    }
  }

  function openEncounter(id) {
    // 아직 기억하지 않은 엑스트라는 게임을 나가면 재추첨된다.
    const saved = world.npcs.remembered[id] || world.npcs.encounters[id]
    const seed = saved ? saved.seed : crypto.getRandomValues(new Uint32Array(1))[0]
    sceneNpc = composeNpcIdentity(id, seed, saved?.nameVersion || NPC_NAME_VERSION)
    sceneNpc.seed = seed
    sceneNpc.nameVersion = saved?.nameVersion || NPC_NAME_VERSION
    sceneReply = null
  }

  function chatLine(entry, speaker, message, fromUser = false) {
    const line = node('div', 'game-chat-line' + (fromUser ? ' is-user' : ''))
    line.append(node('span', 'game-chat-speaker', speaker))
    line.append(node('p', 'game-chat-bubble', message))
    entry.append(line)
  }

  function renderFirstDialogue(entry, mission, finished) {
    const npc = sceneNpc
    const dialogue = mission.dialogue
    const remembered = Boolean(world.npcs.remembered[npc.id])
    entry.append(node('p', 'game-detail-text', dialogue.intro))
    chatLine(entry, npc.name, dialogue.greeting)
    if (!world.player.name) {
      const name = node('input', 'game-input')
      name.type = 'text'
      name.placeholder = '유저 이름'
      name.maxLength = 20
      name.setAttribute('aria-label', '유저 이름')
      const gender = node('select', 'game-input')
      gender.setAttribute('aria-label', '유저 성별')
      for (const [value, label] of [['', '성별 선택'], ['남성', '남성'], ['여성', '여성']]) {
        const option = node('option', '', label)
        option.value = value
        gender.append(option)
      }
      const confirm = click('자기소개하기', 'game-action', () =>
        act({ type: 'player/set-identity', name: name.value, gender: gender.value }))
      confirm.disabled = true
      const valid = () => { confirm.disabled = !name.value.trim() || !gender.value }
      name.addEventListener('input', valid)
      gender.addEventListener('change', valid)
      entry.append(name, gender, confirm)
      return
    }
    chatLine(entry, '나', world.player.name + '입니다.', true)
    chatLine(entry, npc.name,
      npc.gender !== world.player.gender ? dialogue.opposite : dialogue.same)
    if (!remembered) {
      entry.append(click('기억하기', 'game-action game-remember',
        () => act({ type: 'npc/remember', id: npc.id, seed: npc.seed, nameVersion: npc.nameVersion })))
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
    entry.append(click(finished ? '대화 마치기' : '임무 완료', 'game-action', async () => {
      if (finished) {
        if (world.npcs.encounters[npc.id]) {
          await act({ type: 'npc/dismiss-legacy', id: npc.id })
        }
      } else {
        await act({ type: 'mission/finish', id: mission.id })
      }
      sceneNpc = null
      sceneReply = null
      draw()
    }))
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
    load: saved => { world = hydrateWorldState(saved); lastError = null; sceneNpc = null; sceneReply = null; draw() },
    show: draw,
    flush: () => pending,
    reportError: message => { lastError = new Error(message); draw() },
  }
}
