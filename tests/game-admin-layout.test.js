import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('desktop administration uses a full-width visual scene while retaining mobile layout',()=>{
 const desktop=ui.slice(ui.indexOf('/* Desktop facilities use the whole game scene'))
 assert.match(desktop,/@media \(min-width:1024px\) and \(hover:hover\) and \(pointer:fine\)/)
 assert.match(desktop,/\.admin-lobby-card,\.admin-staff-space,\.admin-season-card \{ width:100%; max-width:none; margin:0;/)
 assert.match(desktop,/\.admin-lobby-art,\.admin-counter-scene \.admin-counter-art \{ position:absolute; inset:0; width:100%; height:100%; max-height:none; object-fit:contain;/)
 assert.match(ui,/adminLobbySceneActive/)
 assert.doesNotMatch(ui,/\.admin-area-menu \{/)
})

test('desktop administration toolbar overlays the scene like the bank, leaving equal image height',()=>{
 const desktop=ui.slice(ui.indexOf('/* Desktop facilities use the whole game scene'))
 assert.match(desktop,/\.admin-scene-toolbar \{ position:absolute; z-index:3; top:12px; left:12px; right:12px;/)
 assert.match(desktop,/\.admin-lobby-card,\.admin-counter-scene \{ flex:1 1 auto; height:100%; min-height:0;/)
 assert.match(ui,/\.bank-encounter-art \{ position:absolute; inset:0; width:100%; height:100%; display:block; object-fit:contain/)
})

test('admin desktop reuses the bank dialogue panel and supports advancing the dialogue text',()=>{
 assert.match(ui,/adminLobbySceneActive\|\|adminWorkSceneActive|adminWorkSceneActive\|\|adminLobbySceneActive/)
 assert.match(ui,/class="admin-encounter-content bank-encounter-dialog"/)
 assert.match(ui,/adminDialogueTimer=setInterval/)
 assert.match(ui,/@click="finishAdminDialogue"/)
 assert.match(ui,/class="admin-counter-art" :src="adminSceneArt"/)
})

test('administration choice screens keep only concise labels while selected NPC dialogue is retained',()=>{
 assert.match(ui,/@click="chooseAdminArea\(area\)"\>\{\{area.name\}\}<\/button>/)
 assert.doesNotMatch(ui,/\{\{area.description\}\}|<p>\{\{person.variant.description\}\}<\/p>/)
 assert.match(ui,/adminCounterPerson\.value\?\.variant\.greeting/)
 assert.match(ui,/selectedAdminMission\.value\?\.intro/)
})

test('administration workroom uses its own scene on desktop and mobile',async()=>{
 assert.match(ui,/adminArea.value==='staff'\?adminWorkroomUrl.value/)
 assert.match(ui,/class="admin-counter-art" :src="adminSceneArt"/)
 for(const file of ['administration-workroom-hd.webp','administration-workroom.webp']){
  const data=await readFile(new URL('../public/assets/scenes/'+file,import.meta.url))
  assert.equal(data.toString('ascii',8,12),'WEBP')
 }
})

test('mobile administration uses the bank panel, artwork crop and full-list scroll',()=>{
 const mobile=ui.slice(ui.indexOf('/* Mobile uses the same image + dialogue layout as the bank. */'))
 assert.match(mobile,/\.admin-facility-view \.admin-counter-art \{[^}]*height:min\(66%,75vw\)/)
 assert.match(mobile,/\.admin-facility-view \.admin-counter-scene\.admin-choice-list \{[^}]*overflow-y:auto/)
 assert.match(mobile,/\.admin-facility-view \.admin-choice-list \.admin-encounter-content \{[^}]*max-height:none; overflow:visible/)
 assert.match(ui,/class="admin-encounter-content bank-encounter-dialog"/)
 assert.doesNotMatch(ui,/adminWorkCompleted/)
})

test('administration staff reuses the bank scene and dialogue row without overriding the avatar size',()=>{
 const admin=ui.slice(ui.indexOf("v-else-if=\"adminWorkSceneActive"),ui.indexOf("v-else-if=\"panelTab==='administration'"))
 assert.equal((admin.match(/class="bank-work-conversation"/g)||[]).length,1)
 assert.match(admin,/class="game-section bank-scene-body"/)
 assert.match(admin,/class="bank-service-detail"/)
 assert.match(admin,/v-for="mission in adminWorkOffers"[^>]*class="mission-card shared-mission-card bank-mission-card"/)
 assert.match(admin,/duration\(mission.durationMs\)\}\} · 예상 보상 \{\{number.format\(mission.rewardAmount\)\}\} M/)
 assert.match(admin,/class="bank-work-actions"/)
 assert.match(ui,/\.bank-duty-avatar \{ width:58px; height:58px;/)
 assert.doesNotMatch(ui,/\.admin-person-detail img \{/)
 assert.doesNotMatch(admin,/admin-staff-roster|admin-person-detail|admin-work-progress/)
})

test('unavailable field unlock uses a full-width disabled action rather than a staff grid',()=>{
 assert.match(ui,/class="mission-login admin-unlock-placeholder" disabled>신규 분야 해금 · 준비 중/)
 assert.match(ui,/\.admin-unlock-placeholder \{ width:100%; min-height:44px; text-align:center;/)
})

test('administration lobby uses bank artwork, dialog and two-button layout at every viewport',()=>{
 const entrance=ui.slice(ui.indexOf('v-else-if="adminLobbySceneActive&&'),ui.indexOf('v-else-if="panelTab===\'administration\''))
 for(const cls of ['game-section bank-scene-body','bank-encounter','bank-encounter-art','bank-encounter-dialog','bank-service-choices']) assert.ok(entrance.includes('class="'+cls+'"'),cls)
 assert.match(entrance,/:src="adminLobbyUrl"/)
 assert.match(entrance,/v-for="area in adminAreas"/)
 assert.doesNotMatch(entrance,/admin-area-menu|admin-area-button/)
 assert.match(ui,/\.bank-service-choices \{ display:flex; flex-wrap:wrap; gap:8px;/)
})
