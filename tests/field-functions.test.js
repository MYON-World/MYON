import test from 'node:test'
import assert from 'node:assert/strict'
import {cities,findCity} from '../src/world-regions.js'
import {createSessionProfile} from '../src/player-profile.js'
import {fields,createFieldState,fieldStatus,developField,enterField,performField,actionCount,moveCity,returnToCenter,CENTER} from '../src/field-functions.js'
const profile=cityId=>createSessionProfile({cityId,name:'테스트',gender:'unspecified',age:20}).profile
test('all 81 fields cover all 255 city specialties and 20 basic fields',()=>{
 assert.equal(fields.length,81)
 assert.equal(fields.filter(f=>f.base).length,20)
 assert.equal(new Set(fields.map(f=>f.name)).size,81)
 for(const city of cities){
  for(const name of city.specialties)assert.equal(fieldStatus(createFieldState(),city.id,name),'specialty')
  for(const f of fields.filter(f=>f.base))assert.ok(['basic','specialty'].includes(fieldStatus(createFieldState(),city.id,f.name)))
 }
})
test('every field has a usable action; city-local results and no reward accounting',()=>{
 for(const f of fields){
  const city=cities.find(c=>c.specialties.includes(f.name))??cities[0]
  let state=createFieldState(),p=profile(city.id)
  if(fieldStatus(state,city.id,f.name)==='undeveloped')state=developField(state,p,f.name).state
  p=enterField(state,p,f.name).profile
  assert.ok(p,f.name)
  for(const action of f.actions){
   if(f.name==='교통')continue
   const r=performField(state,p,f.name,action)
   assert.equal(r.error,undefined,f.name+' '+action)
   assert.equal(actionCount(r.state,city.id,f.name,action),1)
   assert.equal(actionCount(state,city.id,f.name,action),0)
   state=r.state;p=r.profile
  }
 }
})
test('non-specialty development is city-local and culture heritage cannot be invented',()=>{
 const p=profile('gyeonggi/suwon'),s=createFieldState()
 assert.equal(fieldStatus(s,p.cityId,'반도체'),'specialty')
 assert.equal(fieldStatus(s,p.cityId,'조선'),'undeveloped')
 assert.ok(enterField(s,p,'조선').error)
 const next=developField(s,p,'조선').state
 assert.equal(fieldStatus(next,p.cityId,'조선'),'developed')
 assert.equal(fieldStatus(next,'seoul/seoul','조선'),'undeveloped')
 assert.ok(developField(s,p,'문화유산').error)
 assert.ok(performField(next,p,'조선','선박 설계').error)
 assert.ok(developField(s,enterField(s,p,'교통').profile,'조선').error)
})
test('instant movement updates location, not residence; transfer only at center',()=>{
 const s=createFieldState(),p=profile('gyeonggi/suwon')
 assert.ok(moveCity(p,'busan/busan').error)
 const transit=enterField(s,p,'교통').profile
 const moved=moveCity(transit,'busan/busan').profile
 assert.equal(moved.currentCityId,'busan/busan')
 assert.equal(moved.residenceCityId,p.cityId)
 assert.equal(moved.facility,CENTER)
 const result=performField(s,moved,'행정','전입 등록')
 assert.equal(result.profile.residenceCityId,'busan/busan')
 assert.equal(result.profile.cityId,p.cityId)
 assert.equal(returnToCenter(transit).facility,CENTER)
})
