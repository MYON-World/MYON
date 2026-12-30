import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldGrowthRanking,fieldGoalStatus,LEVEL_ZERO_FIELD_GOAL} from '../src/game-basic.js'
test('field growth is independent per leaf, capped only for display, and counts active reservations',()=>{
 const state={fieldCounts:{freight:115,taxi:99,online:7}}
 const ranked=fieldGrowthRanking(state)
 assert.deepEqual(ranked.map(f=>[f.id,f.count]),[['freight',100],['taxi',99],['online',7]])
 assert.equal(state.fieldCounts.freight,115)
 assert.equal(LEVEL_ZERO_FIELD_GOAL,100)
 assert.equal(fieldGoalStatus(state,'freight',[]),'complete')
 assert.equal(fieldGoalStatus(state,'taxi',[{fieldId:'taxi'}]),'reserved')
 assert.equal(fieldGoalStatus(state,'taxi',[{fieldId:'freight'}]),'')
 assert.equal(fieldGoalStatus(state,'online',[]),'')
})
