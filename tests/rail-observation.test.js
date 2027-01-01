import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {OPERATION_ROUTES,fixedFormation,operationAt} from '../src/rail-operations.js'
import {observationFrame,observerConsist,fitConsist,centredHead,passingHead,opaqueSpriteBounds,horizontalParts,fitActualConsist,alignedConsist,consistSpan,FIXED_TRAIN_SCALE,formationCanvasWidth} from '../src/rail-observation.js'

test('station dwell generates a through train; travel generates an opposing crossing',()=>{
 const route=OPERATION_ROUTES[0]
 const dwell=operationAt(route,route.phases[0].duration*.5)
 const atStation=observationFrame(dwell,'ktx-eum')
 assert.equal(atStation.station.name,dwell.station)
 assert.equal(atStation.traffic.kind,'통과')
 assert.equal(atStation.traffic.direction,-atStation.direction)
 assert.ok(atStation.traffic.cars.length>=6)
 const move=route.phases[1],travelling=operationAt(route,move.start+move.duration*.5)
 const crossing=observationFrame(travelling,'ktx-eum')
 assert.equal(crossing.station,null)
 assert.equal(crossing.traffic.kind,'교행')
 assert.equal(crossing.traffic.direction,-crossing.direction)
 assert.ok(Math.abs(crossing.offset)>0)
 const second=observationFrame(operationAt(route,route.phases[2].start+500),'ktx-eum')
 assert.equal(second.direction,-atStation.direction)
})
test('horizontal observer centres every carriage and contains even twenty cars',()=>{
 const cars=fixedFormation('e5',2),scale=fitConsist(cars)
 for(const direction of [1,-1]){
  const head=centredHead(cars,direction,scale)
  const pos=observerConsist(cars,direction,head,196,scale)
  assert.equal(pos.length,20)
  assert.ok(pos.every(p=>p.x>=0&&p.x+p.sprite.w*scale<=640))
  assert.ok(Math.abs(pos[1].x-pos[0].x+direction*30.5*scale)<1e-9)
  assert.ok(pos.every(p=>p.sprite.w===32&&p.sprite.h===14))
 }
 const traffic={cars,direction:1,fraction:0}
 assert.ok(passingHead(traffic,scale)<0)
 assert.ok(passingHead({...traffic,fraction:1},scale)>640)
})

