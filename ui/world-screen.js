import { dispatchWorldAction } from '../core/world-state.js'
import { GAME_TABS, hydrateWorldState } from '../core/world-model.js'
import { WORLD_START } from '../data/world-start.js'
import { MISSION_CATALOG } from '../data/mission-catalog.js'
import { SAMPLE_CONTROLS } from '../data/sample-controls.js'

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
  let expandedMissionId = null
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
    const available = MISSION_CATALOG.filter(mission => mission.placeId === world.location.placeId)
    if (!available.length) {
      content.append(node('p', 'game-empty', '현재 임무가 없습니다.'))
      return
    }
    const list = node('div', 'game-sample-list')
    for (const mission of available) {
      const finished = world.missions.completed.some(item => item.id === mission.id)
      const entry = node('div', 'game-mission-detail')
      entry.append(node('p', 'game-detail-title', mission.title))
      if (finished) {
        entry.append(node('p', 'game-small-note', '완료'))
      } else if (expandedMissionId === mission.id) {
        entry.append(node('p', 'game-detail-text', mission.resultText))
        entry.append(click('확인 완료', 'game-action', async () => {
          await act({ type: 'mission/finish', id: mission.id })
          expandedMissionId = null
          draw()
        }))
      } else {
        entry.append(click('확인하기', 'game-action', () => {
          expandedMissionId = mission.id
          draw()
        }))
      }
      list.append(entry)
    }
    content.append(list)
  }
  function renderTransport() {
    content.append(sectionHead('지역 이동', '발견에 따라 해금'))
    const traveling = world.travel.active
    if (traveling) {
      content.append(node('p', 'game-detail-title', '이동 중 · ' + traveling.destinationId))
      content.append(node('p', 'game-small-note', '이동 규칙과 도착 처리는 이후 임무 시스템에 연결됩니다.'))
    } else {
      content.append(node('p', 'game-empty', '아직 이동 가능한 목적지가 없습니다. 임무를 진행하며 새로운 장소를 발견할 수 있습니다.'))
    }
  }
  function controlTree() {
    let items = SAMPLE_CONTROLS
    const trail = []
    for (const id of world.ui.controlPath) {
      const match = items.find(item => item.id === id && Array.isArray(item.children))
      if (!match) return { trail: [], items: SAMPLE_CONTROLS }
      trail.push(match)
      items = match.children
    }
    return { trail, items }
  }
  function renderControls() {
    const { trail, items } = controlTree()
    const selected = items.find(item => item.id === world.ui.selectedControlId && !item.children)
    const heading = node('div', 'game-control-header')
    if (trail.length || selected) heading.append(click('← 뒤로', 'game-control-back', () =>
      selected ? act({ type: 'ui/control-detail', id: null }) :
        act({ type: 'ui/control-path', path: world.ui.controlPath.slice(0, -1) })))
    const title = node('div', 'game-control-heading')
    title.append(node('h2', '', selected?.label || trail.at(-1)?.label || '컨트롤'),
      node('p', '', ['컨트롤', ...trail.map(x => x.label), ...(selected ? [selected.label] : [])].join(' / ')))
    heading.append(title)
    content.append(heading)
    if (selected) {
      const detail = node('div', 'game-control-detail')
      detail.append(node('p', 'game-detail-title', selected.label),
        node('p', 'game-detail-text', '메뉴 구조 시연용'),
        node('p', 'game-small-note', '아직 해금되지 않은 기능이며 실제로 작동하지 않습니다.'))
      content.append(detail)
      return
    }
    const list = node('div', 'game-sample-list')
    for (const item of items) {
      const hasChildren = Array.isArray(item.children)
      const button = click('', 'game-choice game-control-choice', () =>
        hasChildren ? act({ type: 'ui/control-path', path: [...world.ui.controlPath, item.id] }) :
          act({ type: 'ui/control-detail', id: item.id }))
      const label = node('span', 'game-control-label')
      label.append(node('span', 'game-control-folder', hasChildren ? '▱' : '⌘'),
        node('span', '', item.label))
      button.append(label, node('span', 'game-muted', hasChildren ? item.children.length + '  ›' : '›'))
      list.append(button)
    }
    content.append(list)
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
    load: saved => { world = hydrateWorldState(saved); lastError = null; draw() },
    show: draw,
    flush: () => pending,
    reportError: message => { lastError = new Error(message); draw() },
  }
}
