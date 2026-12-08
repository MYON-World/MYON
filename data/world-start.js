// GitHub가 관리하는 세계관의 확정된 출발 정보. 유저 개인 진행 상태는 여기에 기록하지 않는다.
export const WORLD_START = Object.freeze({
  seasonId: 'reon-season-1',
  seasonName: '리온',
  subtitle: '세상의 시작과 불안',
  initialPlaceId: 'development-center',
  places: Object.freeze({
    'development-center': Object.freeze({
      id: 'development-center',
      name: '개발센터',
      kind: 'facility',
      regionId: null, // 지역은 스토리 진행 중 발견하기 전까지 확정·공개하지 않는다.
      description: '개발센터에 신입 직원이 출근했다. 오늘부터 첫 업무가 시작된다.',
    }),
  }),
  // 최초에는 이동 경로가 없다. 이후 실제 지역·교통 데이터와 함께 개방한다.
  routes: Object.freeze([]),
  initialRole: '신입',
})
