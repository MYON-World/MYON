import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {STORY_ENTRY} from '../src/story-entry.js'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('first story uses a stable unassigned NPC slot and returns to the assigned name after confirmation',()=>{
 assert.equal(STORY_ENTRY.npc.id,'NPC#1')
 assert.equal(STORY_ENTRY.npc.role,'story-guide')
 assert.ok(ui.includes('storyNpc?.name||STORY_ENTRY.npc.id'))
 assert.ok(ui.includes('@click="beginStoryNpc">안내 담당 NPC 생성'))
 assert.ok(ui.includes('@confirm="confirmStoryNpc"'))
 assert.ok(ui.includes("storyNpc.value=data.npc;regionGroup.value='';selectGameTab('story')"))
 assert.ok(ui.includes("const LOCKED_ACTIVITY_PLACES=new Set(['transport','property','home','bank','administration','character','missions'])"))
})

test('the entry scene can be closed and replayed without changing the assigned NPC',()=>{
 assert.ok(ui.includes('const storyEntryExpanded=ref(true)'))
 assert.ok(ui.includes('aria-controls="story-entry-details" @click="storyEntryExpanded=!storyEntryExpanded"'))
 assert.ok(ui.includes('id="story-entry-details" class="story-entry-details" v-show="storyEntryExpanded"'))
})

test('story menu uses one heading and an inline entry tag without a nested panel border',()=>{
 assert.ok(!ui.includes('<h2>스토리</h2>'))
 assert.ok(ui.includes('<div class="story-entry-title"><h3>{{STORY_ENTRY.title}}</h3><span class="dev-tag">진입</span></div>'))
 assert.ok(ui.includes('.game-section[aria-label="스토리"] { border:0; background:transparent;'))
})
