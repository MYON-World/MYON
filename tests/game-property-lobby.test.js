import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {LOCAL_WORLD_PLACES} from '../worker/src/content/world/0/user-actions/rules.js'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('regional facility choices are sorted by Korean names and property is marked under development',()=>{
 const names=LOCAL_WORLD_PLACES.map(p=>p.name).sort((a,b)=>a.localeCompare(b,'ko'))
 assert.deepEqual(names,['부동산','원룸','은행','행정센터'])
 assert.match(ui,/\.sort\(\(a,b\)=>localWorldPlace\(a.place\).name.localeCompare\(localWorldPlace\(b.place\).name,'ko'\)\)/)
 assert.match(ui,/v-if="group.place==='property'" class="dev-tag region-facility-tag">개발 중/)
})
test('property lobby reuses the bank scene and action form without opening undeveloped services',async()=>{
 const scene=ui.slice(ui.indexOf("v-else-if=\"panelTab==='property'"),ui.indexOf("v-else-if=\"panelTab==='administration'"))
 assert.match(scene,/class="bank-encounter"/);assert.match(scene,/class="bank-encounter-art"/)
 assert.match(scene,/class="bank-encounter-dialog"/)
 assert.match(scene,/@click="togglePropertyConsult">매물 상담/);assert.match(scene,/disabled>직원 업무 공간/)
 assert.doesNotMatch(scene,/openBankAccount|bankAccount|accept\(/)
 for(const file of ['property-lobby-hd.webp','property-lobby.webp']){
  const data=await readFile(new URL('../public/assets/scenes/'+file,import.meta.url))
  assert.equal(data.toString('ascii',8,12),'WEBP')
 }
})

test('property consultation has a regional, read-only role selector and a way back',()=>{
 for(const role of ['주거','상가','사무실','산업·물류','토지'])assert.ok(ui.includes("name:'"+role+"'"))
 assert.match(ui,/v-for="role in propertyConsultRoles"[^>]*@click="selectPropertyConsult\(role\)"/)
 assert.match(ui,/v-for="type in selectedPropertyConsult.types"[^>]*disabled/)
 assert.match(ui,/@click="togglePropertyConsult">← 부동산 로비/)
 assert.match(ui,/propertyService==='consult'/)
})
