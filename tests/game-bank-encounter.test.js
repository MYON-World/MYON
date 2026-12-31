import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('bank visit opens a visual-novel encounter, offering account creation only when absent',async()=>{
 const art=await readFile(new URL('../public/assets/scenes/bank-counter.webp',import.meta.url))
 assert.equal(art.toString('ascii',8,12),'WEBP')
 assert.match(ui,/class="bank-encounter-art" :src="bankSceneUrl"/)
 assert.match(ui,/template v-if="bankReady&&!bankAccount"/)
 assert.match(ui,/template v-else-if="bankAccount"/)
 assert.match(ui,/v-if="bankAccount&&bankService==='account'"/)
 assert.match(ui,/v-if="bankAccount&&bankService==='missions'"/)
 assert.match(ui,/bankDialogueTimer=setInterval/)
 assert.match(ui,/@click="finishBankDialogue"/)
 assert.match(ui,/if\(arrivedFacility.value.id==='bank'\)\{bankService.value=''/)
})

test('bank scene replaces the region view and returns to it from a visible back button',()=>{
 assert.match(ui,/bankSceneActive=computed\(\(\)=>isRegionPage\.value&&gameTab\.value==='facility'&&panelTab\.value==='bank'\)/)
 assert.match(ui,/class="bank-scene-toolbar"[\s\S]*?aria-label="지역 활동으로 돌아가기" @click="closeWorldPanel"/)
 assert.match(ui,/\.bank-scene-active \.world-view \{ visibility:hidden/)
 assert.match(ui,/\.game-scroll\.character-popup\.bank-scene-panel \{ position:absolute; inset:0; width:100%/)
 assert.match(ui,/\.bank-encounter-art \{ position:absolute; inset:0;/)
 assert.match(ui,/\.bank-encounter-dialog \{ position:relative;/)
})

test('finished bank work clears the staff conversation and restores the task list',()=>{
 assert.doesNotMatch(ui,/bankWorkCompleted/)
 assert.match(ui,/watch\(bankFacilityWork,\(next,previous\)=>\{if\(bankService.value==='missions'&&previous\?\.length&&!next.length\)\{bankWorkReceipt.value=null;bankWorkSelected.value='';void loadBankMissions\(\)/)
 assert.match(ui,/v-if="bankService==='missions'&&bankDutySpeaker" class="bank-work-conversation"/)
 assert.match(ui,/v-else-if="bankService!=='missions'"/)
})
test('mobile bank task list uses a single full-scene scroll rather than a small nested list',()=>{
 assert.match(ui,/'bank-work-list':bankService==='missions'&&!bankDutySpeaker/)
 assert.match(ui,/\.bank-encounter\.bank-work-list \{[^}]*overflow-y:auto/)
 assert.match(ui,/\.bank-work-list \.bank-encounter-dialog \{[^}]*max-height:none; overflow:visible/)
 assert.match(ui,/\.bank-work-list \.bank-service-detail \{[^}]*max-height:none; overflow:visible/)
})

test('every employee work list shows its assigned portrait using the same card row',()=>{
 for(const [loop,profile] of [['mission in bankOffers','bankWorkProfile(mission.npc)'],['mission in adminWorkOffers','adminWorkProfile(mission.npc)'],['mission in propertyWorkOffers','propertyWorkProfile(propertyRoleForMission(mission))']]){
  const start=ui.indexOf('v-for="'+loop+'"')
  assert.ok(start>=0,loop)
  const card=ui.slice(start,ui.indexOf('</article>',start))
  assert.ok(card.includes('class="bank-work-card-person"'),loop)
  assert.ok(card.includes(':src="'+profile+'"'),loop)
  assert.ok(card.includes('class="bank-duty-avatar" width="58" height="58"'),loop)
  assert.ok(card.includes('class="bank-work-card-details"'),loop)
  assert.ok(card.includes('업무 상담'),loop)
 }
})


test('same facility uses one shared progress view without a duplicate task list or device label',()=>{
 for(const name of ['Bank','Admin','Property']){
  const prefix=name.toLowerCase()
  assert.ok(ui.includes('const '+prefix+'FacilityWork=computed(()=>activeMissions.value.filter(m=>m.regionCode==='))
  const start=ui.indexOf('v-if="'+prefix+'FacilityWork.length"')
  assert.ok(start>=0)
  const end=ui.indexOf('</section>',start)
  const section=ui.slice(start,end)
  assert.ok(section.includes('v-for="work in '+prefix+'FacilityWork"'))
  assert.ok(!section.includes('다른 기기'))
  assert.ok(section.includes('progress(work).percent'))
  assert.ok(ui.slice(end,end+120).includes(prefix==='property'?'v-else':'v-if="!'+prefix+'FacilityWork.length"'))
 }
 assert.match(ui,/const work=bankFacilityWork.value\[0\]\|\|bankWorkReceipt.value/)
 assert.match(ui,/adminFacilityWork.length\?adminFacilityWork\[0\].npcName/)
})
