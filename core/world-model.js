import { WORLD_START } from '../data/world-start.js'
import { MISSION_CATALOG } from '../data/mission-catalog.js'
import { NPC_NAME_BANKS } from '../data/npc-names.js'
import { isMissionUnlocked } from './continuity.js'
import { composeNpcIdentity } from './npc-name.js'

export const GAME_TABS = Object.freeze(['region', 'missions', 'transport', 'control'])

export function getAvailableMissions(state) {
  return MISSION_CATALOG.filter(mission => isMissionUnlocked(state, mission))
}
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const copy = value => structuredClone(value)

export function createInitialWorldState() {
  return {
    player: { role: WORLD_START.initialRole, workplaceId: WORLD_START.initialPlaceId, name: null, gender: null },
    location: { placeId: WORLD_START.initialPlaceId, regionId: null },
    discovery: { places: [WORLD_START.initialPlaceId], regions: [], technologies: [] },
    story: { seasonId: WORLD_START.seasonId, events: [], flags: {} },
    missions: { active: [], completed: [] },
    // encounters는 이전 버전 세이브 호환 전용. 새 엑스트라는 기억하기 전까지 저장하지 않는다.
    npcs: { encounters: {}, remembered: {}, hidden: {}, relations: {} },
    travel: { active: null, history: [] },
    ui: { tab: 'region', controlPath: [], selectedControlId: null },
  }
}

// 기존 저장 필드는 그대로 보존하고, 새로 추가된 필드만 채운다.
// 알 수 없는 과거 데이터도 삭제하지 않으며 잘못된 필드 타입은 차단한다.
function fillMissing(defaults, existing) {
  if (existing === undefined) return copy(defaults)
  if (Array.isArray(defaults)) {
    if (!Array.isArray(existing)) throw new Error('기존 저장 배열의 형식이 올바르지 않습니다.')
    return copy(existing)
  }
  if (isObject(defaults)) {
    if (!isObject(existing)) throw new Error('기존 저장 객체의 형식이 올바르지 않습니다.')
    const result = copy(existing)
    for (const [key, value] of Object.entries(defaults)) {
      result[key] = fillMissing(value, existing[key])
    }
    return result
  }
  return copy(existing)
}

const assert = (condition, reason) => {
  if (!condition) throw new Error('유저 세이브 형식 오류: ' + reason)
}
const ids = arr => Array.isArray(arr) && arr.every(v => typeof v === 'string' && v.length > 0)
const records = arr => Array.isArray(arr) && arr.every(isObject)

export function validateWorldState(state) {
  assert(isObject(state), '전체 상태')
  assert(isObject(state.player) && typeof state.player.role === 'string' &&
    typeof state.player.workplaceId === 'string' &&
    (state.player.name === null || (typeof state.player.name === 'string' &&
      [...state.player.name].length >= 1 && [...state.player.name].length <= 20)) &&
    (state.player.gender === null || ['남성', '여성'].includes(state.player.gender)) &&
    ((state.player.name === null) === (state.player.gender === null)), '유저 신분')
  assert(isObject(state.location) && typeof state.location.placeId === 'string' &&
    (state.location.regionId === null || typeof state.location.regionId === 'string'), '현재 위치')
  assert(isObject(state.discovery) && ids(state.discovery.places) &&
    ids(state.discovery.regions) && ids(state.discovery.technologies), '발견 기록')
  assert(isObject(state.story) && typeof state.story.seasonId === 'string' &&
    records(state.story.events) && isObject(state.story.flags), '스토리 기록')
  assert(isObject(state.missions) && records(state.missions.active) &&
    records(state.missions.completed), '임무 진행')
  const validNpcRecord = ([id, npc]) =>
    /^npc-[0-9]{6,}$/.test(id) && isObject(npc) &&
    Number.isInteger(npc.seed) && npc.seed >= 0 && npc.seed <= 0xFFFFFFFF &&
    Number.isInteger(npc.nameVersion) &&
    Object.prototype.hasOwnProperty.call(NPC_NAME_BANKS, npc.nameVersion)
  assert(isObject(state.npcs) && isObject(state.npcs.encounters) &&
    isObject(state.npcs.remembered) && isObject(state.npcs.hidden) &&
    isObject(state.npcs.relations) &&
    Object.entries(state.npcs.encounters).every(validNpcRecord) &&
    Object.entries(state.npcs.remembered).every(validNpcRecord) &&
    Object.entries(state.npcs.hidden).every(validNpcRecord) &&
    Object.entries(state.npcs.relations).every(([id, relation]) =>
      /^npc-[0-9]{6,}$/.test(id) && isObject(relation) &&
      ['friend', 'interest'].includes(relation.bond) &&
      ids(relation.moments)), 'NPC 관계 기록')
  assert(isObject(state.travel) && (state.travel.active === null ||
    isObject(state.travel.active)) && records(state.travel.history), '이동 기록')
  assert(isObject(state.ui) && GAME_TABS.includes(state.ui.tab) &&
    ids(state.ui.controlPath) &&
    (state.ui.selectedControlId === null || typeof state.ui.selectedControlId === 'string'), '화면 상태')
  return state
}

