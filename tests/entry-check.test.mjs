import test from 'node:test'
import assert from 'node:assert/strict'
import { checkRevision, runEntryChecks, revisionRequestUrl, updateAttempts, cleanUpdateUrl, nextUpdateUrl, entryDecision, MAX_UPDATE_ATTEMPTS } from '../src/entry-check.js'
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

test('new revision never continues entry steps before automatic navigation', async () => {
  const steps = [], times = []
  const result = await runEntryChecks({ revisionCheck: async () => 'update', onStep: s => steps.push(s), delay: async ms => times.push(ms) })
  assert.equal(result, 'update')
  assert.deepEqual(steps, ['업데이트 확인 중…', '새 버전 감지 · 자동 업데이트 중…'])
  assert.deepEqual(times, [1000, 600])
})
test('version fetch and page navigation bypass cached URL while preserving other parameters', () => {
  assert.equal(revisionRequestUrl('https://example.com/MYON/revision.txt', 123), 'https://example.com/MYON/revision.txt?_myon=123')
  const start = 'https://example.com/MYON/?test=1#here'
  let href = start
  assert.equal(entryDecision('update', href), 'reload')
  for (let i = 1; i <= MAX_UPDATE_ATTEMPTS; i++) {
    href = nextUpdateUrl(href, i)
    assert.equal(updateAttempts(href), i)
    assert.equal(new URL(href).searchParams.get('myon-update-nonce'), String(i))
  }
  assert.equal(nextUpdateUrl(href), null)
  assert.equal(entryDecision('update', href), 'blocked')
  assert.equal(entryDecision('unavailable', href), 'blocked')
  assert.equal(entryDecision('current', href), 'enter')
  assert.equal(entryDecision('unavailable', start), 'enter')
  assert.equal(cleanUpdateUrl(href), start)
})
test('failed verification after reload must not report successful entry', async () => {
  const steps = []
  assert.equal(await runEntryChecks({ revisionCheck: async () => 'unavailable', onStep: s => steps.push(s), delay: async () => {}, requireVerified: true }), 'unavailable')
  assert.deepEqual(steps, ['업데이트 확인 중…'])
})
