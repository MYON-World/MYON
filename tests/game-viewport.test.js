import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gameViewportSize,bindGameViewport} from '../src/game-viewport.js'

test('mobile visible viewport takes priority over stale layout height',()=>{
 assert.deepEqual(gameViewportSize({innerHeight:820,visualViewport:{height:680.8,offsetTop:24,scale:1}}),{height:680,top:24})
 assert.deepEqual(gameViewportSize({innerHeight:820,visualViewport:{height:0,scale:1}}),{height:820,top:0})
 assert.deepEqual(gameViewportSize({innerHeight:820,visualViewport:{height:400,scale:2}}),{height:820,top:0})
 assert.deepEqual(gameViewportSize({innerHeight:720}),{height:720,top:0})
})
test('viewport changes on focus, resize and return from login; listeners are removed',()=>{
 const win=new EventTarget(),doc=new EventTarget(),viewport=new EventTarget()
 Object.assign(win,{innerHeight:820,visualViewport:viewport,setTimeout:()=>1,clearTimeout:()=>{}})
 Object.assign(viewport,{height:700,offsetTop:0,scale:1})
 const vars=new Map(),shell={style:{setProperty:(key,value)=>vars.set(key,value),removeProperty:key=>vars.delete(key)}}
 const binding=bindGameViewport(shell,win,doc)
 assert.equal(vars.get('--game-viewport-height'),'700px')
 viewport.height=650;viewport.offsetTop=12;viewport.dispatchEvent(new Event('resize'))
 assert.equal(vars.get('--game-viewport-height'),'650px')
 assert.equal(vars.get('--game-viewport-top'),'12px')
 viewport.height=790;viewport.offsetTop=0;win.dispatchEvent(new Event('focus'))
 assert.equal(vars.get('--game-viewport-height'),'790px')
 viewport.height=810;binding.refresh()
 assert.equal(vars.get('--game-viewport-height'),'810px')
 doc.hidden=true;viewport.height=0;doc.dispatchEvent(new Event('visibilitychange'))
 assert.equal(vars.get('--game-viewport-height'),'810px')
 doc.hidden=false;viewport.height=720;doc.dispatchEvent(new Event('visibilitychange'))
 assert.equal(vars.get('--game-viewport-height'),'720px')
 binding.dispose();viewport.dispatchEvent(new Event('resize'));assert.equal(vars.size,0)
})
test('only game screen owns viewport and navigation is outside the scrolling body',()=>{
 const app=readFileSync(new URL('../src/App.vue',import.meta.url),'utf8')
 const game=readFileSync(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 assert.match(app,/class="rion-screen myon-game-screen" aria-label="게임"/)
 assert.match(app,/\.myon-game-screen > \.rion-content \{ overflow:hidden; \}/)
 assert.match(game,/<div class="game-view"(?:\s[^>]*)?>/)
 assert.doesNotMatch(game,/<nav class="game-bottom-nav"/)
 assert.match(game,/grid-template-rows:minmax\(0,1fr\)/)
 assert.match(game,/watch\(\(\)=>props\.loginBusy,busy=>\{if\(!busy\)gameViewport\?\.refresh\(\)\}\)/)
})