export function hydrateWorldState(existing) {
  const result = fillMissing(createInitialWorldState(), existing)
  // 이전 저장본의 호감·신뢰 점수를 지우고, 동일한 동행 기록을 장면 ID로 승계한다.
  // NPC 정체성과 완료 임무, 첫 만남 선택은 그대로 보존한다.
  for (const [id, relation] of Object.entries(result.npcs.relations)) {
    if (!Array.isArray(relation.moments)) {
      relation.moments = ['first-meeting']
      if (id === 'npc-000001' && result.story.flags['first-meeting-choice'] === 'together') {
        const progress = result.story.flags['first-tour-step'] || 0
        for (let step = 1; step <= Math.min(3, progress); step++) {
          relation.moments.push('guided-tour-' + step)
        }
      }
    }
    delete relation.affinity
    delete relation.trust
  }
  return validateWorldState(result)
}

const nonEmpty = (value, name) => {
  assert(typeof value === 'string' && value.trim().length > 0, name)
  return value
}

// 향후 콘텐츠가 발생시키는 이벤트를 원자적으로 기록하기 위한 공통 상태 전이.
// 모든 사건은 고유 id로 중복 처리하지 않고, 임무 수락 시 규칙과 내용을 고정한다.
export function reduceWorldState(current, action) {
  const next = hydrateWorldState(current)
  assert(isObject(action), '변경 이벤트')
  switch (action.type) {
    case 'ui/tab':
      assert(GAME_TABS.includes(action.tab), '메뉴 선택')
      next.ui.tab = action.tab
      break
    case 'ui/control-path':
      assert(ids(action.path), '컨트롤 경로')
      next.ui.controlPath = [...action.path]
      next.ui.selectedControlId = null
      break
    case 'ui/control-detail':
      assert(action.id === null || typeof action.id === 'string', '컨트롤 상세')
      next.ui.selectedControlId = action.id
      break
    case 'world/discover-place': {
      const id = nonEmpty(action.id, '시설 발견')
      if (!next.discovery.places.includes(id)) next.discovery.places.push(id)
      break
    }
    case 'world/discover-region': {
      const id = nonEmpty(action.id, '지역 발견')
      if (!next.discovery.regions.includes(id)) next.discovery.regions.push(id)
      break
    }
    case 'world/discover-technology': {
      const id = nonEmpty(action.id, '기술 발견')
      if (!next.discovery.technologies.includes(id)) next.discovery.technologies.push(id)
      break
    }
    case 'story/event': {
      const id = nonEmpty(action.id, '스토리 사건')
      if (!next.story.events.some(event => event.id === id)) {
        next.story.events.push({ id, occurredAt: action.occurredAt || new Date().toISOString(),
          ruleRevision: action.ruleRevision || '', data: copy(action.data || {}) })
      }
      break
    }
    case 'mission/accept': {
      const id = nonEmpty(action.id, '임무 ID')
      const title = nonEmpty(action.title, '임무 이름')
      const ruleRevision = nonEmpty(action.ruleRevision, '임무 적용 버전')
      if (!next.missions.active.some(m => m.id === id) &&
          !next.missions.completed.some(m => m.id === id)) {
        next.missions.active.push({ id, title, ruleRevision,
          snapshot: copy(action.snapshot || {}), acceptedAt: action.acceptedAt || new Date().toISOString() })
      }
      break
    }
    case 'player/set-identity': {
      assert(next.player.name === null && next.player.gender === null, '유저 정보는 이미 설정되었습니다')
      const name = nonEmpty(action.name, '유저 이름').trim()
      assert([...name].length <= 20, '유저 이름 길이')
      assert(['남성', '여성'].includes(action.gender), '유저 성별')
      next.player.name = name
      next.player.gender = action.gender
      break
    }
    case 'npc/remember': {
      const id = nonEmpty(action.id, 'NPC ID')
      assert(/^npc-[0-9]{6,}$/.test(id), 'NPC 식별자')
      if (!next.npcs.remembered[id]) {
        // 이미 저장된 과거 첫 NPC가 있다면 그 인물을 우선 유지한다.
        const source = next.npcs.encounters[id] || action
        assert(Number.isInteger(source.seed) && source.seed >= 0 &&
          source.seed <= 0xFFFFFFFF, 'NPC 생성값')
        assert(Number.isInteger(source.nameVersion) &&
          Object.prototype.hasOwnProperty.call(NPC_NAME_BANKS, source.nameVersion),
          'NPC 이름 조합 버전')
        next.npcs.remembered[id] = { seed: source.seed, nameVersion: source.nameVersion }
      }
      // 구버전 자동 저장 기록은 유저가 기억하기를 선택한 시점에 이전한다.
      delete next.npcs.encounters[id]
      break
    }
    case 'npc/dismiss-legacy': {
      // 새 엑스트라는 애초에 저장하지 않는다. 과거 저장본만 명시적으로 정리한다.
      const id = nonEmpty(action.id, 'NPC ID')
      assert(/^npc-[0-9]{6,}$/.test(id), 'NPC 식별자')
      delete next.npcs.encounters[id]
      break
    }
    case 'first/decide': {
      // 첫 NPC는 유저가 거절해도 훗날 다시 만날 수 있도록 비공개로 보존한다.
      // 이 기록은 악역 확정이 아닌 미해결 인연이다.
      assert(next.location.placeId === 'development-center', '첫 만남 장소')
      assert(next.player.name && next.player.gender, '유저 자기소개가 필요합니다')
      assert(!next.story.flags['first-meeting-choice'], '첫 만남은 이미 결정되었습니다')
      assert(['together', 'alone'].includes(action.choice), '첫 만남 선택')
      const id = 'npc-000001'
      const source = next.npcs.remembered[id] || next.npcs.encounters[id] || action
      assert(Number.isInteger(source.seed) && source.seed >= 0 &&
        source.seed <= 0xFFFFFFFF && Number.isInteger(source.nameVersion) &&
        Object.prototype.hasOwnProperty.call(NPC_NAME_BANKS, source.nameVersion),
      '첫 NPC 생성 정보')
      const identity = composeNpcIdentity(id, source.seed, source.nameVersion)
      const saved = { seed: source.seed, nameVersion: source.nameVersion }
      if (action.choice === 'together') {
        next.npcs.remembered[id] = saved
        delete next.npcs.hidden[id]
        if (!next.npcs.relations[id]) {
          next.npcs.relations[id] = {
            // interest는 NPC의 첫 호기심일 뿐, 유저의 연애 선택이 아니다.
            bond: identity.gender === next.player.gender ? 'friend' : 'interest',
            moments: ['first-meeting'],
          }
        }
      } else if (!next.npcs.remembered[id]) {
        next.npcs.hidden[id] = saved
      }
      delete next.npcs.encounters[id]
      next.story.flags['first-meeting-choice'] = action.choice
      if (!next.missions.completed.some(item => item.id === 'development-center-first-task')) {
        next.missions.completed.push({
          id: 'development-center-first-task', completedAt: action.completedAt || new Date().toISOString(),
        })
      }
      break
    }
    case 'first/tour-step': {
      assert(next.story.flags['first-meeting-choice'] === 'together',
        '동행 중인 인물이 없습니다')
      assert(next.missions.completed.some(item => item.id === 'development-center-first-task'),
        '첫 만남이 완료되지 않았습니다')
      assert(!next.missions.completed.some(item => item.id === 'development-center-guided-tour'),
        '이미 완료한 안내 임무입니다')
      const mission = MISSION_CATALOG.find(item => item.id === 'development-center-guided-tour')
      const limit = mission.tourSteps.length
      const currentStep = next.story.flags['first-tour-step'] || 0
      assert(Number.isInteger(action.step) && action.step >= 1 && action.step <= limit,
        '안내 진행 단계')
      if (action.step <= currentStep) break // 중복 클릭으로 관계 장면이 중복 기록되지 않는다.
      assert(action.step === currentStep + 1, '안내 순서가 올바르지 않습니다')
      const id = 'npc-000001'
      const relation = next.npcs.relations[id]
      assert(Boolean(next.npcs.remembered[id]) && relation, '동행 NPC 관계 정보')
      next.story.flags['first-tour-step'] = action.step
      const momentId = 'guided-tour-' + action.step
      if (!relation.moments.includes(momentId)) relation.moments.push(momentId)
      break
    }
    case 'mission/finish': {
      const id = nonEmpty(action.id, '완료 임무 ID')
      const mission = MISSION_CATALOG.find(item => item.id === id)
      assert(mission && mission.placeId === next.location.placeId, '현재 장소에서 수행할 수 없는 임무입니다')
      assert(isMissionUnlocked(next, mission), '이전 임무 또는 진행 조건이 완료되지 않았습니다')
      assert(!mission.encounterNpcId || (next.player.name && next.player.gender),
        '첫 만남에서 유저 정보를 설정해야 합니다')
      if (id === 'development-center-first-task') {
        assert(Boolean(next.story.flags['first-meeting-choice']), '첫 NPC와의 선택을 마쳐야 합니다')
      }
      if (id === 'development-center-guided-tour') {
        assert(next.story.flags['first-tour-step'] === mission.tourSteps.length,
          '개발센터 안내가 끝나지 않았습니다')
      }
      if (!next.missions.completed.some(item => item.id === id)) {
        next.missions.completed.push({ id, completedAt: action.completedAt || new Date().toISOString() })
      }
      // 기억하지 않은 구버전 엑스트라의 자동 저장 정보는 완료와 함께 정리한다.
      if (mission.encounterNpcId) delete next.npcs.encounters[mission.encounterNpcId]
      break
    }
    case 'mission/complete': {
      const id = nonEmpty(action.id, '완료 임무 ID')
      const index = next.missions.active.findIndex(m => m.id === id)
      assert(index >= 0, '진행 중인 임무가 아닙니다')
      const [mission] = next.missions.active.splice(index, 1)
      next.missions.completed.push({ ...mission, completedAt: action.completedAt || new Date().toISOString() })
      break
    }
    case 'travel/start': {
      nonEmpty(action.destinationId, '목적지')
      assert(next.travel.active === null, '이미 이동 중입니다')
      assert(next.discovery.places.includes(action.destinationId), '발견되지 않은 목적지')
      assert(WORLD_START.routes.some(route =>
        route.from === next.location.placeId && route.to === action.destinationId),
      '현재 이동 가능한 경로가 없습니다')
      next.travel.active = { destinationId: action.destinationId,
        vehicle: nonEmpty(action.vehicle, '교통수단'), missionId: action.missionId || null,
        ruleRevision: nonEmpty(action.ruleRevision, '이동 버전'),
        startedAt: action.startedAt || new Date().toISOString() }
      break
    }
    case 'travel/arrive': {
      assert(next.travel.active !== null, '진행 중인 이동이 없습니다')
      const movement = next.travel.active
      next.location.placeId = movement.destinationId
      next.travel.history.push({ ...movement, arrivedAt: action.arrivedAt || new Date().toISOString() })
      next.travel.active = null
      break
    }
    default:
      throw new Error('알 수 없는 유저 상태 변경: ' + String(action.type))
  }
  return validateWorldState(next)
}
