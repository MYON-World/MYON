import test from 'node:test'
import assert from 'node:assert/strict'
import {createDeviceState,applyDeviceRequest,WORLD_ID,deviceRoster} from '../src/device-game-engine.js'
import {readFile} from 'node:fs/promises'
const call=(s,path,body,now)=>applyDeviceRequest(s,path,body===undefined?{}:{method:'POST',body:JSON.stringify(body)},now)
test('device game registers, accepts and completes independent missions without login or network',()=>{
 const t=1800000000000,s=createDeviceState(123),other=createDeviceState(456)
 assert.equal(call(s,'/api/game-character',undefined,t).character,null)
 const character=call(s,'/api/game-character',{name:'마이온',gender:'male'},t).character
 assert.equal(character.startRegionCode,WORLD_ID);assert.equal(character.residence.areaM2,16)
 call(other,'/api/game-character',{name:'다른 유저',gender:'female'},t)
 call(s,'/api/game-location',{action:'visit',targetId:'bank'},t)
 call(s,'/api/game-bank',{},t)
 const first=call(s,'/api/game-missions',undefined,t).missions[0]
 assert.notEqual(first.id,call(other,'/api/game-missions',undefined,t).missions[0].id)
 const result=call(s,'/api/game-missions/accept',{missionId:first.id,requestId:'request-1'},t).mission
 assert.equal(result.rewardAmount,first.rewardAmount);assert.equal(s.activeMissions.length,1)
 assert.deepEqual(call(s,'/api/game-missions/accept',{missionId:first.id,requestId:'request-1'},t).mission,result)
 assert.equal(call(s,'/api/game-state',undefined,result.endsAtMs).state.completedCount,1)
 assert.equal(call(s,'/api/game-bank',undefined,result.endsAtMs).bankAccount.balanceM,first.rewardAmount)
 assert.equal(call(s,'/api/game-bank',undefined,result.endsAtMs).bankAccount.balanceM,first.rewardAmount)
 assert.equal(other.bankAccount,null)
})
test('facility NPCs are fixed, direct work pauses general tasks and resumes on leaving',()=>{
 const t=1800000000000,s=createDeviceState(123)
 call(s,'/api/game-character',{name:'테스트',gender:'female'},t)
 call(s,'/api/game-location',{action:'visit',targetId:'bank'},t)
 call(s,'/api/game-bank',{},t)
 const m=call(s,'/api/game-missions',undefined,t).missions[0]
 call(s,'/api/game-missions/accept',{missionId:m.id,requestId:'g'},t)
 call(s,'/api/game-bank-work',{action:'enter'},t+100)
 const w=call(s,'/api/game-bank-missions',undefined,t+100).missions[0]
 assert.equal(w.npc.npcId,deviceRoster('bank').find(n=>n.slot===w.npc.slot).npcId)
 call(s,'/api/game-missions/accept',{missionId:w.id,requestId:'b'},t+100)
 assert.equal(s.activeMissions.find(x=>x.id===m.id).pausedAtMs,t+100)
 call(s,'/api/game-bank-work',{action:'leave'},t+200)
 assert.equal(s.activeMissions.find(x=>x.id===m.id).pausedAtMs,null)
 assert.equal(s.activeMissions.find(x=>x.id===w.id).pausedAtMs,t+200)
})
test('device rent contract and monthly settlement preserve agreed terms',()=>{
 const t=Date.parse('2027-01-31T15:00:00+09:00'),s=createDeviceState(123)
 call(s,'/api/game-character',{name:'테스트',gender:'female'},t)
 call(s,'/api/game-location',{targetId:'bank'},t);call(s,'/api/game-bank',{},t)
 s.bankAccount.balanceM=10000
 call(s,'/api/game-location',{targetId:'property'},t)
 const terms={listingId:'sample-housing-004',signature:'테스트',areaM2:20,depositM:3000,rentM:100}
 const r=call(s,'/api/game-property-lease',terms,t);assert.equal(r.bankAccount.balanceM,6900);assert.equal(r.character.residence.areaM2,20)
 assert.equal(call(s,'/api/game-property-lease',terms,t).bankAccount.balanceM,6900)
 assert.equal(call(s,'/api/game-bank',undefined,r.lease.nextDueAtMs).bankAccount.balanceM,6800)
})
test('live app has no Google login, cloud service URL or schedule synchronization controls',async()=>{
 const app=await readFile(new URL('../src/App.vue',import.meta.url),'utf8');const sch=await readFile(new URL('../src/components/ScheduleBoard.vue',import.meta.url),'utf8')
 assert.ok(app.includes(':api="deviceGameApi"'));assert.doesNotMatch(app,/accounts\.google\.com|workers\.dev|\/api\/auth\/google/);assert.doesNotMatch(sch,/syncClick|\/api\/schedule-sync|syncApi/)
})

