import test from 'node:test'
import assert from 'node:assert/strict'
import {externalPickupCount,externalPickupMissions,overlayPickupCards} from '../src/game-basic.js'
import {readFile} from 'node:fs/promises'
const missions=(...ids)=>ids.map(id=>({id}))
test('both NPC and other-user removals are counted without assigning identity',()=>{
 assert.equal(externalPickupCount(missions('a','b','c'),missions('d','e','c')),2)
 assert.equal(externalPickupCount(missions('a','b','c'),missions('d','e','c'),['a']),1)
 assert.equal(externalPickupCount(missions('a','b'),missions('c','b'),['a']),0)
 assert.equal(externalPickupCount([],missions('a','b')),0)
 assert.equal(externalPickupCount(missions('a','b'),missions('b','a')),0)
})
test('unified pickup notice is rendered without a recipient identity',async()=>{
 const page=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 assert.ok(page.includes('class="npc-picked-label" role="status">NPC 수령'))
 assert.ok(page.includes('NPC가 해당 임무를 이미 수령했습니다.'))
 assert.ok(page.includes('externalPickupMissions(offers.value,data.missions,'))
})

test('old card holds its own slot until five-second display expires',()=>{
 const before=missions('npc:0:10:0','npc:1:10:0','npc:2:10:0')
 const next=missions('npc:0:11:0','npc:1:10:1','npc:2:10:0')
 const picked=externalPickupMissions(before,next)
 const displayed=overlayPickupCards(next,picked)
 assert.equal(displayed.length,3)
 assert.deepEqual(displayed.map(m=>m.id),before.map(m=>m.id))
 assert.deepEqual(displayed.map(m=>!!m.npcPicked),[true,true,false])
 assert.deepEqual(overlayPickupCards(next,[]),next)
 const own=externalPickupMissions(before,next,[before[0].id])
 assert.deepEqual(overlayPickupCards(next,own).map(m=>m.id),[next[0].id,before[1].id,before[2].id])
})
