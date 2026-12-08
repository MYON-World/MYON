// 시즌 1 · 리온: 모든 임무가 공통으로 지키는 연출·관계 기본 규칙.
// 관계는 동료·친구·연애가 가능하되, 연애는 선택 콘텐츠로만 제공한다.
export const SEASON_RULES = Object.freeze({
  dialogue: Object.freeze({
    sentencesPerBeat: 2, // 장면당 1~2문장, 이전 대사는 반복 표시하지 않음
    flow: 'action-first', // 평소에는 행동으로 진행, 중요한 장면에서만 짧은 대화
  }),
  relationships: Object.freeze({
    romanceOptional: true,
    numericScores: false, // 호감도·신뢰도 수치 대신 함께한 장면 ID를 기록
    romanceRequiredForCoreMissions: false,
    bondsAreNotPermanent: true, // 친구·아군·적의 관계는 후속 사건에 따라 바뀔 수 있음
    villainRolePredetermined: false,
  }),
})