test('first story NPC can be uniquely assigned before character creation and persists without affecting any other device',()=>{
 const now=1800000000000,s=createDeviceState(123),other=createDeviceState(456)
 delete s.npcAssignments // legacy save migration
 assert.equal(call(s,'/api/game-npcs?role=story-guide',undefined,now).npc,null)
 const body={role:'story-guide',name:'김서윤',gender:'female'}
 const assigned=call(s,'/api/game-npcs',body,now).npc
 assert.deepEqual(assigned,{id:'NPC#1',role:'story-guide',name:'김서윤',gender:'female'})
 assert.deepEqual(call(s,'/api/game-npcs',body,now).npc,assigned)
 assert.deepEqual(call(s,'/api/game-npcs?role=story-guide',undefined,now).npc,assigned)
 assert.throws(()=>call(s,'/api/game-npcs',{...body,name:'김지민'},now),{code:'NPC_ASSIGNED'})
 assert.throws(()=>call(other,'/api/game-npcs',{...body,name:'이상한이름'},now),{code:'INVALID_NPC'})
 assert.equal(call(other,'/api/game-npcs?role=story-guide',undefined,now).npc,null)
 assert.equal(s.character,null)
})

test('RION zero progresses only after NPC assignment and player registration and is device-local',()=>{
 const now=1800000000000,s=createDeviceState(123),other=createDeviceState(456),body={id:'story-zero'}
 delete s.storyProgress
 assert.deepEqual(call(s,'/api/game-story',undefined,now),{available:false,completed:false})
 assert.throws(()=>call(s,'/api/game-story',body,now),{code:'STORY_ENTRY_REQUIRED'})
 call(s,'/api/game-npcs',{role:'story-guide',name:'김서윤',gender:'female'},now)
 assert.throws(()=>call(s,'/api/game-story',body,now),{code:'STORY_ENTRY_REQUIRED'})
 call(s,'/api/game-character',{name:'테스트',gender:'male'},now)
 assert.equal(call(s,'/api/game-character',undefined,now).storyZeroCompleted,false)
 assert.deepEqual(call(s,'/api/game-story',body,now),{available:true,completed:true})
 assert.equal(call(s,'/api/game-character',undefined,now).storyZeroCompleted,true)
 call(s,'/api/game-story',body,now+5000);assert.equal(s.storyProgress['story-zero'],now)
 assert.equal(call(other,'/api/game-character',undefined,now).storyZeroCompleted,false)
})

test('Story0 mission board is a separate, sequential, idempotent unlock',()=>{
 const now=1800000000000,s=createDeviceState(456),first={id:'story-zero'},second={id:'story-zero-missions'}
 call(s,'/api/game-npcs',{role:'story-guide',name:'김서윤',gender:'female'},now)
 call(s,'/api/game-character',{name:'테스트',gender:'male'},now)
 assert.throws(()=>call(s,'/api/game-story',second,now),{code:'STORY_PREVIOUS_REQUIRED'})
 call(s,'/api/game-story',first,now)
 assert.equal(call(s,'/api/game-character',undefined,now).storyZeroCompleted,true)
 assert.equal(call(s,'/api/game-character',undefined,now).storyZeroMissionCompleted,false)
 assert.deepEqual(call(s,'/api/game-story?id=story-zero-missions',undefined,now),{available:true,completed:false})
 assert.deepEqual(call(s,'/api/game-story',second,now+1000),{available:true,completed:true})
 assert.equal(call(s,'/api/game-character',undefined,now).storyZeroMissionCompleted,true)
 call(s,'/api/game-story',second,now+2000);assert.equal(s.storyProgress[second.id],now+1000)
})
