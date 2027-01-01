// Story RION: first entry. NPC identity is assigned locally, the story text stays static.
export const STORY_ENTRY=Object.freeze({
 id:'story-entry',
 title:'새로운 시작',
 stageLabel:'진입',
 intro:'당신은 오늘부터 마이온에서 새로운 삶을 시작합니다.',
 npc:Object.freeze({id:'NPC#1',role:'story-guide',label:'안내 담당'}),
 pending:'이야기를 이어가기 위해 안내 담당 NPC를 생성해 주세요.',
 dialogue:'“어서 오세요. 먼저 당신의 기본 정보를 등록하겠습니다.”'
})
