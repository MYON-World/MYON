import test from 'node:test'
import assert from 'node:assert/strict'
import {externalPickupCount} from '../src/game-basic.js'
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
 assert.ok(page.includes('NPC가 임무 {{pickupCount}}건을 수령했습니다.'))
 assert.ok(page.includes('NPC가 해당 임무를 이미 수령했습니다.'))
 assert.ok(page.includes('externalPickupCount(offers.value,data.missions,'))
})
