// 게임 콘텐츠 원본은 GitHub에 관리하고, 유저 세이브에는 진행한 임무 ID만 저장한다.
// 임무는 장면·인물·사건을 먼저 구상한 뒤 이름을 붙인다.
// 후속 임무는 선택적으로 connections: { missions, npcs, events, technologies, flags }를 참조한다.
// 연결은 과거를 기억하기 위한 정보일 뿐, 반드시 해당 인물을 기억해야 하는 진행 조건은 아니다.
// 진행 제한은 requiresCompleted / requiresEvents / requiresTechnologies / requiresFlags로 따로 작성한다.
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
