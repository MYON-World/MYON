import { WORLD_START } from '../data/world-start.js'
import { MISSION_CATALOG } from '../data/mission-catalog.js'
import { NPC_NAME_BANKS } from '../data/npc-names.js'

export const GAME_TABS = Object.freeze(['region', 'missions', 'transport', 'control'])
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const copy = value => structuredClone(value)

export function createInitialWorldState() {
  return {
    player: { role: WORLD_START.initialRole, workplaceId: WORLD_START.initialPlaceId },
    location: { placeId: WORLD_START.initialPlaceId, regionId: null },
    discovery: { places: [WORLD_START.initialPlaceId], regions: [] },
    story: { seasonId: WORLD_START.seasonId, events: [], flags: {} },
    missions: { active: [], completed: [] },
    npcs: { encounters: {} },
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
    typeof state.player.workplaceId === 'string', '유저 신분')
  assert(isObject(state.location) && typeof state.location.placeId === 'string' &&
    (state.location.regionId === null || typeof state.location.regionId === 'string'), '현재 위치')
  assert(isObject(state.discovery) && ids(state.discovery.places) &&
    ids(state.discovery.regions), '발견 기록')
  assert(isObject(state.story) && typeof state.story.seasonId === 'string' &&
    records(state.story.events) && isObject(state.story.flags), '스토리 기록')
  assert(isObject(state.missions) && records(state.missions.active) &&
    records(state.missions.completed), '임무 진행')
  assert(isObject(state.npcs) && isObject(state.npcs.encounters) &&
    Object.entries(state.npcs.encounters).every(([id, npc]) =>
      /^npc-[0-9]{6,}$/.test(id) && isObject(npc) &&
      Number.isInteger(npc.seed) && npc.seed >= 0 && npc.seed <= 0xFFFFFFFF &&
      Number.isInteger(npc.nameVersion) &&
      Object.prototype.hasOwnProperty.call(NPC_NAME_BANKS, npc.nameVersion)), 'NPC 발견 기록')
  assert(isObject(state.travel) && (state.travel.active === null ||
    isObject(state.travel.active)) && records(state.travel.history), '이동 기록')
  assert(isObject(state.ui) && GAME_TABS.includes(state.ui.tab) &&
    ids(state.ui.controlPath) &&
    (state.ui.selectedControlId === null || typeof state.ui.selectedControlId === 'string'), '화면 상태')
  return state
}

export function hydrateWorldState(existing) {
  const result = fillMissing(createInitialWorldState(), existing)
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
    case 'npc/encounter': {
      const id = nonEmpty(action.id, 'NPC ID')
      assert(/^npc-[0-9]{6,}$/.test(id), 'NPC 식별자')
      if (!next.npcs.encounters[id]) {
        assert(Number.isInteger(action.seed) && action.seed >= 0 &&
          action.seed <= 0xFFFFFFFF, 'NPC 생성값')
        assert(Number.isInteger(action.nameVersion) &&
          Object.prototype.hasOwnProperty.call(NPC_NAME_BANKS, action.nameVersion),
          'NPC 이름 조합 버전')
        next.npcs.encounters[id] = { seed: action.seed, nameVersion: action.nameVersion }
      }
      break
    }
    case 'mission/finish': {
      const id = nonEmpty(action.id, '완료 임무 ID')
      const mission = MISSION_CATALOG.find(item => item.id === id)
      assert(mission && mission.placeId === next.location.placeId, '현재 장소에서 수행할 수 없는 임무입니다')
      assert(!mission.encounterNpcId || next.npcs.encounters[mission.encounterNpcId],
        '임무 도중 만나는 인물을 먼저 확인해야 합니다')
      if (!next.missions.completed.some(item => item.id === id)) {
        next.missions.completed.push({ id, completedAt: action.completedAt || new Date().toISOString() })
      }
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
