import test from 'node:test'
import assert from 'node:assert/strict'
import {createDeviceState,applyDeviceRequest} from '../src/device-game-engine.js'
const now=Date.UTC(2027,0,1)
const read=(s,t=now)=>applyDeviceRequest(s,'/api/game-simple/state',{},t)
const accept=(s,id,t=now)=>applyDeviceRequest(s,'/api/game-simple/accept',{method:'POST',body:JSON.stringify({missionId:id,requestId:'req-'+id})},t)
test('fresh device enters rotating board directly without character, NPC or bank setup',()=>{
 const s=createDeviceState(42),data=read(s)
 assert.equal(s.character,null);assert.equal(data.balanceM,0);assert.equal(data.missions.length,5)
 const offer=data.missions[0];const {mission}=accept(s,offer.id)
 assert.equal(mission.rewardAmount,offer.rewardAmount);assert.equal(read(s).state.activeMissions.length,1)
 const end=mission.endsAtMs,done=read(s,end)
 assert.equal(done.balanceM,offer.rewardAmount);assert.equal(done.state.completedCount,1)
 assert.equal(read(s,end+1).balanceM,offer.rewardAmount)
 assert.ok(read(s,end+1).missions.every(m=>m.id!==offer.id))
})
test('simple board continues after the old field goal and preserves prior state',()=>{
 const s=createDeviceState(23);s.character={name:'기존 유저',gender:'male'};s.bankAccount={balanceM:300,openedAtMs:0}
 const offer=read(s).missions[0];s.fieldCounts[offer.fieldId]=100
 const {mission}=accept(s,offer.id)
 const done=read(s,mission.endsAtMs)
 assert.equal(s.character.name,'기존 유저');assert.equal(done.balanceM,300+offer.rewardAmount);assert.equal(s.fieldCounts[offer.fieldId],101)
})

test('paid slot expansion is immediate, repeatable, and rejects stale or unaffordable purchases',()=>{
 const s=createDeviceState(18)
 const expand=expectedLimit=>applyDeviceRequest(s,'/api/game-simple/expand',{method:'POST',body:JSON.stringify({expectedLimit})},now)
 assert.equal(read(s).nextExpansion.cost,5000)
 assert.throws(()=>expand(1),/부족/)
 s.bankAccount.balanceM=15000
 assert.equal(expand(1).missionLimit,2)
 assert.equal(read(s).balanceM,10000)
 assert.equal(read(s).nextExpansion.cost,10000)
 assert.throws(()=>expand(1),/다시 확인/)
 assert.equal(read(s).balanceM,10000)
 assert.equal(expand(2).missionLimit,3)
 assert.equal(read(s).balanceM,0)
 const offers=read(s).missions
 accept(s,offers[0].id);accept(s,offers[1].id);accept(s,offers[2].id)
 assert.equal(read(s).state.activeMissions.length,3)
 assert.throws(()=>accept(s,offers[3].id),/한도/)
})

test('reward upgrades spend large amounts once and only increase subsequently accepted rewards',()=>{
 const s=createDeviceState(81);read(s);s.bankAccount.balanceM=300000
 const before=read(s),offer=before.missions[0];assert.equal(before.rewardPercent,100)
 const {mission}=accept(s,offer.id)
 const buy=expectedLevel=>applyDeviceRequest(s,'/api/game-simple/reward',{method:'POST',body:JSON.stringify({expectedLevel})},now)
 assert.equal(buy(0).rewardPercent,101);assert.equal(read(s).balanceM,200000)
 assert.throws(()=>buy(0),/다시 확인/)
 const data=read(s);assert.equal(data.nextReward.cost,200000)
 assert.equal(data.state.activeMissions[0].rewardAmount,mission.rewardAmount)
 const newer=data.missions.find(m=>m.id===before.missions[1].id)
 assert.equal(newer.rewardAmount,Math.floor(before.missions[1].rewardAmount*1.01))
 assert.equal(buy(1).rewardPercent,102);assert.equal(read(s).balanceM,0)
 assert.throws(()=>buy(2),/부족/)
 assert.equal(read(s,mission.endsAtMs).balanceM,mission.rewardAmount)
 const newOffer=read(s,mission.endsAtMs).missions[0]
 assert.equal(accept(s,newOffer.id,mission.endsAtMs).mission.rewardAmount,newOffer.rewardAmount)
})

test('live mission refresh retains available button appearance and displays transient NPC pickup cards',async()=>{
 const {readFile}=await import('node:fs/promises');const vue=await readFile(new URL('../src/components/MissionBoard.vue',import.meta.url),'utf8')
 assert.match(vue,/overlayPickupCards\(offers.value,pickups.value\).sort/)
 assert.match(vue,/externalPickupMissions\(snapshot.value.missions,data.missions,ownIds\)/)
 assert.match(vue,/:key="missionSlot\(mission\)"/)
 assert.match(vue,/NPC 수령/)
 assert.doesNotMatch(vue,/:disabled="!snapshot\|\|busy/)
 assert.match(vue,/filter\(Boolean\).join\(' '\)\|\|'0초'/)
})
