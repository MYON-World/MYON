import test from 'node:test'
import assert from 'node:assert/strict'
import {isLiveBoardRefresh,externalPickupMissions} from '../src/game-basic.js'
import {readFile} from 'node:fs/promises'
test('initial, resumed and stale snapshots never animate missed NPC pickups',()=>{
 const old=Array.from({length:6},(_,i)=>({id:'npc:'+i+':123:0'}))
 const next=Array.from({length:6},(_,i)=>({id:'npc:'+i+':124:0'}))
 assert.equal(isLiveBoardRefresh(0,1000),false)
 assert.equal(isLiveBoardRefresh(1000,31000,true),false)
 assert.equal(isLiveBoardRefresh(1000,60000),false)
 assert.equal(isLiveBoardRefresh(2000,1000),false)
 assert.equal(isLiveBoardRefresh(1000,31000),true)
 assert.equal(externalPickupMissions(old,next).length,6)
 // The actual list is the new snapshot, and missed entries are not events.
 assert.deepEqual(isLiveBoardRefresh(1000,31000,true)?externalPickupMissions(old,next):[],[])
})
test('visibility and restored pages invalidate old in-flight board requests',async()=>{
 const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 assert.ok(ui.includes('if(document.hidden){requireBoardSnapshot();return}'))
 assert.ok(ui.includes('generation===boardGeneration'))
 assert.ok(ui.includes('if(event.persisted){requireBoardSnapshot();onVisible()}'))
 assert.ok(ui.includes('boardSnapshotPending.value=false'))
 assert.ok(ui.includes('if(live){'))
 assert.ok(ui.includes('boardSnapshotPending||'))
})
