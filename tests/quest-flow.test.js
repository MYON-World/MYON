import test from 'node:test'
import assert from 'node:assert/strict'
import { repeatMissions } from '../src/repeat-missions.js'
import { saveMissionState } from '../src/mission-save.js'
import { initialFlow, acceptFlow, startFlow, advanceFlow, flowProgress, saveFlow, loadFlow, KEY } from '../src/quest-flow.js'
const random=()=>0
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
test('multiple accepted, switching preserves partial progress, one active',()=>{
 let s=initialFlow(random),[a,b]=s.available;s=acceptFlow(acceptFlow(s,a,1000,random),b,1000,random);assert.equal(s.accepted.length,2);assert.equal(s.active,null);s=startFlow(s,a,1000,random);assert.equal(flowProgress(s,6000),50);s=startFlow(s,b,6000,random);assert.equal(s.accepted[0].remaining,5000);s=startFlow(s,a,7000,random);assert.equal(flowProgress(s,7000),50);assert.equal(s.active.id,a)
})
test('single chain completes once, unlocks, and repeat stays available through search',()=>{
 let s=initialFlow(random);s=startFlow(acceptFlow(s,'sample-restore',1000,random),'sample-restore',1000,random);s=advanceFlow(s,31000,random);assert.deepEqual(s.completed,['sample-restore']);assert.equal(s.active,null);const repeat=s.available.find(id=>id.startsWith('lv0-'));s=acceptFlow(s,repeat,31000,random);s=advanceFlow(s,41000,random);assert.ok(s.available.includes('sample-diagnose'));s=startFlow(acceptFlow(s,'sample-diagnose',41000,random),'sample-diagnose',41000,random);s=advanceFlow(s,61000,random);assert.deepEqual(s.unlocks,['시설 진단 리온']);assert.ok(!s.available.includes('sample-restore'));s=startFlow(s,repeat,61000,random);s=advanceFlow(s,71000,random);assert.ok(!s.completed.includes(repeat));assert.ok(!s.accepted.some(q=>q.id===repeat))
})
test('v1 migration preserves active deadline and remaining offers, v2 reload restores paused states',()=>{
 const mem=storage(),available=repeatMissions.slice(0,3).map(m=>m.id);saveMissionState({available,active:{id:available[0],start:1000,end:21000},search:null},mem);let s=loadFlow(mem,6000,random);assert.deepEqual(s.available,available.slice(1));assert.equal(flowProgress(s,6000),25);s=acceptFlow(s,available[1],6000,random);s=startFlow(s,available[1],6000,random);assert.equal(saveFlow(s,mem),true);assert.deepEqual(loadFlow(mem,7000,random),s);assert.ok(mem.getItem(KEY));assert.equal(loadFlow(mem,50000,random).active,null)
})
