import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sameAssetUrl} from '../src/live-update.js'
const root='https://myon-world.github.io/MYON/'
test('update assets must stay inside the MYON deployment',()=>{
 assert.equal(sameAssetUrl('./assets/index-a1.js',root,'.js'),root+'assets/index-a1.js')
 assert.throws(()=>sameAssetUrl('https://evil.invalid/assets/index.js',root,'.js'))
 assert.throws(()=>sameAssetUrl('../assets/index-a1.js',root,'.js'))
 assert.throws(()=>sameAssetUrl('./assets/index.css',root,'.js'))
})
test('live updates stage a ready screen before removing the prior app',async()=>{
 const app=await readFile(new URL('../src/App.vue',import.meta.url),'utf8')
 const updater=await readFile(new URL('../src/live-update.js',import.meta.url),'utf8')
 const entry=await readFile(new URL('../src/main.js',import.meta.url),'utf8')
 const live=app.slice(app.indexOf('async function checkLiveRevision'),app.indexOf('function onVisible'))
 assert.ok(live.includes('applyLiveUpdate('))
 assert.doesNotMatch(live,/location\.replace|location\.reload/)
 assert.ok(live.includes("page.value==='schedule'"))
 assert.ok(updater.indexOf('await waitReady(staged,page,')<updater.indexOf('old.app.unmount()'))
 assert.ok(updater.includes('old.host.inert=false'))
 assert.ok(entry.includes('if(!runtime.current)'))
})

test('update hands the exact game view into the staged app before takeover',async()=>{
 const app=await readFile(new URL('../src/App.vue',import.meta.url),'utf8')
 const updater=await readFile(new URL('../src/live-update.js',import.meta.url),'utf8')
 const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 assert.match(app,/getGameView:\(\)=>basicGameView\.value\?\.captureGameView/)
 assert.match(updater,/initialGameView:page==='game'\?getGameView\?\.\(\):null/)
 assert.match(ui,/!gameViewRestoring&&!adminSeasonLoading/)
 const restore=ui.slice(ui.indexOf('async function restoreGameView'),ui.indexOf('const residenceTypeLabels'))
 assert.match(restore,/location\?\.placeId!==view\.panelTab/)
 assert.match(restore,/bankService\.value=view\.bankService/)
 assert.match(restore,/adminArea\.value=view\.adminArea/)
 assert.doesNotMatch(restore,/changeBankWork\(|visitRegionFacility\(/)
})

test('live handover restores closed menus, story and in-progress forms',async()=>{
 const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 const npc=await readFile(new URL('../src/components/NpcNameGenerator.vue',import.meta.url),'utf8')
 assert.match(ui,/normalizeGameView\(\{\.\.\.legacyGameView,\.\.\.props\.initialView\}\)/)
 assert.ok(ui.includes("if(view.gameTab!=='world'&&"))
 assert.ok(ui.includes('storyEntryExpanded.value=view.storyEntryExpanded'))
 assert.ok(ui.includes('characterName.value=view.characterDraft.name'))
 assert.ok(ui.includes('npcGenerator.value?.restoreView?.(view.npcGeneratorView)'))
 assert.ok(ui.includes('activityMenu.scrollTop=view.regionScrollTop'))
 assert.ok(npc.includes('defineExpose({captureView,restoreView})'))
})

test('staged and active builds target different inline panel anchors',async()=>{
 const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 assert.ok(ui.includes("const gameViewInstance='myon-view-'+"))
 assert.ok(ui.includes(':data-game-view-instance="gameViewInstance"'))
 assert.ok(ui.includes("gameViewScope+(inlineRegionPanel.value?' #region-inline-'+panelTab.value"))
 assert.ok(ui.includes("querySelector('#region-inline-'+view.gameTab)?.contains(scrollArea.value)"))
 assert.ok(ui.includes('!boardSnapshotPending&&!gameViewRestoreFailed'))
})
