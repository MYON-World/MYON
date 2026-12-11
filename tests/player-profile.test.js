import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {regions,cities,findCity} from '../src/world-regions.js'
import {loadProfile,saveProfile,validateProfile,PROFILE_KEY} from '../src/player-profile.js'
const makeStorage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
test('16 regions, 85 unique game cities, no fixed start',()=>{assert.equal(regions.length,16);assert.equal(cities.length,85);assert.equal(new Set(cities.map(c=>c.id)).size,85);assert.equal(findCity(''),null);assert.ok(cities.every(c=>c.startFacility==='행정복지센터'));assert.notEqual(findCity('gyeonggi/gwangju').id,findCity('jeonnam-gwangju/gwangju').id)})
test('every city can be registered; no occupation field',()=>{for(const c of cities){const s=makeStorage();const r=saveProfile({cityId:c.id,name:'테스트',gender:'unspecified',age:20},s);assert.equal(r.profile.cityId,c.id);assert.deepEqual(loadProfile(s),r.profile);assert.equal('occupation' in r.profile,false)}})
test('invalid input never overwrites a profile',()=>{const s=makeStorage(),input={cityId:'gyeonggi/suwon',name:'유저',gender:'female',age:25};const good=saveProfile(input,s);for(const bad of [{cityId:''},{name:' '},{gender:''},{age:''},{age:0},{age:3.5},{age:121}])assert.ok(saveProfile({...input,...bad},s).error);assert.deepEqual(loadProfile(s),good.profile)})
test('storage failure and corrupt data are handled',()=>{const s=makeStorage();s.setItem(PROFILE_KEY,'broken');assert.equal(loadProfile(s),null);assert.ok(saveProfile({cityId:'seoul/seoul',name:'테스트',gender:'male',age:20},{setItem(){throw Error('blocked')}}).error)})
test('world entry requires registration; existing saves are not overwritten before it',async()=>{
 const app=await readFile(new URL('../src/App.vue',import.meta.url),'utf8')
 assert.ok(app.includes('<StartRegistration v-if="!player" @registered="finishRegistration" />'))
 assert.ok(app.includes(':disabled="!player && menu.id !== \'world\'"'))
 assert.match(app,/player.value = loadProfile\(\)\s+if \(player.value\) \{\s+missionNow.value = Date.now\(\)\s+setMissionState\(loadFlow\(undefined, missionNow.value\)\)/)
 for(const name of ['refreshMissions','acceptMission','startMission'])assert.match(app,new RegExp('function '+name+'\\([^)]*\\) \\{\\s+if \\(!appOpened.value \\|\\| !player.value\\) return'))
 assert.match(app,/function finishRegistration\(profile\) \{\s+player.value = profile\s+missionNow.value = Date.now\(\)\s+setMissionState\(loadFlow\(undefined, missionNow.value\)\)/)
})

test('regions and their cities are sorted in Korean alphabetical order without changing IDs',()=>{
 const sorted=items=>items.every((item,i)=>i===0||items[i-1].name.localeCompare(item.name,'ko')<=0)
 assert.ok(sorted(regions))
 for(const region of regions)assert.ok(sorted(region.cities),region.name)
 assert.deepEqual(regions.slice(0,4).map(r=>r.name),['강원특별자치도','경기도','경상남도','경상북도'])
 assert.deepEqual(regions.find(r=>r.id==='gyeonggi').cities.slice(0,5).map(c=>c.name),['고양시','과천시','광명시','광주시','구리시'])
})
