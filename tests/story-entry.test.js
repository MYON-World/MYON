import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {STORY_ENTRY,STORY_ZERO,STORY_ZERO_MISSIONS} from '../src/story-entry.js'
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
 assert.ok(ui.includes('<div class="story-entry-title"><span class="dev-tag">{{STORY_ENTRY.stageLabel}}</span><h3>{{STORY_ENTRY.title}}</h3></div>'))
 assert.ok(ui.includes('.game-section[aria-label="스토리"] { border:0; background:transparent;'))
})

test('player registration is inside the assigned guide entry and remains in the story',()=>{
 const story=ui.slice(ui.indexOf('aria-label="첫 진입 스토리"'),ui.indexOf('aria-label="캐릭터 정보"'))
 assert.ok(story.includes('<template v-if="storyNpc">'))
 assert.ok(story.includes('@submit.prevent="registerCharacter"'))
 assert.ok(story.includes('캐릭터 등록 완료'))
 assert.ok(ui.includes('if(!props.account||!storyNpc.value||!characterReady.value'))
 assert.equal((ui.match(/@submit.prevent="registerCharacter"/g)||[]).length,1)
 const register=ui.slice(ui.indexOf('async function registerCharacter()'),ui.indexOf('function requireCharacter()'))
 assert.ok(!register.includes("selectGameTab('missions')"))
})

test('the story menu always displays the latest stage even when collapsed',()=>{
 assert.equal(STORY_ENTRY.stageLabel,'진입')
 assert.ok(ui.includes('@click="toggleStory">스토리<span class="dev-tag region-facility-tag" aria-label="최신 리온 단계">{{latestStoryStageLabel}}</span></button>'))
})

test('RION zero is above entry and unlocks each menu through a separate sequential story',()=>{
 assert.equal(STORY_ZERO.stage,0);assert.equal(STORY_ZERO.stageLabel,'스토리0')
 assert.ok(ui.indexOf('aria-label="스토리0"')<ui.indexOf('aria-label="첫 진입 스토리"'))
 assert.ok(ui.includes("const storyZeroAvailable=computed(()=>characterComplete.value&&!!storyNpc.value)"))
 assert.equal(STORY_ZERO_MISSIONS.stage,0);assert.equal(STORY_ZERO_MISSIONS.stageLabel,'스토리0')
 assert.ok(ui.includes("id==='character'?!storyZeroCompleted.value:id==='missions'?!storyZeroMissionCompleted.value:true"))
 assert.ok(ui.includes("const storyZeroMissionAvailable=computed(()=>storyZeroAvailable.value&&storyZeroCompleted.value)"))
 assert.ok(ui.includes('캐릭터 메뉴 개방 완료'))
 assert.ok(ui.includes('임무판 개방 완료'))
 assert.ok(ui.includes('@click="completeStoryZeroMission"'))
 assert.ok(ui.indexOf('aria-label="스토리0 임무판 안내"')<ui.indexOf('aria-label="스토리0"'))
 assert.ok(ui.includes('const legacyCharacterExtrasEnabled=false'))
 assert.ok(ui.includes("if(gameTab.value==='missions'&&!bankAccount.value)return"))
 assert.ok(ui.includes('@click="completeStoryZero"'))
 assert.ok(ui.includes('const regionGroups=computed('))
})
