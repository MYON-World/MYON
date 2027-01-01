import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PROPERTY_CONSULT_ROLES,PROPERTY_WORK_ROLES} from '../worker/src/content/property/0/user-actions/staff-roles.js'
import {propertyBaseCategory,propertyExpansionRows} from '../worker/src/content/property/0/server-missions/catalog.js'
import {LOCAL_WORLD_PLACES} from '../worker/src/content/world/0/user-actions/rules.js'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('regional facilities remain sorted and locked before their previous status labels',()=>{
 const names=LOCAL_WORLD_PLACES.map(p=>p.name).sort((a,b)=>a.localeCompare(b,'ko'))
 assert.deepEqual(names,['부동산','원룸','은행','행정센터'])
 assert.ok(ui.includes(".sort((a,b)=>Number(isActivityLocked(a.place))-Number(isActivityLocked(b.place))||regionFacilityName(a.place).localeCompare(regionFacilityName(b.place),'ko'))"))
 assert.match(ui,/v-if="isActivityLocked\(group\.place\)" class="dev-tag region-facility-tag">잠김/)
 assert.match(ui,/v-else-if="group.place==='property'" class="dev-tag region-facility-tag">베타 서비스/)
})
test('property lobby reuses the bank scene and action form without opening undeveloped services',async()=>{
 const scene=ui.slice(ui.indexOf("v-else-if=\"panelTab==='property'"),ui.indexOf("v-else-if=\"adminWorkSceneActive"))
 assert.match(scene,/class="bank-encounter"/);assert.match(scene,/class="bank-encounter-art"/)
 assert.match(scene,/class="bank-encounter-dialog"/)
 assert.match(scene,/@click="togglePropertyConsult">매물 상담/);assert.match(scene,/@click="togglePropertyWork"[^>]*>직원 업무 공간/)
 assert.doesNotMatch(scene,/openBankAccount|bankAccount/)
 assert.match(scene,/@click="accept\(selectedPropertyMission.id\)"/)
 for(const file of ['property-lobby-hd.webp','property-lobby.webp']){
  const data=await readFile(new URL('../public/assets/scenes/'+file,import.meta.url))
  assert.equal(data.toString('ascii',8,12),'WEBP')
 }
})

test('property consultation has a regional, read-only role selector and a way back',()=>{
 assert.deepEqual(PROPERTY_CONSULT_ROLES.map(role=>role.name),['주거','상가','사무실','산업·물류','토지'])
 assert.match(ui,/v-for="role in propertyConsultRoles"[^>]*@click="selectPropertyConsult\(role\)"/)
 assert.match(ui,/v-for="type in selectedPropertyConsult.types"[^>]*disabled/)
 assert.match(ui,/@click="togglePropertyConsult">← 부동산 로비/)
 assert.match(ui,/propertyService==='consult'/)
})

test('property role and duty forms share the same identifiers and preserve existing mission times',async()=>{
 assert.equal(PROPERTY_WORK_ROLES.length,6)
 assert.deepEqual(PROPERTY_WORK_ROLES.slice(1).map(role=>role.id),PROPERTY_CONSULT_ROLES.map(role=>role.id))
 const known=propertyBaseCategory[2].flatMap(group=>group[2].flatMap(field=>field.slice(2).map(([title,minutes])=>({fieldId:field[0],title,minutes}))))
 for(const row of propertyExpansionRows){known.push({fieldId:row[4],title:row[6],minutes:row[7]},{fieldId:row[4],title:row[8],minutes:row[9]})}
 for(const role of PROPERTY_WORK_ROLES.filter(role=>!role.duty.planned))assert.ok(known.some(d=>d.fieldId===role.duty.fieldId&&d.title===role.duty.title&&d.minutes===role.duty.minutes),role.id)
 assert.match(ui,/v-for="mission in propertyWorkOffers"/);assert.match(ui,/@click="selectPropertyWork\(propertyRoleForMission\(mission\)\)"/)
 assert.match(ui,/v-if="propertyAcceptBlock" class="bank-accept-reason" role="status"/)
 assert.match(ui,/@click="accept\(selectedPropertyMission.id\)"/)
 for(const file of ['property-workroom-hd.webp','property-workroom.webp']){
  const data=await readFile(new URL('../public/assets/scenes/'+file,import.meta.url))
  assert.equal(data.toString('ascii',8,12),'WEBP')
 }
})

test('property work cards follow the bank information order and live action layout',()=>{
 const scene=ui.slice(ui.indexOf("v-else-if=\"panelTab==='property'"),ui.indexOf("v-else-if=\"adminWorkSceneActive"))
 assert.match(scene,/class="bank-service-detail"/)
 assert.match(scene,/duration\(mission.durationMs\)\}\} · 예상 보상 \{\{number.format\(mission.rewardAmount\)\}\} M/)
 assert.match(scene,/담당: \{\{mission.npc.name\}\}/)
 assert.match(scene,/class="bank-work-actions"/)
})


test('only housing consultations are enabled while locked roles and staff work remain available for future development',()=>{assert.ok(ui.includes(`:disabled="role.id!=='housing'"`));assert.ok(ui.includes("if(role?.id!=='housing')return;"));assert.ok(ui.includes("propertyConsultRoleId.value=view.propertyConsultRoleId==='housing'?'housing':''"));assert.ok(ui.includes('v-for="mission in propertyWorkOffers"'))})
