// 게임 화면 UI 확인을 위한 예시 데이터. 실제 월드/저장 데이터와 별개다.
export const SAMPLE_WORLD = Object.freeze({
  season: '리온',
  subtitle: '세상의 시작과 불안',
  mode: '샘플 모드',
  regions: [
    {
      id: 'city',
      name: '중앙 시가지',
      story: '인공지능 리온의 첫 공개를 앞두고 시민들의 기대와 불안이 교차하고 있다.',
      image: 'https://images.unsplash.com/photo-1691457558225-b363a2099e2e?auto=format&fit=crop&w=1200&q=78',
      missions: [
        { name: '리온 공개 시연', detail: '새로운 인공지능을 시민들에게 소개하는 현장에 참여한다.' },
        { name: '시민들의 반응', detail: '인공지능을 바라보는 사람들의 다양한 이야기를 듣는다.' },
        { name: '첫 번째 실증 실험', detail: '공공시설에 리온을 도입하기 위한 시험이 시작된다.' },
      ],
    },
    {
      id: 'industrial',
      name: '동부 산업단지',
      story: '기업들은 인공지능 도입을 준비하고, 노동자들은 다가올 변화를 걱정한다.',
      image: 'https://images.unsplash.com/photo-1717386255767-52643970d483?auto=format&fit=crop&w=1200&q=78',
      missions: [
        { name: '생산라인 시험', detail: '산업 현장에서 인공지능 기술을 시험한다.' },
        { name: '현장 의견 수렴', detail: '노동자들과 기술 도입의 영향을 논의한다.' },
        { name: '설비 점검', detail: '새로운 제어 장치를 점검한다.' },
      ],
    },
    {
      id: 'town',
      name: '북부 주거지',
      story: '평범한 동네에 생활형 인공지능이 처음 소개되기 시작했다.',
      image: 'https://images.unsplash.com/photo-1651836173242-7018b32762b7?auto=format&fit=crop&w=1200&q=78',
      missions: [
        { name: '생활 보조 체험', detail: '주민들이 새로운 생활형 리온을 체험한다.' },
        { name: '주민 간담회', detail: '편리함과 안전에 대한 주민들의 의견을 듣는다.' },
        { name: '동네 상점 실험', detail: '가까운 상점에서 리온 활용을 시험한다.' },
      ],
    },
  ],
})
