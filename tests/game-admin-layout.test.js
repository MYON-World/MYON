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
