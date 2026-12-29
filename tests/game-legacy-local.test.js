import test from 'node:test'
import assert from 'node:assert/strict'
import {createGameState,applyGameAction} from '../src/game-basic.js'
test('legacy local totals are bound to only the initial signed-in account without deleting records',()=>{
 const state={...createGameState(),fieldCounts:{freight:1,online:1},completedCount:2}
 const bound=applyGameAction(state,{type:'legacy-import',account:'a',nowMs:0})
 assert.equal(bound.legacyImportAccount,'a')
 assert.deepEqual(bound.fieldCounts,state.fieldCounts)
 assert.equal(applyGameAction(bound,{type:'legacy-import',account:'b',nowMs:0}),bound)
 assert.equal(applyGameAction(bound,{type:'legacy-import',account:'a',nowMs:0}),bound)
})
