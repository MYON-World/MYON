import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeGameView} from '../src/game-view-state.js'
test('restores exact current facility subviews and protects against invalid menus',()=>{
 const admin=normalizeGameView({worldPage:'region',gameTab:'facility',panelTab:'administration',adminArea:'wiki',adminIntro:false})
 assert.equal(admin.adminArea,'civil');assert.equal(admin.adminIntro,false);assert.equal(admin.desktopSection,'administration')
 const bank=normalizeGameView({worldPage:'region',gameTab:'facility',panelTab:'bank',bankService:'missions'})
 assert.equal(bank.bankService,'missions');assert.equal(bank.desktopSection,'bank')
 const property=normalizeGameView({worldPage:'region',gameTab:'facility',panelTab:'property',regionGroup:'property'})
 assert.equal(property.desktopSection,'property');assert.equal(property.regionGroup,'property')
 const personal=normalizeGameView({worldPage:'region',gameTab:'character',desktopSection:'notifications',regionGroup:'personal'})
 assert.equal(personal.desktopSection,'notifications');assert.equal(personal.regionGroup,'personal')
 assert.equal(normalizeGameView({gameTab:'facility',panelTab:'invalid'}),null)
})

import {transportFieldsForRegion} from '../src/transport-fields.js'
test('transport categories remain region-configurable and restore their selected template',()=>{assert.deepEqual(transportFieldsForRegion('4111710700').map(x=>x.name),['도로','철도','항공','해운']);const view=normalizeGameView({worldPage:'region',gameTab:'facility',panelTab:'bank',desktopSection:'transport',transportField:'rail'});assert.equal(view.desktopSection,'transport');assert.equal(view.transportField,'rail');assert.equal(normalizeGameView({...view,transportField:'invalid'}).transportField,'')})

import {normalizeNpcGeneratorView} from '../src/game-view-state.js'
test('preserves a closed activity menu, story expansion, draft and selected NPC across updates',()=>{
 const view=normalizeGameView({worldPage:'region',gameTab:'world',panelTab:'story',storyEntryExpanded:false,characterDraft:{name:'김정민',gender:'male'},npcGeneratorView:{gender:'female',surname:'김',count:5,candidates:[{name:'김서윤',gender:'female'},{name:'김지민',gender:'female'}],selectedName:'김지민'},regionScrollTop:124})
 assert.equal(view.gameTab,'world');assert.equal(view.panelTab,'story');assert.equal(view.storyEntryExpanded,false);assert.equal(view.regionScrollTop,124)
 assert.deepEqual(view.characterDraft,{name:'김정민',gender:'male'});assert.equal(view.npcGeneratorView.selectedName,'김지민');assert.equal(view.npcGeneratorView.candidates.length,2)
 assert.equal(normalizeGameView({gameTab:'story'}).storyEntryExpanded,true)
 assert.equal(normalizeNpcGeneratorView({candidates:[{name:'invalid',gender:'female'}],selectedName:'invalid'}).selectedName,'')
})
