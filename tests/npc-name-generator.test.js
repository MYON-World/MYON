import test from 'node:test'
import assert from 'node:assert/strict'
import {generateNpcNames,NPC_SURNAMES} from '../src/npc-name-generator.js'
import {normalizeGameView} from '../src/game-view-state.js'
import {readFileSync} from 'node:fs'
test('NPC name generation respects gender, surname and requested size; no duplicate full names',()=>{
 for(const gender of ['female','male','mixed']){
  const result=generateNpcNames({gender,count:20,surname:'김'},()=>0)
  assert.equal(result.length,20)
  assert.equal(new Set(result.map(x=>x.name)).size,20)
  assert.ok(result.every(x=>x.name.startsWith('김')&&/^[가-힣]{3}$/.test(x.name)))
  if(gender!=='mixed')assert.ok(result.every(x=>x.gender===gender))
 }
 const result=generateNpcNames({count:5})
 assert.ok(result.every(x=>NPC_SURNAMES.includes(x.name[0])))
 assert.throws(()=>generateNpcNames({count:100}),RangeError)
})
test('NPC generator menu remains separate from existing story and locked facilities',()=>{
 const ui=readFileSync(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 assert.match(ui,/data-panel="npc"[^>]*@click="toggleRegionPersonal\('npc'\)">NPC 이름 생성기/)
 assert.match(ui,/panelTab==='npc'" class="game-section" aria-label="NPC 이름 생성기"/)
 const view=normalizeGameView({gameTab:'npc',panelTab:'npc',desktopSection:'npc'})
 assert.equal(view.panelTab,'npc')
})
