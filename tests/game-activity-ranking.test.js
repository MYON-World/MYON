import test from 'node:test'
import assert from 'node:assert/strict'
import { activityRanking,createGameState } from '../src/game-basic.js'
test('완료된 분야만 대분류 기준으로 합산하고 내림차순 표시한다',()=>{
 const s=createGameState()
 assert.deepEqual(activityRanking(s),[])
 assert.deepEqual(activityRanking({...s,fieldCounts:{freight:3,taxi:1,online:2,interior:2}}).map(c=>[c.label,c.count,c.percent]),[['교통',4,50],['유통',2,25],['부동산',2,25]])
})
