import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {validStartRegionCodes} from '../worker/src/game-region-codes.js'
const base=new URL('../public/data/myon/world/kr/',import.meta.url)
const load=async file=>JSON.parse(await readFile(new URL(file,base),'utf8'))
test('official Korean location data is complete, unique and hierarchically valid',async()=>{
 const index=await load('index.json')
 assert.deepEqual(index.counts,{sido:16,sigungu:272,'eup-myeon-dong':5067})
 const records=new Map(), counts={}
 for(const province of index.provinces){
  const rows=await load(province.file), local={}
  for(const row of rows){
   assert.equal(row.length,4)
   const [code,parent,name,level]=row
   assert.match(code,/^\d{10}$/);assert.equal(code.slice(0,2),province.code.slice(0,2))
   assert.ok(!records.has(code));assert.ok(name)
   records.set(code,row);counts[level]=(counts[level]||0)+1;local[level]=(local[level]||0)+1
  }
  assert.deepEqual(local,province.counts)
 }
 assert.deepEqual(counts,index.counts);assert.equal(records.size,5355)
 assert.deepEqual([...validStartRegionCodes].sort(),[...records].filter(([,row])=>row[3]==='eup-myeon-dong').map(([code])=>code).sort())
 const path=code=>{
  const names=[],visited=new Set()
  while(code){
   assert.ok(!visited.has(code));visited.add(code)
   assert.ok(records.has(code),'missing parent '+code)
   const row=records.get(code);names.unshift(row[2]);code=row[1]
  }
  return names.join(' ')
 }
 for(const [code,row] of records){
  if(row[3]==='sido')assert.equal(row[1],null)
  else assert.ok(row[1])
  path(code)
 }
 assert.equal(path('4111710700'),'경기도 수원시 영통구 망포동')
 assert.equal(path('3611010100'),'세종특별자치시 반곡동')
 assert.equal(index.legalCodeAliases['3611000000'],'3600000000')
 assert.equal(records.get('1200000000')[2],'전남광주통합특별시')
 assert.ok(!records.has('4110500000')&&!records.has('5110500000'))
})
