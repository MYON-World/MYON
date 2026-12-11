import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {regions,cities,findCity} from '../src/world-regions.js'
import {loadProfile,saveProfile,validateProfile,PROFILE_KEY,createSessionProfile,changeResidence} from '../src/player-profile.js'
const makeStorage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
test('16 regions, 85 unique game cities, no fixed start',()=>{assert.equal(regions.length,16);assert.equal(cities.length,85);assert.equal(new Set(cities.map(c=>c.id)).size,85);assert.equal(findCity(''),null);assert.ok(cities.every(c=>c.startFacility==='행정복지센터'));assert.notEqual(findCity('gyeonggi/gwangju').id,findCity('jeonnam-gwangju/gwangju').id)})
test('every city can be registered; no occupation field',()=>{for(const c of cities){const s=makeStorage();const r=saveProfile({cityId:c.id,name:'테스트',gender:'unspecified',age:20},s);assert.equal(r.profile.cityId,c.id);assert.deepEqual(loadProfile(s),r.profile);assert.equal('occupation' in r.profile,false)}})
test('invalid input never overwrites a profile',()=>{const s=makeStorage(),input={cityId:'gyeonggi/suwon',name:'유저',gender:'female',age:25};const good=saveProfile(input,s);for(const bad of [{cityId:''},{name:' '},{gender:''},{age:''},{age:0},{age:3.5},{age:121}])assert.ok(saveProfile({...input,...bad},s).error);assert.deepEqual(loadProfile(s),good.profile)})
test('storage failure and corrupt data are handled',()=>{const s=makeStorage();s.setItem(PROFILE_KEY,'broken');assert.equal(loadProfile(s),null);assert.ok(saveProfile({cityId:'seoul/seoul',name:'테스트',gender:'male',age:20},{setItem(){throw Error('blocked')}}).error)})
test('world entry requires registration; existing saves are not overwritten before it',async()=>{
 const app=await readFile(new URL('../src/App.vue',import.meta.url),'utf8')
 assert.ok(app.includes('<StartRegistration v-if="!player" @registered="finishRegistration" />'))
 assert.ok(app.includes(':disabled="!player && menu.id !== \'world\'"'))
 assert.doesNotMatch(app,/\bloadProfile\(/)
 const registration=await readFile(new URL('../src/components/StartRegistration.vue',import.meta.url),'utf8')
 assert.match(registration,/createSessionProfile\(/)
 assert.doesNotMatch(registration,/\bsaveProfile\(/)
 for(const name of ['refreshMissions','acceptMission','startMission'])assert.match(app,new RegExp('function '+name+'\\([^)]*\\) \\{\\s+if \\(!appOpened.value \\|\\| !player.value\\) return'))
 assert.match(app,/function finishRegistration\(profile\) \{\s+if \(!appOpened.value \|\| player.value\) return\s+player.value = profile\s+missionNow.value = Date.now\(\)\s+setMissionState\(loadFlow\(undefined, missionNow.value\)\)/)
})

test('regions and their cities are sorted in Korean alphabetical order without changing IDs',()=>{
 const sorted=items=>items.every((item,i)=>i===0||items[i-1].name.localeCompare(item.name,'ko')<=0)
 assert.ok(sorted(regions))
 for(const region of regions)assert.ok(sorted(region.cities),region.name)
 assert.deepEqual(regions.slice(0,4).map(r=>r.name),['강원특별자치도','경기도','경상남도','경상북도'])
 assert.deepEqual(regions.find(r=>r.id==='gyeonggi').cities.slice(0,5).map(c=>c.name),['고양시','과천시','광명시','광주시','구리시'])
})

test('session registration separates residence and location for all cities',()=>{
 for(const c of cities){const result=createSessionProfile({cityId:c.id,name:'테스트',gender:'unspecified',age:20});assert.equal(result.profile.currentCityId,c.id);assert.equal(result.profile.residenceCityId,c.id);assert.equal(result.profile.facility,'administrative-welfare-center')}
 assert.ok(createSessionProfile({cityId:'',name:'테스트',gender:'male',age:20}).error)
})
test('residence transfer is allowed only at destination welfare center',()=>{
 const {profile}=createSessionProfile({cityId:'gyeonggi/suwon',name:'테스트',gender:'male',age:20})
 assert.ok(changeResidence(profile,'seoul/seoul').error)
 const visiting={...profile,currentCityId:'seoul/seoul',facility:'station'}
 assert.ok(changeResidence(visiting,'seoul/seoul').error)
 const center={...visiting,facility:'administrative-welfare-center'}
 const transferred=changeResidence(center,'seoul/seoul').profile
 assert.equal(transferred.residenceCityId,'seoul/seoul');assert.equal(transferred.currentCityId,'seoul/seoul');assert.equal(transferred.cityId,'gyeonggi/suwon');assert.equal(profile.residenceCityId,'gyeonggi/suwon')
 assert.ok(changeResidence({...center,currentCityId:'invalid'},'invalid').error)
})

test('all 85 cities have three approved non-transport initial specialties',()=>{
 assert.equal(cities.length,85)
 assert.equal(cities.reduce((n,c)=>n+c.specialties.length,0),255)
 const transport=new Set(['교통','버스','철도','항공','선박','공항','항만','해운','물류'])
 for(const c of cities){assert.equal(c.specialties.length,3,c.id);assert.equal(new Set(c.specialties).size,3,c.id);assert.ok(c.specialties.every(s=>!transport.has(s)),c.id)}
 assert.deepEqual(findCity('gyeonggi/suwon').specialties,['전자기기','반도체','연구개발'])
 assert.deepEqual(findCity('gyeonggi/gwangju').specialties,['가구','식품가공','건축자재'])
 assert.deepEqual(findCity('jeonnam-gwangju/gwangju').specialties,['인공지능','자동차','광학기기'])
 assert.deepEqual(findCity('busan/busan').specialties,['수산업','조선','금융'])
 assert.deepEqual(findCity('gyeongnam/sacheon').specialties,['항공기제조','우주기술','정밀기기'])
})
