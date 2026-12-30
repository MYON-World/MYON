import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {orderActiveWork} from '../src/game-basic.js'
import {gameFields} from '../worker/src/game-fields.js'
const page=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('mission board always shows shortest total duration first without a sorting selector',()=>{
 assert.match(page,/v-for="mission in sortedOffers"/)
 assert.match(page,/\.sort\(\(a,b\)=>a\.durationMs-b\.durationMs\)/)
 assert.ok(!page.includes('sortOrder'))
 assert.ok(!page.includes('id="mission-sort"'))
 assert.match(page,/Math\.floor\(sec\/86400\)/)
 const find=id=>gameFields.find(f=>f.id===id).missions
 assert.ok(find('building-work').every(m=>m.durationMs>=86400000))
 assert.ok(find('sea-cargo').some(m=>m.durationMs>=7*86400000))
 assert.ok(find('taxi').every(m=>m.durationMs>=10*60000))
})

test('dashboard orders both missions and upgrades by actual completion time without changing stored order',()=>{
 const missions=[{id:'slow',endsAtMs:30,durationMs:1},{id:'soon',endsAtMs:10,durationMs:100}]
 const upgrade={targetLimit:2,endsAtMs:20,durationMs:5}
 assert.deepEqual(orderActiveWork(missions,upgrade).map(w=>w.key),['mission:soon','upgrade:2','mission:slow'])
 assert.deepEqual(missions.map(m=>m.id),['slow','soon'])
 assert.deepEqual(orderActiveWork([],upgrade).map(w=>w.key),['upgrade:2'])
 assert.deepEqual(orderActiveWork([],null),[])
 assert.match(page,/v-for="work in activeWork"/)
})

test('board cards show top-level category next to the existing specific field',()=>{
 assert.ok(page.includes('fieldCategories.map(category=>[category.id,category.label])'))
 assert.ok(page.includes('categoryLabels.get(getGameField(fieldId)?.categoryId)'))
 assert.ok(page.includes('class="mission-category">{{categoryLabel(mission.fieldId)}}'))
 assert.ok(page.includes("getGameField(mission.fieldId)?.label||'임무'"))
})

test('mission cards show the intermediate group and specific field separately',()=>{
 assert.ok(page.includes("groupLabels.get(field.categoryId+':'+field.groupId)"))
 assert.ok(page.includes('{{groupLabel(mission.fieldId)}}'))
 assert.ok(page.includes(`class="mission-leaf">{{getGameField(mission.fieldId)?.label||'임무'}}`))
 assert.ok(page.includes('class="mission-title">{{mission.title}}'))
})

test('shared mission cards use a compact three-row mobile layout',()=>{
 assert.ok(page.includes('class="mission-card shared-mission-card"'))
 assert.ok(page.includes('grid-template-areas:"classification classification" "title action" "details details"'))
 assert.ok(page.includes('class="mission-details"'))
})
