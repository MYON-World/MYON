import test from 'node:test'
import assert from 'node:assert/strict'
import {CASES,freshCase,mysteryAction,correctAnswer,canSeeHint} from '../src/mystery-cases.js'
test('all fictional cases have unique suspects and clues, a valid answer and explanation',()=>{
 for(const c of CASES){assert.equal(new Set(c.suspects.map(s=>s.id)).size,c.suspects.length);assert.equal(new Set(c.clues.map(s=>s.id)).size,c.clues.length);assert.ok(c.suspects.some(s=>s.id===c.answer));assert.ok(c.explanation.includes(c.suspects.find(s=>s.id===c.answer).name))}
})
test('difficulty controls hints; investigation and submission are deliberate; next starts afresh',()=>{
 let s=freshCase();s=mysteryAction(s,{type:'start'});assert.equal(canSeeHint(s),false)
 for(const clue of CASES[0].clues.slice(0,2))s=mysteryAction(s,{type:'investigate',id:clue.id})
 assert.equal(canSeeHint(s),true);s=mysteryAction(s,{type:'select',id:CASES[0].answer});s=mysteryAction(s,{type:'submit'});assert.equal(correctAnswer(s),true)
 s=mysteryAction(s,{type:'next'});assert.equal(s.index,1);assert.equal(s.started,false);assert.deepEqual(s.revealed,[]);assert.equal(s.selected,null)
 s=mysteryAction(s,{type:'difficulty',id:'hard'});s=mysteryAction(s,{type:'start'});for(const clue of CASES[1].clues)s=mysteryAction(s,{type:'investigate',id:clue.id});assert.equal(canSeeHint(s),false)
 s=mysteryAction(s,{type:'select',id:'jiwan'});s=mysteryAction(s,{type:'submit'});assert.equal(correctAnswer(s),false)
})
