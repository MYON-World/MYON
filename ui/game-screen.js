import { SAMPLE_WORLD } from '../data/sample-world.js'
import { SAMPLE_CONTROLS } from '../data/sample-controls.js'

// 게임 화면 샘플은 실제 세계 세이브에 기록하지 않는다.
export function initGameSample() {
  const regions = SAMPLE_WORLD.regions
  const logoHost = document.getElementById('game-logo')
  const original = document.querySelector('#start-screen svg.symbol')
  if (original && logoHost) {
    const clone = original.cloneNode(true)
    const replacements = new Map()
    clone.querySelectorAll('[id]').forEach(node => {
      const previous = node.id
      const renamed = 'game-' + previous
      replacements.set(previous, renamed)
      node.id = renamed
    })
    clone.querySelectorAll('*').forEach(node => {
      for (const attr of ['fill', 'stroke', 'filter']) {
        const value = node.getAttribute(attr)
        if (value && value.includes('url(#')) {
          node.setAttribute(attr, value.replace(/url\(#([^)]+)\)/g, (_, key) =>
            'url(#' + (replacements.get(key) || key) + ')'))
        }
      }
    })
    clone.removeAttribute('role')
    clone.removeAttribute('aria-label')
    logoHost.replaceChildren(clone)
  }

  const name = document.getElementById('game-region-name')
  const story = document.getElementById('game-region-story')
  const content = document.getElementById('game-tab-content')
  const regionView = document.getElementById('game-region-view')
  const tabs = [...document.querySelectorAll('[data-game-tab]')]
  const scrollArea = document.querySelector('#game-screen .game-content')
  const state = {
    regionId: regions[0].id,
    tab: 'region',
    missionIndex: -1,
    accepted: new Set(),
    destinationId: '',
    search: '',
    vehicle: '버스',
    traveling: null,
    controlPath: [],
    selectedControl: null,
  }

  const node = (tag, className = '', value = '') => {
    const el = document.createElement(tag)
    if (className) el.className = className
    if (value) el.textContent = value
    return el
  }
  const makeButton = (label, className, onClick) => {
    const button = node('button', className, label)
    button.type = 'button'
    button.addEventListener('click', onClick)
    return button
  }
  const current = () => regions.find(region => region.id === state.regionId) || regions[0]
  const sectionHead = (title, right = '') => {
    const head = node('div', 'game-sample-heading')
    head.append(node('span', '', title), node('span', '', right))
    return head
  }
  const selectTab = tab => {
    state.tab = tab
    state.missionIndex = -1
    const isRegion = tab === 'region'
    regionView.hidden = !isRegion
    content.hidden = isRegion
    tabs.forEach(button => {
      const active = button.dataset.gameTab === tab
      button.classList.toggle('is-active', active)
      button.setAttribute('aria-pressed', String(active))
    })
    if (!isRegion) renderPanel()
    scrollArea.scrollTop = 0
  }

  function showRegion() {
    const region = current()
    name.textContent = region.name
    story.textContent = region.story
  }

  function renderMissions() {
    const region = current()
    content.append(sectionHead('지역 임무', region.missions.length + '개'))
    const list = node('div', 'game-sample-list')
    region.missions.forEach((mission, i) => {
      const key = region.id + ':' + i
      const row = makeButton('', 'game-choice' + (state.missionIndex === i ? ' is-selected' : ''), () => {
        state.missionIndex = state.missionIndex === i ? -1 : i
        renderPanel()
      })
      row.append(node('span', '', String(i + 1).padStart(2, '0') + '   ' + mission.name),
        node('span', 'game-muted', state.accepted.has(key) ? '수락됨' : '›'))
      list.append(row)
      if (state.missionIndex === i) {
        const detail = node('div', 'game-mission-detail')
        detail.append(node('p', 'game-detail-title', mission.name),
          node('p', 'game-detail-text', mission.detail))
        const action = makeButton(state.accepted.has(key) ? '수락 완료' : '임무 수락 · 시연', 'game-action', () => {
          state.accepted.add(key)
          renderPanel()
        })
        action.disabled = state.accepted.has(key)
        detail.append(action)
        list.append(detail)
      }
    })
    content.append(list)
  }

  function renderTransport() {
    content.append(sectionHead('교통 이동', '예시 지역 간 이동'))
    if (state.traveling) {
      const destination = regions.find(r => r.id === state.traveling.destinationId)
      const box = node('div', 'game-traveling')
      const route = node('div', 'game-route')
      route.append(node('span', '', current().name), node('span', 'game-muted', '→'),
        node('span', '', destination?.name || '목적지'))
      box.append(node('p', 'game-detail-title', state.traveling.vehicle + ' 이동 중'),
        route,
        node('p', 'game-small-note', '이동 시간과 실제 노선은 아직 구현하지 않은 시연 화면입니다.'))
      box.append(makeButton('목적지 도착 · 시연', 'game-action', () => {
        state.regionId = state.traveling.destinationId
        state.traveling = null
        state.destinationId = ''
        state.search = ''
        state.missionIndex = -1
        showRegion()
        selectTab('region')
      }))
      content.append(box)
      return
    }

    const input = node('input', 'game-input')
    input.type = 'search'
    input.placeholder = '목적지 검색'
    input.setAttribute('aria-label', '목적지 검색')
    input.value = state.search
    const results = node('div', 'game-sample-list')
    const renderResults = () => {
      const matches = regions.filter(r => r.id !== state.regionId && r.name.includes(state.search.trim()))
      results.replaceChildren()
      for (const r of matches.slice(0, 8)) {
        const selected = state.destinationId === r.id
        const row = makeButton('', 'game-choice' + (selected ? ' is-selected' : ''), () => {
          state.destinationId = r.id
          renderPanel()
        })
        row.append(node('span', '', r.name), node('span', 'game-muted', selected ? '선택됨' : '›'))
        results.append(row)
      }
      if (matches.length === 0) results.append(node('p', 'game-empty', '검색된 예시 지역이 없습니다.'))
      if (matches.length > 8) results.append(node('p', 'game-small-note', '검색어를 더 자세히 입력해 주세요.'))
    }
    input.addEventListener('input', () => {
      state.search = input.value
      renderResults()
    })
    content.append(input, results)
    renderResults()
    if (state.destinationId && state.destinationId !== state.regionId) {
      const selected = regions.find(r => r.id === state.destinationId)
      content.append(node('p', 'game-small-note', '목적지 · ' + selected.name))
      const modes = node('div', 'game-pills')
      for (const vehicle of ['버스', '철도', '택시']) {
        const button = makeButton(vehicle, 'game-pill' + (state.vehicle === vehicle ? ' is-selected' : ''), () => {
          state.vehicle = vehicle
          renderPanel()
        })
        modes.append(button)
      }
      content.append(modes)
      content.append(makeButton('교통 이용 · 이동 시작', 'game-action', () => {
        state.traveling = { destinationId: state.destinationId, vehicle: state.vehicle }
        renderPanel()
      }))
      content.append(node('p', 'game-small-note', '시연용 교통편입니다. 실제 노선과 이동 시간은 추후 연결됩니다.'))
    } else {
      content.append(node('p', 'game-small-note', '지역을 선택하면 교통수단을 고를 수 있어요.'))
    }
  }

  function renderControl() {
    let currentItems = SAMPLE_CONTROLS
    const trail = []
    // ID 기반 계층 탐색으로 하위 분류 개수와 깊이에 제한을 두지 않는다.
    for (const id of state.controlPath) {
      const item = currentItems.find(x => x.id === id)
      if (!item?.children) {
        state.controlPath = []
        currentItems = SAMPLE_CONTROLS
        trail.length = 0
        break
      }
      trail.push(item)
      currentItems = item.children
    }

    const heading = node('div', 'game-control-header')
    const back = makeButton('← 뒤로', 'game-control-back', () => {
      if (state.selectedControl) state.selectedControl = null
      else state.controlPath.pop()
      renderPanel()
    })
    const atRoot = trail.length === 0 && !state.selectedControl
    back.hidden = atRoot
    heading.append(back)
    const title = node('div', 'game-control-heading')
    title.append(node('h2', '', state.selectedControl?.label || trail.at(-1)?.label || '컨트롤'))
    title.append(node('p', '', ['컨트롤', ...trail.map(x => x.label), ...(state.selectedControl ? [state.selectedControl.label] : [])].join(' / ')))
    heading.append(title)
    content.append(heading)

    if (state.selectedControl) {
      const detail = node('div', 'game-control-detail')
      detail.append(
        node('p', 'game-detail-title', state.selectedControl.label),
        node('p', 'game-detail-text', current().name + ' · ' + state.selectedControl.label + ' 컨트롤'),
        node('p', 'game-small-note', '실제 작동 기능과 해금 규칙은 이후 설계합니다.'),
      )
      content.append(detail)
      return
    }

    const list = node('div', 'game-sample-list')
    for (const item of currentItems) {
      const expandable = Array.isArray(item.children)
      const row = makeButton('', 'game-choice game-control-choice', () => {
        if (expandable) state.controlPath.push(item.id)
        else state.selectedControl = item
        renderPanel()
        scrollArea.scrollTop = 0
      })
      const label = node('span', 'game-control-label')
      label.append(node('span', 'game-control-folder', expandable ? '▱' : '⌘'), node('span', '', item.label))
      row.append(label, node('span', 'game-muted', expandable ? item.children.length + '  ›' : '›'))
      list.append(row)
    }
    content.append(list)
  }

  function renderPanel() {
    content.replaceChildren()
    if (state.tab === 'missions') renderMissions()
    else if (state.tab === 'transport') renderTransport()
    else renderControl()
  }

  tabs.forEach(button => button.addEventListener('click', () => selectTab(button.dataset.gameTab)))
  showRegion()
  selectTab('region')
  return { show: () => { showRegion(); selectTab('region') } }
}
