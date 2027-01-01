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
