// 마이온 상시 연결 규칙
// 1. 이야기 장면을 먼저 구성하고, 그 장면에 맞는 임무명과 조건을 작성한다.
// 2. GitHub의 콘텐츠는 임무·NPC·사건·기술의 고유 ID로 서로 참조한다.
// 3. 과거에 기억한 NPC와 완료한 임무는 수백·수천 개 뒤의 임무에서도 다시 참고할 수 있다.
// 4. 모든 임무가 연결될 필요는 없으며, NPC 기억 여부는 기본 임무 진행을 막지 않는다.
// 5. 콘텐츠 문장과 인물 설정은 세이브에 복제하지 않고, 필요한 상태값만 보존한다.
// 6. 연애는 선택 사항이며 호감도·신뢰도 수치는 사용하지 않는다.
// 7. 관계 선택과 무관하게 기본 목표를 달성할 수 있어야 한다.
// 8. 대화는 한 장면에 1~2문장, 행동을 통한 임무 진행을 우선한다.

const asIds = (value, field) => {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.some(id => typeof id !== 'string' || !id.trim())) {
    throw new Error('임무 연결 규칙 오류: ' + field)
  }
  return value
}

// 실제로 발생한 과거 사실만 되돌려준다. 없었던 인물 관계나 사건을 만들어내지 않는다.
// 연관 정보는 진행을 막는 조건이 아니며, 향후 대화·묘사에 활용한다.
export function getMissionContinuity(state, mission) {
  const links = mission.connections || {}
  const completed = new Set(state.missions.completed.map(item => item.id))
  const remembered = new Set(Object.keys(state.npcs.remembered))
  const events = new Set(state.story.events.map(item => item.id))
  const technologies = new Set(state.discovery.technologies)
  const flags = state.story.flags
  return {
    completedMissionIds: asIds(links.missions, 'connections.missions').filter(id => completed.has(id)),
    rememberedNpcIds: asIds(links.npcs, 'connections.npcs').filter(id => remembered.has(id)),
    occurredEventIds: asIds(links.events, 'connections.events').filter(id => events.has(id)),
    knownTechnologyIds: asIds(links.technologies, 'connections.technologies').filter(id => technologies.has(id)),
    activeFlagIds: asIds(links.flags, 'connections.flags').filter(id => Boolean(flags[id])),
  }
}

// NPC와의 인연은 대화·연출에 영향을 주되, 진행 조건으로 강제하지 않는다.
// 다음 콘텐츠가 언제 열리는지는 임무·사건·기술·스토리 상태로만 결정한다.
export function isMissionUnlocked(state, mission) {
  if (mission.placeId !== state.location.placeId) return false
  const completed = new Set(state.missions.completed.map(item => item.id))
  const events = new Set(state.story.events.map(item => item.id))
  const technologies = new Set(state.discovery.technologies)
  const flagValues = mission.requiresFlagValues || {}
  if (flagValues === null || typeof flagValues !== 'object' || Array.isArray(flagValues)) {
    throw new Error('임무 연결 규칙 오류: requiresFlagValues')
  }
  return asIds(mission.requiresCompleted, 'requiresCompleted').every(id => completed.has(id)) &&
    asIds(mission.requiresEvents, 'requiresEvents').every(id => events.has(id)) &&
    asIds(mission.requiresTechnologies, 'requiresTechnologies').every(id => technologies.has(id)) &&
    asIds(mission.requiresFlags, 'requiresFlags').every(id => Boolean(state.story.flags[id])) &&
    Object.entries(flagValues).every(([id, value]) => state.story.flags[id] === value)
}