test('observer labels retain the operation station name rather than the scene platform object',async()=>{
 const vue=await readFile(new URL('../src/components/RailTest.vue',import.meta.url),'utf8')
 assert.match(vue,/current\.value=\{\.\.\.state,direction:frame\.direction,traffic:/)
 assert.doesNotMatch(vue,/current\.value=\{\.\.\.state,\.\.\.frame/)
})

test('visible sprite bounds ignore transparent padding, and aligned cars share pixel edges and baselines',()=>{
 const alpha=new Uint8ClampedArray(8*6*4)
 for(let y=1;y<5;y++)for(let x=2;x<7;x++)alpha[(y*8+x)*4+3]=255
 assert.deepEqual(opaqueSpriteBounds(alpha,8,6),{left:2,top:1,width:5,height:4})
 const cars=['ktx-eum:0','ice3:60','e5:243']
 for(const direction of [1,-1]){
  const metrics=new Map(cars.flatMap((id,i)=>['forward','reverse'].map(key=>[id+':'+key,{left:i,top:1,width:30-i,height:11+i}])))
  const parts=horizontalParts(cars,direction,metrics),scale=fitActualConsist(parts)
  const rows=alignedConsist(parts,direction,99,scale)
  assert.equal(rows.length,3)
  assert.ok(rows.every(p=>p.y+p.h===99))
  for(let i=1;i<rows.length;i++){
   if(direction===1)assert.equal(rows[i].x+rows[i].w,rows[i-1].x)
   else assert.equal(rows[i].x,rows[i-1].x+rows[i-1].w)
  }
  assert.ok(consistSpan(parts,scale)<640)
 }
})
test('rail viewer has no landscape or track drawing, formation preview precedes editor',async()=>{
 const vue=await readFile(new URL('../src/components/RailTest.vue',import.meta.url),'utf8')
 const draw=vue.slice(vue.indexOf('function draw('),vue.indexOf('function tick('))
 assert.doesNotMatch(draw,/fillRect|stroke\(|fillText/)
 assert.match(draw,/alignedConsist/)
 assert.ok(vue.indexOf('class="rail-stage"')<vue.indexOf('class="setup"'))
})

test('DTS reverse driving selects explicit reverse rows while preserving physical car order',()=>{
 const cars=['ktx-eum:0','ktx-eum:54','ktx-eum:108','e5:162','ice3:60','ktx-eum:243']
 const metrics=new Map()
 const forward=horizontalParts(cars,-1,metrics),reverse=horizontalParts(cars,1,metrics)
 assert.deepEqual(forward.map(p=>p.id),cars)
 assert.deepEqual(reverse.map(p=>p.id),[...cars].reverse())
 assert.equal(forward.find(p=>p.id==='ktx-eum:0').crop.y,0)
 assert.equal(reverse.find(p=>p.id==='ktx-eum:0').crop.y,27)
 assert.equal(reverse.find(p=>p.id==='ktx-eum:0').crop.x,221)
 assert.equal(reverse.find(p=>p.id==='ktx-eum:54').crop.y,81)
 assert.equal(reverse.find(p=>p.id==='ktx-eum:243').crop.y,216)
 assert.equal(reverse.find(p=>p.id==='e5:162').crop.y,189)
 assert.equal(reverse.find(p=>p.id==='e5:162').crop.x,119)
 assert.deepEqual(reverse.find(p=>p.id==='ice3:60').crop,forward.find(p=>p.id==='ice3:60').crop)
 // The active end changes but screen-space order and slots stay fixed.
 const positions=(parts,dir)=>alignedConsist(parts,dir,99,fitActualConsist(parts)).sort((a,b)=>a.x-b.x).map(p=>[p.physicalIndex,p.x])
 assert.deepEqual(positions(forward,-1),positions(reverse,1))
})
test('direction-specific transparent padding does not change total formation span',()=>{
 const cars=fixedFormation('ktx-eum'),metrics=new Map(cars.flatMap((id,i)=>[
  [id+':forward',{left:1,top:0,width:28,height:14}],
  [id+':reverse',{left:0,top:1,width:30,height:13}]
 ]))
 const f=horizontalParts(cars,1,metrics),r=horizontalParts(cars,-1,metrics)
 assert.equal(consistSpan(f,1),consistSpan(r,1))
 assert.equal(fitActualConsist(f),fitActualConsist(r))
})

test('fixed two-times pixel scale never shrinks long consists; the preview can scroll',()=>{
 const short=horizontalParts(fixedFormation('ktx-eum'),1,new Map())
 const long=horizontalParts(fixedFormation('e5',2),1,new Map())
 assert.equal(FIXED_TRAIN_SCALE,2)
 assert.equal(formationCanvasWidth(short),640)
 assert.ok(formationCanvasWidth(long)>640)
 assert.equal(formationCanvasWidth(long),formationCanvasWidth(horizontalParts(fixedFormation('e5',2),-1,new Map())))
 const positions=alignedConsist(long,1,99,FIXED_TRAIN_SCALE,null,formationCanvasWidth(long))
 assert.ok(positions.every(p=>p.w===p.crop.w*2&&p.h===p.crop.h*2))
})

 test('DTS length 8 is 32px including couplers; no alpha cropping or changed vehicle positions',()=>{
 const cars=fixedFormation('ktx-eum');const metrics=new Map(cars.map(id=>[id+':forward',{left:5,top:2,width:22,height:10}]))
 const left=horizontalParts(cars,-1,metrics),right=horizontalParts(cars,1,metrics)
 assert.equal(left[0].crop.x,221);assert.equal(right.at(-1).crop.x,221)
 for(const parts of [left,right]){assert.equal(consistSpan(parts,2),cars.length*64);assert.ok(parts.every(p=>p.crop.w===32&&p.crop.h===14&&p.slotWidth===32))}
 const positions=(parts,dir)=>alignedConsist(parts,dir,99,2).sort((a,b)=>a.x-b.x)
 const a=positions(left,-1),b=positions(right,1)
 assert.deepEqual(a.map(p=>[p.id,p.x]),b.map(p=>[p.id,p.x]))
 assert.ok(a.slice(1).every((p,i)=>p.x===a[i].x+64))
 })
