<script setup>
import { computed,nextTick,onMounted,onUnmounted,ref,watch } from 'vue'
import { DTS_SOURCE, TRAINS } from '../rail-demo-data.js'
import { sampleRailRoute } from '../rail-demo-route.js'
import { OPERATION_ROUTES,ROUTES_BY_ID,VEHICLE_CATALOG,VEHICLES_BY_ID,MAX_TEST_CARS,fixedFormation,validFormation,operationAt,operationCarPositions } from '../rail-operations.js'

const STORE='myon-rail-lab-operation-v1'
const canvas=ref(null),routeId=ref(OPERATION_ROUTES[0].id),mode=ref('fixed'),fixedId=ref(TRAINS[0].id),units=ref(1)
const freeCars=ref(['ktx-eum:0','ktx-eum:108','ktx-eum:243']),addId=ref(VEHICLE_CATALOG[0].id)
const ready=ref(false),loadError=ref(false),deployed=ref(null),current=ref(null)
const draftCars=computed(()=>mode.value==='fixed'?fixedFormation(fixedId.value,units.value):freeCars.value)
const activeCars=computed(()=>deployed.value?.cars||draftCars.value)
const activeRoute=computed(()=>ROUTES_BY_ID.get(deployed.value?.routeId||routeId.value)||OPERATION_ROUTES[0])
const baseTrain=computed(()=>TRAINS.find(t=>t.id===fixedId.value)||TRAINS[0])
const stationNames=computed(()=>activeRoute.value.stops.map(s=>s.name).join(' · '))
const W=640,H=380,z=1.3,spacing=32*z-1
let animation=0,disposed=false,lastText=0
const sheets=new Map()
function restore(){
 try{
  const saved=JSON.parse(sessionStorage.getItem(STORE)||'null')
  if(saved&&ROUTES_BY_ID.has(saved.routeId)&&validFormation(saved.cars)&&Number.isFinite(saved.startedAt)){
   deployed.value=saved;routeId.value=saved.routeId
   mode.value=saved.mode==='free'?'free':'fixed'
   if(mode.value==='free')freeCars.value=[...saved.cars]
   if(TRAINS.some(t=>t.id===saved.fixedId))fixedId.value=saved.fixedId
   if([1,2].includes(saved.units))units.value=saved.units
  }
 }catch{}
}
function deploy(){
 if(!ready.value||!validFormation(draftCars.value))return
 deployed.value={routeId:routeId.value,cars:[...draftCars.value],mode:mode.value,fixedId:fixedId.value,units:units.value,startedAt:Date.now()}
 try{sessionStorage.setItem(STORE,JSON.stringify(deployed.value))}catch{}
 draw(true)
}
function endRun(){
 deployed.value=null
 current.value=null
 try{sessionStorage.removeItem(STORE)}catch{}
 draw(true)
}
function moveCar(i,delta){
 const from=freeCars.value,t=i+delta
 if(t<0||t>=from.length)return
 const copy=[...from];[copy[i],copy[t]]=[copy[t],copy[i]];freeCars.value=copy
}
function removeCar(i){if(freeCars.value.length>1)freeCars.value=freeCars.value.filter((_,n)=>n!==i)}
function addCar(){if(freeCars.value.length<MAX_TEST_CARS&&VEHICLES_BY_ID.has(addId.value))freeCars.value=[...freeCars.value,addId.value]}
function loadImage(src){
 return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src})
}
async function prepare(){
 try{
  await Promise.all(TRAINS.map(async train=>{
   const img=await loadImage(train.sheet)
   if(disposed)return
   const sheet=document.createElement('canvas');sheet.width=img.naturalWidth;sheet.height=img.naturalHeight
   const ctx=sheet.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0)
   if(train.keyBlue){
    const pixels=ctx.getImageData(0,0,sheet.width,sheet.height)
    for(let i=0;i<pixels.data.length;i+=4)if(pixels.data[i]===0&&pixels.data[i+1]===0&&pixels.data[i+2]===255)pixels.data[i+3]=0
    ctx.putImageData(pixels,0,0)
   }
   sheets.set(train.id,sheet)
  }))
  if(disposed)return
  ready.value=true;draw(true)
 }catch{if(!disposed)loadError.value=true}
}
function draw(force=false){
 const ctx=canvas.value?.getContext('2d')
 if(!ctx)return
 const route=activeRoute.value
 const state=operationAt(route,deployed.value?Date.now()-deployed.value.startedAt:0)
 if(force||Date.now()-lastText>180){current.value=state;lastText=Date.now()}
 ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=false
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 // Isometric terrain tiles (original canvas artwork).
 rect(0,0,W,H,'#52734b')
 for(let r=-5;r<28;r++)for(let col=-1;col<22;col++){
  const x=col*42+(r%2?21:0),y=r*10.5+2
  ctx.beginPath();ctx.moveTo(x,y-10.5);ctx.lineTo(x+21,y);ctx.lineTo(x,y+10.5);ctx.lineTo(x-21,y);ctx.closePath()
  ctx.fillStyle=['#52734b','#587b50','#55774d','#5a7d52'][Math.abs(col*17+r*13)%4];ctx.fill()
  ctx.strokeStyle='#42654428';ctx.lineWidth=.5;ctx.stroke()
 }
 const tree=(x,y)=>{
  ctx.fillStyle='#2c5236';ctx.beginPath();ctx.ellipse(x+4,y+5,11,4,0,0,Math.PI*2);ctx.fill()
  rect(x-2,y-10,4,13,'#6a5e42')
  ctx.fillStyle='#34633e';ctx.beginPath();ctx.moveTo(x,y-25);ctx.lineTo(x-10,y-10);ctx.lineTo(x-5,y-4);ctx.lineTo(x+6,y-5);ctx.lineTo(x+11,y-12);ctx.fill()
  ctx.fillStyle='#4c8050';ctx.beginPath();ctx.moveTo(x,y-25);ctx.lineTo(x-10,y-10);ctx.lineTo(x,y-9);ctx.fill()
 }
 for(const [x,y] of [[291,167],[335,188],[380,174],[255,207],[325,236],[392,225],[220,160],[185,205],[450,201],[475,248],[80,40],[560,45],[56,330],[568,330]])tree(x,y)
 // Preset station buildings, with platforms along the route direction.
 for(const stop of route.stops){
  const p=sampleRailRoute(stop.distance,1,route),a=Math.atan2(p.dy,p.dx)
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a)
  rect(-58,12,116,12,'#a5a99b');rect(-58,12,116,2,'#e6ddaf')
  rect(-20,25,40,12,'#576a69');rect(-17,22,34,5,'#c9d2c5')
  ctx.restore()
 }
 function path(){
  ctx.beginPath();route.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()
 }
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const [width,color] of [[22,'#8e9989'],[16,'#62665d'],[13,'#d0d5cc'],[9,'#777d72']]){
  path();ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
 }
 ctx.lineWidth=2
 for(let d=0;d<route.total;d+=13){
  const p=sampleRailRoute(d,1,route),l=Math.hypot(p.dx,p.dy),nx=-p.dy/l,ny=p.dx/l
  ctx.beginPath();ctx.moveTo(p.x-nx*4,p.y-ny*4);ctx.lineTo(p.x+nx*4,p.y+ny*4);ctx.strokeStyle='#5f6156';ctx.stroke()
 }
 for(const stop of route.stops){
  const p=sampleRailRoute(stop.distance,1,route)
  rect(p.x-22,p.y-28,44,15,'#17313b')
  ctx.fillStyle='#eff5e8';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText(stop.name,p.x,p.y-17);ctx.textAlign='start'
 }
 if(ready.value){
  const cars=operationCarPositions(activeCars.value,state.head,route,spacing).sort((a,b)=>a.y-b.y||a.x-b.x)
  for(const car of cars){
   const s=car.sprite,sheet=sheets.get(car.trainId)
   if(sheet)ctx.drawImage(sheet,s.x,s.y,s.w,s.h,Math.round(car.x+s.ox*z),Math.round(car.y+s.oy*z),Math.round(s.w*z),Math.round(s.h*z))
  }
 }
 rect(12,12,104,22,'#17313b');ctx.fillStyle='#e6f3ef';ctx.font='11px monospace';ctx.fillText('MYON RAIL 03',20,27)
}
function tick(){if(disposed)return;if(deployed.value)draw();animation=requestAnimationFrame(tick)}
watch([routeId,mode,fixedId,units,freeCars],()=>{if(!deployed.value)draw(true)},{deep:true,flush:'post'})
onMounted(async()=>{restore();await nextTick();if(disposed)return;draw(true);void prepare();animation=requestAnimationFrame(tick)})
onUnmounted(()=>{disposed=true;cancelAnimationFrame(animation)})
</script>

