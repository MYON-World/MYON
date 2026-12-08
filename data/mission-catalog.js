// 게임 콘텐츠 원본은 GitHub에 관리하고, 유저 세이브에는 진행한 임무 ID만 저장한다.
export const MISSION_CATALOG = Object.freeze([
  Object.freeze({
    id: 'development-center-first-task',
    placeId: 'development-center',
    title: '어떤 일을 하는지 확인하기',
    resultText: '개발센터에서는 새로운 기술을 개발한다.',
    encounterNpcId: 'npc-000001',
    requiresCompleted: Object.freeze([]),
    dialogue: Object.freeze({
      intro: '업무를 알아보던 중 한 직원이 다가와 말을 건다.',
      greeting: '신입이시죠? 이름이 어떻게 되세요?',
      opposite: '반가워요. 왠지 더 친해지고 싶네요.',
      same: '아, 그렇군요. 조금 아쉽네요. 그래도 잘 부탁드려요.',
      replies: Object.freeze(['여기서는 어떤 일을 하나요?', '제가 맡을 업무가 궁금해요.']),
      response: '개발센터에서는 새로운 기술을 개발해요.',
    }),
  }),
])
