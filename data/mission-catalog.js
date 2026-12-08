// 이야기 장면을 먼저 만들고 임무를 연결한다. 대화와 탐색 정보는 GitHub에만 둔다.
// 각 임무는 사건·인물의 고유 ID를 통해 이후 수천 개의 임무와 연결할 수 있다.
export const MISSION_CATALOG = Object.freeze([
  Object.freeze({
    id: 'development-center-first-task',
    placeId: 'development-center',
    title: '낯선 첫 출근',
    description: '오늘부터 어떤 일을 하게 될지 알아보자.',
    encounterNpcId: 'npc-000001',
    requiresCompleted: Object.freeze([]),
    dialogue: Object.freeze({
      intro: '개발센터에 첫 출근했다. 어디로 가야 할지 몰라 주변을 살피던 때, 한 직원이 걸음을 멈춘다.',
      greeting: '혹시 오늘 처음 오셨어요? 성함이 어떻게 되세요?',
      opposite: '반가워요. 아직 안내를 못 받으셨나 봐요.',
      same: '아, 그렇군요. 조금 아쉽지만 새 동료라니 반갑네요.',
      replies: Object.freeze(['여기서는 어떤 일을 하나요?', '제가 맡을 업무가 궁금해요.']),
      response: '여기서는 새로운 기술을 개발해요. 처음엔 조금 낯설 수 있어요.',
      offer: '괜찮으시면 제가 개발센터를 안내해 드릴까요?',
      accept: '좋아요! 이쪽으로 오세요.',
      decline: '알겠어요. 그럼 천천히 둘러보세요.',
    }),
  }),
  Object.freeze({
    id: 'development-center-guided-tour',
    placeId: 'development-center',
    title: '개발센터 안내받기',
    description: '함께 걷는 직원에게 개발센터의 일을 알아보자.',
    requiresCompleted: Object.freeze(['development-center-first-task']),
    requiresFlagValues: Object.freeze({ 'first-meeting-choice': 'together' }),
    connections: Object.freeze({
      missions: Object.freeze(['development-center-first-task']),
      npcs: Object.freeze(['npc-000001']),
    }),
    tourSteps: Object.freeze([
      '여기는 기술개발실이에요. 새로운 기술을 연구하는 곳이죠.',
      '저쪽은 시험실이에요. 개발한 기술이 제대로 작동하는지 확인해요.',
      '마지막은 자료실이에요. 이전의 연구 기록도 여기에서 찾아볼 수 있어요.',
    ]),
  }),
  Object.freeze({
    id: 'development-center-self-tour',
    placeId: 'development-center',
    title: '개발센터 둘러보기',
    description: '혼자 개발센터를 살펴보며 어떤 일을 하는지 알아보자.',
    requiresCompleted: Object.freeze(['development-center-first-task']),
    requiresFlagValues: Object.freeze({ 'first-meeting-choice': 'alone' }),
    connections: Object.freeze({
      missions: Object.freeze(['development-center-first-task']),
    }),
    discoveries: Object.freeze([
      '복도 끝 기술개발실에서는 새로운 기술을 연구하고 있다.',
      '그 옆 시험실에서는 완성 전 기술의 작동을 확인하고 있다.',
      '자료실에는 지난 연구 기록이 보관되어 있다.',
    ]),
  }),
])
