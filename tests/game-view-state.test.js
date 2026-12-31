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
