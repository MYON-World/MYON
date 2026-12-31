import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('desktop administration uses a full-width visual scene while retaining mobile layout',()=>{
 const desktop=ui.slice(ui.indexOf('/* Desktop facilities use the whole game scene'))
 assert.match(desktop,/@media \(min-width:1024px\) and \(hover:hover\) and \(pointer:fine\)/)
 assert.match(desktop,/\.admin-lobby-card,\.admin-staff-space,\.admin-season-card \{ width:100%; max-width:none; margin:0;/)
 assert.match(desktop,/\.admin-lobby-art,\.admin-counter-scene \.admin-counter-art \{ position:absolute; inset:0; width:100%; height:100%; max-height:none; object-fit:contain;/)
 assert.match(desktop,/\.admin-lobby-card \.admin-area-menu \{ margin-top:auto;/)
 assert.match(ui,/@media \(max-width:1023px\), \(hover:none\), \(pointer:coarse\) \{ \.admin-area-menu \{ grid-template-columns:minmax\(0,1fr\)/)
})

test('desktop administration toolbar overlays the scene like the bank, leaving equal image height',()=>{
 const desktop=ui.slice(ui.indexOf('/* Desktop facilities use the whole game scene'))
 assert.match(desktop,/\.admin-scene-toolbar \{ position:absolute; z-index:3; top:12px; left:12px; right:12px;/)
 assert.match(desktop,/\.admin-lobby-card,\.admin-counter-scene \{ flex:1 1 auto; height:100%; min-height:0;/)
 assert.match(ui,/\.bank-encounter-art \{ position:absolute; inset:0; width:100%; height:100%; display:block; object-fit:contain/)
})

test('admin desktop reuses the bank dialogue panel and supports advancing the dialogue text',()=>{
 assert.match(ui,/class="admin-lobby-controls" :class="\{'bank-encounter-dialog':desktopLayout\}"/)
 assert.match(ui,/class="admin-encounter-content" :class="\{'bank-encounter-dialog':desktopLayout\}"/)
 assert.match(ui,/adminDialogueTimer=setInterval/)
 assert.match(ui,/@click="finishAdminDialogue"/)
 assert.match(ui,/v-if="desktopLayout" class="admin-counter-art" :src="adminSceneArt"/)
})

test('administration choice screens keep only concise labels while selected NPC dialogue is retained',()=>{
 assert.match(ui,/<strong>\{\{area.name\}\}<\/strong><\/button>/)
 assert.doesNotMatch(ui,/\{\{area.description\}\}|<p>\{\{person.variant.description\}\}<\/p>/)
 assert.match(ui,/adminCounterPerson.variant.greeting/)
 assert.match(ui,/selectedAdminMission\?\.intro/)
})

test('administration workroom uses its own scene on desktop and mobile',async()=>{
 assert.match(ui,/adminArea.value==='staff'\?adminWorkroomUrl.value/)
 assert.match(ui,/v-if="!desktopLayout&&adminArea==='staff'" class="admin-counter-art admin-workroom-art" :src="adminWorkroomUrl"/)
 for(const file of ['administration-workroom-hd.webp','administration-workroom.webp']){
  const data=await readFile(new URL('../public/assets/scenes/'+file,import.meta.url))
  assert.equal(data.toString('ascii',8,12),'WEBP')
 }
})
