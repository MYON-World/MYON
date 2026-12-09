import test from 'node:test'
import assert from 'node:assert/strict'
import { checkRevision, runEntryChecks } from '../src/entry-check.js'
const revision = 'a'.repeat(40)
const fetcher = value => async () => ({ok:true,text:async()=>value})
test('version detection', async () => {
  for (const [value,expected] of [[revision,'current'],['b'.repeat(40),'update'],['bad','unavailable']]) {
    assert.equal(await checkRevision({fetcher:fetcher(value),url:'revision.txt',revision}),expected)
  }
  assert.equal(await checkRevision({fetcher:async()=>{throw Error('offline')},url:'revision.txt',revision}),'unavailable')
  assert.equal(await checkRevision({fetcher:()=>new Promise(()=>{}),url:'revision.txt',revision,timeout:5}),'unavailable')
})
test('entry steps in order and timing',async()=>{
  const steps=[],times=[]
  const result=await runEntryChecks({revisionCheck:async()=> 'current',onStep:s=>steps.push(s),delay:async ms=>times.push(ms)})
  assert.deepEqual(steps,['업데이트 확인 중…','유저 상태 확인 중…','최신 데이터 확인 중…','연결 완료'])
  assert.deepEqual(times,[1000,1000,1000,600]);assert.equal(result,'current')
})
