// 마이온 첫 출근은 유저 이름·성별 등록으로 완료된다.
// 도시 핵심 기능 20종은 별도의 카탈로그에서 등장 예정 상태로 관리한다.
export const MISSION_CATALOG = Object.freeze([
  Object.freeze({
    id: 'development-center-first-task',
    placeId: 'development-center',
    title: '낯선 첫 출근',
    description: '이름과 성별을 정하고 마이온의 첫 출근을 시작하자.',
    requiresCompleted: Object.freeze([]),
  }),
])
