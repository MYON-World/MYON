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

export const STORY_ZERO=Object.freeze({
 id:'story-zero',stage:0,stageLabel:'스토리0',title:'마이온의 첫걸음',
 dialogue:'“등록이 완료되었습니다. 이제 마이온에서 당신의 새로운 일상을 시작해 보세요.”'
})

export const STORY_ZERO_MISSIONS=Object.freeze({
 id:'story-zero-missions',stage:0,stageLabel:'스토리0',title:'임무판 안내',
 dialogue:'“이제 임무판에서 새로운 일거리를 확인해 보세요.”'
})
