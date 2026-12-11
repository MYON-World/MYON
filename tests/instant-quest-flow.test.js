import test from 'node:test'
import assert from 'node:assert/strict'
import {initialFlow,acceptFlow,startFlow,completeStep,saveFlow,loadFlow,migrateFlow,KEY} from '../src/instant-quest-flow.js'
import {initialFlow as legacy,acceptFlow as legacyAccept,startFlow as legacyStart,saveFlow as legacySave,KEY as LEGACY} from '../src/quest-flow.js'
test('deterministic offers, multiple acceptance, explicit steps, single-chain unlock',()=>{
 let s=initialFlow()
 assert.deepEqual(s,initialFlow())
 const [a,b]=s.available
 s=acceptFlow(acceptFlow(s,a),b)
 assert.equal(s.accepted.length,2)
 assert.equal(s.available.length,3)
 assert.equal(s.active,null)
 assert.equal(completeStep(s,a),s)
 s=startFlow(s,a)
 s=completeStep(s,a)
 assert.equal(s.accepted.find(q=>q.id===a).step,1)
 s=startFlow(s,b)
 s=completeStep(s,b)
 assert.equal(s.active,null)
 assert.equal(s.accepted.find(q=>q.id===a).step,1)
 s=startFlow(s,a);s=completeStep(s,a);s=completeStep(s,a)
 assert.ok(s.completed.includes(a))
 while(!s.available.includes('sample-diagnose')){
  const id=s.available[0];s=completeStep(startFlow(acceptFlow(s,id),id),id)
 }
 s=startFlow(acceptFlow(s,'sample-diagnose'),'sample-diagnose')
 s=completeStep(s,'sample-diagnose');s=completeStep(s,'sample-diagnose')
 assert.ok(s.unlocks.includes('시설 진단 리온'))
})
test('existing v2 progress migrates without overwriting old key; new save has no timers',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}
 let old=legacy(()=>0);old=legacyStart(legacyAccept(old,'sample-restore',1000,()=>0),'sample-restore',1000,()=>0)
 legacySave(old,storage)
 const original=m.get(LEGACY),s=loadFlow(storage,12000)
 assert.equal(s.accepted.find(q=>q.id==='sample-restore').step,1)
 assert.equal(s.active.id,'sample-restore')
 assert.ok(!('search' in s))
 assert.ok(saveFlow(s,storage));assert.equal(m.get(LEGACY),original)
 assert.deepEqual(loadFlow(storage,1000000),s)
 assert.ok(m.get(KEY))
})
