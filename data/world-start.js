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
      description: '기술과 리온을 개발하는 곳. 개발센터가 속한 지역은 아직 알려지지 않았다.',
    }),
  }),
  initialRole: '신입',
})