<template>
 <div class="rail-lab" aria-label="DTS 철도 테스트">
  <div class="lab-heading"><div><span class="eyebrow">MYON · RAIL LAB</span><h1>철도 운영 테스트</h1><p>노선 선택 · 편성 설정 · 자동 운행 관람</p></div><span class="lab-badge">TEST</span></div>
  <template v-if="!deployed">
   <section class="setup" aria-label="운행 준비">
    <h2><span>01</span> 노선 선택</h2>
    <div class="routes"><button v-for="route in OPERATION_ROUTES" :key="route.id" type="button" :aria-pressed="routeId===route.id" @click="routeId=route.id"><strong>{{route.name}}</strong><small>{{route.stops.map(s=>s.name).join(' ↔ ')}}</small></button></div>
    <p class="hint">GitHub에 정의된 가상 시험 노선입니다. 선로는 설치하지 않습니다.</p>
    <h2><span>02</span> 열차 편성</h2>
    <div class="mode-tabs"><button type="button" :aria-pressed="mode==='fixed'" @click="mode='fixed'">고정편성</button><button type="button" :aria-pressed="mode==='free'" @click="mode='free'">자유편성</button></div>
    <template v-if="mode==='fixed'">
     <div class="train-picker" aria-label="열차 선택"><button v-for="item in TRAINS" :key="item.id" type="button" :aria-pressed="fixedId===item.id" @click="fixedId=item.id"><small>{{item.country}}</small><strong>{{item.name}}</strong></button></div>
     <label class="form-label">편성 수<select v-model.number="units" aria-label="시험 편성 수"><option :value="1">1편성 ({{baseTrain.rows.length}}량)</option><option :value="2">2편성 ({{baseTrain.rows.length*2}}량)</option></select></label>
     <div class="rail-stats"><div><small>최고속도</small><strong>{{baseTrain.speed}} km/h</strong></div><div><small>기본 출력</small><strong>{{baseTrain.power.toLocaleString('ko-KR')}} kW</strong></div><div><small>기본 중량</small><strong>{{baseTrain.weight}} t</strong></div></div>
    </template>
    <template v-else>
     <div class="free-list" aria-label="자유편성 차량 목록"><div v-for="(id,i) in freeCars" :key="i" class="free-car"><span class="car-no">{{i+1}}</span><strong>{{VEHICLES_BY_ID.get(id)?.name}}</strong><div><button type="button" :disabled="i===0" :aria-label="(i+1)+'번 차량 앞으로'" @click="moveCar(i,-1)">↑</button><button type="button" :disabled="i===freeCars.length-1" :aria-label="(i+1)+'번 차량 뒤로'" @click="moveCar(i,1)">↓</button><button type="button" :disabled="freeCars.length===1" :aria-label="(i+1)+'번 차량 제거'" @click="removeCar(i)">×</button></div></div></div>
     <div class="add-car"><select v-model="addId" aria-label="추가할 차량"><option v-for="vehicle in VEHICLE_CATALOG" :key="vehicle.id" :value="vehicle.id">{{vehicle.name}}</option></select><button type="button" :disabled="freeCars.length>=MAX_TEST_CARS" @click="addCar">차량 추가</button></div>
     <p class="hint">최대 {{MAX_TEST_CARS}}량. 서로 다른 차량도 섞어 볼 수 있는 시연이며 실제 호환성 규칙은 적용하지 않았습니다.</p>
    </template>
    <div class="deploy-row"><span>{{draftCars.length}}량 편성</span><button class="primary" type="button" :disabled="!ready||!validFormation(draftCars)" @click="deploy">{{loadError?'그래픽 로딩 실패':ready?'노선에 운행 투입':'그래픽 불러오는 중…'}}</button></div>
   </section>
  </template>
  <section class="rail-stage" :aria-label="deployed?'운행 관람':'노선 미리보기'">
   <div class="stage-heading"><div><span class="eyebrow">{{deployed?'운행 관람':'노선 미리보기'}}</span><strong>{{activeRoute.name}}</strong></div><span class="run-state" :class="{moving:deployed&&current?.kind==='move'}"><i></i>{{deployed?(current?.kind==='dwell'?'역 정차 중':'자동 운행 중'):'투입 대기'}}</span></div>
   <canvas ref="canvas" :width="W" :height="H" role="img" :aria-label="activeRoute.name+' '+activeCars.length+'량 열차 위치'" />
   <div class="rail-caption"><span>{{stationNames}}</span><span>{{activeCars.length}}량</span></div>
  </section>
  <template v-if="deployed&&current">
   <section class="operation-status" aria-label="운행 현황">
    <div><small>현재 상태</small><strong>{{current.kind==='dwell'?current.station+' 정차':current.station+' 출발'}}</strong></div><div><small>다음 역</small><strong>{{current.next}}</strong></div><div><small>{{current.kind==='dwell'?'출발까지':'도착까지'}}</small><strong>{{current.remainingSeconds}}초</strong></div>
    <div class="progress"><div :style="{width:current.progress+'%'}"></div></div><small class="lap">자동 순환 · {{current.cycle+1}}회차</small>
   </section>
   <button class="secondary" type="button" @click="endRun">운행 종료 및 편성 변경</button>
  </template>
  <p class="lab-note">시험 운행은 화면을 떠나도 경과 시간으로 이어집니다. 정식 게임 저장·자금·스토리와 연결되지 않습니다.</p>
  <footer>열차 그래픽·제원: <a :href="DTS_SOURCE" target="_blank" rel="noopener noreferrer">DTS World / DTS 제작진</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 3.0</a>. 원본 PNG 사용, 비상업적 테스트.</footer>
 </div>
