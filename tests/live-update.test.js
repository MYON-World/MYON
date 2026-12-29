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
