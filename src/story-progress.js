// Temporary in-memory story preview.
export const stages = [
  { message: '안녕, 나는 리온이야. 오늘 장터가 옮겨졌다는데, 안내에는 아직 옛 장소가 나와. 나랑 같이 확인해 볼래?', action: '좋아, 어디로 옮겼는지 알아보자' },
  { message: '상인에게 장터가 어디로 옮겨졌는지 확인해 보자.', action: '상인에게 위치 확인' },
  { message: '새로운 장터 위치를 확인했어. 이제 안내를 수정하자.', action: '장터 안내 수정' },
  { message: '이제 주민들이 장터를 제대로 찾아갈 수 있겠어.', action: null }
]
export function normalizeStage(value) {
  return Number.isInteger(value) && value >= 0 && value < stages.length ? value : 0
}
export function nextStage(stage) {
  return Math.min(normalizeStage(stage) + 1, stages.length - 1)
}
export const wikiEntries = [
  { id: 'myon', category: '세계관', title: '마이온', unlock: 0, text: '주민들의 일상이 이어지는 행성.' },
  { id: 'rion', category: '리온', title: '리온', unlock: 0, text: '마이온에 등장한 인공지능. 유저와 함께 생활 속 정보를 확인한다.' },
  { id: 'market', category: '장소', title: '동네 장터', unlock: 1, text: '주민들이 이용하는 장터. 이전 장소가 안내에 남아 있다.', completedText: '주민들이 이용하는 장터. 상인에게 새 장소를 확인하여 안내를 바로잡았다.' },
  { id: 'information', category: '분야', title: '정보', unlock: 1, text: '생활 속 정보를 확인하고 올바르게 전달하는 분야.' }
]
export function availableWiki(stage) {
  const current = normalizeStage(stage)
  return wikiEntries.filter(entry => entry.unlock <= current).map(entry => ({
    ...entry, text: current === 3 && entry.completedText ? entry.completedText : entry.text
  }))
}

export const linkedMissions = [
  { id: 'sign', title: '기존 장터 안내판 확인', desc: '이전 장소에 남아 있는 안내를 확인한다.' },
  { id: 'shops', title: '주변 상점 정보 확인', desc: '장터 이전에 따라 달라진 정보를 확인한다.' },
  { id: 'residents', title: '주민에게 새 장터 안내', desc: '확인된 장터 위치를 주민에게 전달한다.' }
]
export function acceptLinked(stage, state, id) {
  if (stage !== 3 || state.active !== null || state.done.includes(id) || !linkedMissions.some(m => m.id === id)) return state
  return { ...state, active: id }
}
export function finishLinked(state, id) {
  if (state.active !== id || !linkedMissions.some(m => m.id === id) || state.done.includes(id)) return state
  return { active: null, done: [...state.done, id] }
}