</template>

<style scoped>
.rail-lab{width:min(100%,560px);margin:0 auto;padding:20px 16px 30px;box-sizing:border-box;color:#e2f5f4;display:grid;gap:14px}
.lab-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.eyebrow{font-size:10px;color:#84d5cb;letter-spacing:.12em;font-weight:700}
h1{font-size:24px;margin:5px 0 6px;letter-spacing:-.04em}
.lab-heading p{color:#abbec8;font-size:12px;margin:0;line-height:1.5}
.lab-badge{font-size:10px;color:#97dfd5;background:#1d393c;border:1px solid #78d6cf45;border-radius:5px;padding:5px 8px}
.setup{display:grid;gap:11px;padding:13px;background:#152632;border:1px solid #83d9d033;border-radius:10px}
h2{margin:1px 0;font-size:14px}h2 span{color:#86d9d0;font-size:11px;margin-right:7px}
.routes,.mode-tabs{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.routes button,.mode-tabs button,.train-picker button{display:grid;gap:5px;justify-items:center;padding:9px 5px;border:1px solid #83d9d033;border-radius:7px;background:#111e2b;color:#d6e9ea;cursor:pointer;min-height:40px}
.routes button[aria-pressed=true],.mode-tabs button[aria-pressed=true],.train-picker button[aria-pressed=true]{border-color:#83d9d0;background:#25404a;color:#a3e7df}
.routes strong{font-size:12px}.routes small,.train-picker small{font-size:10px;color:#adc3cc}
.hint{font-size:11px;color:#a8bdc6;margin:0 0 3px;line-height:1.5}
.train-picker,.rail-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.train-picker strong{font-size:12px}
.form-label{display:grid;gap:6px;font-size:12px;color:#b8cdd2}
select,.secondary,.add-car button{min-height:38px;border-radius:7px;border:1px solid #83d9d044;background:#111e2b;color:#e2f5f4;font:inherit;padding:6px 9px;min-width:0;font-size:12px}
.rail-stats>div{display:grid;gap:5px;text-align:center;background:#111e2b;border-radius:6px;padding:8px 4px}.rail-stats small,.operation-status small{font-size:10px;color:#a8bdc6}.rail-stats strong{font-size:12px;white-space:nowrap}
.free-list{display:grid;gap:4px;max-height:250px;overflow:auto;scrollbar-width:none}.free-car{display:flex;align-items:center;gap:6px;border-radius:6px;background:#111e2b;padding:5px 6px;min-height:31px}.car-no{color:#85d3ca;font-size:10px;min-width:17px}.free-car strong{font-size:11px;flex:1;overflow-wrap:anywhere}.free-car>div{display:flex;gap:3px}.free-car button{background:#263e46;color:#e2f5f4;border:0;border-radius:4px;min-width:29px;min-height:29px;cursor:pointer}.free-car button:disabled{opacity:.35}
.add-car{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}.add-car button{cursor:pointer;white-space:nowrap}
.deploy-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;color:#b8cdd2}.primary{border:0;border-radius:7px;background:#83d9d0;color:#152a32;font-weight:700;min-height:43px;padding:9px 12px;cursor:pointer;flex:1}.primary:disabled{opacity:.5;cursor:wait}
.rail-stage{background:#152632;border:1px solid #83d9d033;border-radius:10px;overflow:hidden}
.stage-heading,.rail-caption{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;gap:8px;font-size:12px}.stage-heading>div{display:grid;gap:5px}.stage-heading strong{font-size:15px}
.run-state{display:flex;align-items:center;gap:5px;font-size:11px;color:#b9c7cb;white-space:nowrap}.run-state i{border-radius:50%;width:6px;height:6px;background:#a7b6be}.run-state.moving{color:#a0e9c7}.run-state.moving i{background:#74e5b0}
canvas{width:100%;height:auto;display:block;image-rendering:pixelated;background:#496b58}.rail-caption{color:#b8cdd2;font-size:11px}
.operation-status{background:#152632;border:1px solid #83d9d033;border-radius:8px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:13px;gap:12px}.operation-status>div:not(.progress){display:grid;gap:7px}.operation-status strong{font-size:13px}.progress{grid-column:1/-1;height:5px;border-radius:4px;background:#30434b;overflow:hidden}.progress>div{height:100%;background:#83d9d0;transition:width .2s}.lap{grid-column:1/-1}
.secondary{cursor:pointer;background:#152632;min-height:43px}
.lab-note,footer{font-size:11px;color:#a8bdc6;margin:0;line-height:1.6}footer a{color:#94d8d1}
@media(max-width:350px){.rail-lab{padding-inline:10px}.rail-stats strong{font-size:10px}.routes strong{font-size:11px}}
</style>
