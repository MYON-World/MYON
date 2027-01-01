import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeGameView} from '../src/game-view-state.js'
test('story selection survives a live update and keeps the correct panel',()=>{
 const view=normalizeGameView({worldPage:'region',gameTab:'story',panelTab:'story',desktopSection:'story'})
 assert.equal(view.gameTab,'story');assert.equal(view.panelTab,'story');assert.equal(view.desktopSection,'story')
})
