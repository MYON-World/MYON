<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { DTS_SOURCE, TRAINS } from '../rail-demo-data.js'
import { ROUTE_POINTS, TEST_ROUTE, routeCarPositions, sampleRailRoute, wrapDistance } from '../rail-demo-route.js'

const canvas=ref(null)
const selected=ref(TRAINS[0].id)
const units=ref(1), direction=ref(1), running=ref(false), pace=ref(1)
const status=ref('그래픽 불러오는 중…'), ready=ref(false)
const train=computed(()=>TRAINS.find(t=>t.id===selected.value)||TRAINS[0])
const consist=computed(()=>({...train.value,rows:Array.from({length:units.value},()=>train.value.rows).flat()}))
const W=640,H=315
let animation=0,last=0,head=0,bitmap=null,loadToken=0,disposed=false
const scale=computed(()=>1.3)
const spacing=computed(()=>32*scale.value-1)
function center(){
 head=wrapDistance(290+direction.value*(consist.value.rows.length-1)*spacing.value/2)
 draw()
}
function loadSheet(source){
 return new Promise((resolve,reject)=>{
  const img=new Image()
  img.onload=()=>resolve(img)
  img.onerror=()=>reject(new Error('이미지 로드 실패'))
  img.src=source
 })
}
async function changeTrain(){
 const token=++loadToken
 const source=train.value
 running.value=false;ready.value=false;bitmap=null;status.value='그래픽 불러오는 중…';center()
 try {
  const image=await loadSheet(source.sheet)
  if(disposed||token!==loadToken)return
  // Classic NewGRF palette uses blue as transparency. 32bpp sheets keep their alpha.
  const sheet=document.createElement('canvas')
  sheet.width=image.naturalWidth;sheet.height=image.naturalHeight
  const g=sheet.getContext('2d',{willReadFrequently:true})
  g.drawImage(image,0,0)
  if(source.keyBlue){
   const pixels=g.getImageData(0,0,sheet.width,sheet.height)
   for(let i=0;i<pixels.data.length;i+=4){
    if(pixels.data[i]===0&&pixels.data[i+1]===0&&pixels.data[i+2]===255)pixels.data[i+3]=0
   }
   g.putImageData(pixels,0,0)
  }
  bitmap=sheet;ready.value=true;status.value='정차 중';center()
 } catch {
  if(disposed||token!==loadToken)return
  status.value='그래픽을 불러오지 못했습니다.';draw()
 }
}
function draw(){
 const ctx=canvas.value?.getContext('2d')
 if(!ctx)return
 ctx.clearRect(0,0,W,H)
 ctx.imageSmoothingEnabled=false
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 // Original 2D scene. Cars follow a real closed path rather than translating as a strip.
 rect(0,0,W,H,'#587e54')
 for(let y=8;y<H;y+=19)for(let x=9;x<W;x+=23){
  if((x*13+y*7)%5===0)rect(x,y,3,2,'#61895a')
 }
 // Surrounding landscape and station platforms.
 rect(128,77,384,15,'#bfc6b3');rect(128,89,384,3,'#e3d8b4')
 rect(128,222,384,15,'#bfc6b3');rect(128,222,384,3,'#e3d8b4')
 for(let i=0;i<10;i++){
  const x=116+i*45,y=119+(i%3)*18
  rect(x+7,y+8,4,13,'#48593e')
  rect(x,y,18,13,'#315f43');rect(x+3,y-5,12,8,'#376b49')
 }
 for(let x=36;x<610;x+=77){rect(x,16,12,7,'#3c6947');rect(x+3,12,6,8,'#42704b')}
 // Closed 8-direction route: ballast, rail sides, and cross sleepers.
 function path(){
  ctx.beginPath();ROUTE_POINTS.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()
 }
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const [width,color] of [[22,'#92988c'],[16,'#66675e'],[13,'#d2d6cd'],[9,'#7e8278']]){
  path();ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
 }
 ctx.lineWidth=2
 for(let d=0;d<TEST_ROUTE.total;d+=13){
  const p=sampleRailRoute(d),length=Math.hypot(p.dx,p.dy),nx=-p.dy/length,ny=p.dx/length
  ctx.beginPath();ctx.moveTo(p.x-nx*4,p.y-ny*4);ctx.lineTo(p.x+nx*4,p.y+ny*4);ctx.strokeStyle='#5f6156';ctx.stroke()
 }
 ctx.fillStyle='#17313b';ctx.font='12px sans-serif'
 ctx.fillText('A역',134,88);ctx.fillText('B역',134,234)
 if(bitmap){
  const z=scale.value
  // Depth-sort at the corners so adjacent cars overlap naturally.
  const cars=routeCarPositions(consist.value,head,direction.value,spacing.value).sort((a,b)=>a.y-b.y||a.x-b.x)
  for(const car of cars){
   const s=car.sprite
   ctx.drawImage(bitmap,s.x,s.y,s.w,s.h,Math.round(car.x+s.ox*z),Math.round(car.y+s.oy*z),Math.round(s.w*z),Math.round(s.h*z))
  }
 }
 rect(12,12,104,22,'#17313b');ctx.fillStyle='#e6f3ef';ctx.font='11px monospace';ctx.fillText('MYON RAIL 02',20,27)

}
function tick(ts){
 const dt=last?Math.min(ts-last,50)/1000:0;last=ts
 if(running.value&&ready.value){
  head=wrapDistance(head+direction.value*dt*85*pace.value)
  draw()
 }
 animation=requestAnimationFrame(tick)
}
function toggleRun(){
 if(!ready.value)return
 running.value=!running.value
 status.value=running.value?'운행 중':'정차 중'
}
function turn(){
 head=wrapDistance(head-direction.value*(consist.value.rows.length-1)*spacing.value)
 direction.value*=-1
 draw()
}
watch(selected,changeTrain)
watch(units,center)
onMounted(async()=>{await nextTick();center();void changeTrain();animation=requestAnimationFrame(tick)})
onUnmounted(()=>{disposed=true;loadToken++;cancelAnimationFrame(animation)})
</script>

<template>
 <div class="rail-lab" aria-label="DTS 철도 테스트">
  <div class="lab-heading"><div><span class="eyebrow">MYON · RAIL LAB</span><h1>철도 테스트</h1><p>DTS 원본 열차 · 8방향 노선 주행 실험</p></div><span class="lab-badge">TEST</span></div>
  <div class="train-picker" aria-label="열차 선택">
   <button v-for="item in TRAINS" :key="item.id" type="button" :aria-pressed="selected===item.id" @click="selected=item.id"><small>{{item.country}}</small><strong>{{item.name}}</strong></button>
  </div>
  <section class="rail-stage" aria-label="열차 주행 미리보기">
   <div class="stage-heading"><strong>{{train.name}}</strong><span class="run-state" :class="{moving:running}"><i></i>{{status}}</span></div>
   <canvas ref="canvas" :width="W" :height="H" role="img" :aria-label="train.name+' '+consist.rows.length+'량 편성, 철도 시험 주행'" />
   <div class="rail-caption"><span>순환 시험 선로</span><span>{{consist.rows.length}}량 · {{direction===1?'시계방향':'반시계방향'}}</span></div>
  </section>
  <div class="rail-stats" aria-label="DTS 기본 제원"><div><small>기본 최고속도</small><strong>{{train.speed}} <span>km/h</span></strong></div><div><small>기본 출력</small><strong>{{train.power.toLocaleString('ko-KR')}} <span>kW</span></strong></div><div><small>기본 중량</small><strong>{{train.weight}} <span>t</span></strong></div></div>
  <div class="rail-options">
   <label>편성 <select v-model.number="units" aria-label="시험 편성 수"><option :value="1">1편성 ({{train.rows.length}}량)</option><option :value="2">2편성 ({{train.rows.length*2}}량)</option></select></label>
   <label>시연 속도 <select v-model.number="pace" aria-label="시연 속도"><option :value="0.5">0.5배</option><option :value="1">1배</option><option :value="2">2배</option></select></label>
  </div>
  <div class="rail-controls"><button type="button" class="run" :disabled="!ready" @click="toggleRun">{{running?'정지':'운행 시작'}}</button><button type="button" :disabled="!ready" @click="turn">방향 전환</button><button type="button" :disabled="!ready" @click="center">위치 초기화</button></div>
  <p class="lab-note">각 차량이 실제 선로의 위치와 방향을 따라갑니다. 게임 저장·자금·스토리와 연결되지 않는 시연입니다. 제원은 DTS의 게임용 기본값입니다.</p>
  <footer>열차 그래픽·제원: <a :href="DTS_SOURCE" target="_blank" rel="noopener noreferrer">DTS World / DTS 제작진</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 3.0</a>. 원본 PNG 사용, 비상업적 테스트.</footer>
 </div>
</template>

<style scoped>
.rail-lab{width:min(100%,560px);margin:0 auto;padding:22px 16px 32px;box-sizing:border-box;color:#e2f5f4;display:grid;gap:15px}
.lab-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.eyebrow{font-size:10px;color:#84d5cb;letter-spacing:.17em;font-weight:700}
h1{font-size:25px;margin:5px 0 6px;letter-spacing:-.04em}
.lab-heading p{color:#abbec8;font-size:12px;margin:0;line-height:1.5}
.lab-badge{font-size:10px;color:#97dfd5;background:#1d393c;border:1px solid #78d6cf45;border-radius:5px;padding:5px 8px}
.train-picker,.rail-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.train-picker button{padding:10px 6px;display:grid;justify-items:center;gap:5px;border:1px solid #83d9d033;border-radius:8px;background:#152632;color:#d6e9ea;cursor:pointer}
.train-picker button[aria-pressed=true]{border-color:#83d9d0;background:#25404a;color:#9ce5da}
.train-picker small,.rail-stats small{font-size:10px;color:#a8bdc6}
.train-picker strong{font-size:13px}
.rail-stage{background:#152632;border:1px solid #83d9d033;border-radius:10px;overflow:hidden}
.stage-heading,.rail-caption{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;gap:8px;font-size:12px}
.run-state{display:flex;align-items:center;gap:6px;font-size:11px;color:#b9c7cb}
.run-state i{border-radius:50%;width:6px;height:6px;background:#a7b6be}
.run-state.moving{color:#a0e9c7}.run-state.moving i{background:#74e5b0}
canvas{width:100%;height:auto;display:block;image-rendering:pixelated;background:#496b58}
.rail-caption{color:#b8cdd2;font-size:11px}
.rail-stats>div{padding:11px 6px;background:#152632;border:1px solid #83d9d022;border-radius:7px;display:grid;gap:7px;text-align:center}
.rail-stats strong{font-size:16px;white-space:nowrap}
.rail-stats strong span{font-size:10px;color:#a8bdc6;font-weight:500}
.rail-options{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.rail-options label{display:grid;gap:6px;font-size:12px;color:#b8cdd2}
.rail-options select,.rail-controls button{min-height:42px;border-radius:7px;border:1px solid #83d9d044;background:#152632;color:#e2f5f4;font:inherit;padding:6px 9px;min-width:0}
.rail-controls{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:7px}
.rail-controls button{font-size:12px;cursor:pointer}
.rail-controls .run{background:#83d9d0;color:#162a32;font-weight:700}
.rail-controls button:disabled{opacity:.5;cursor:wait}
.lab-note,footer{font-size:11px;color:#a8bdc6;margin:0;line-height:1.6}
footer a{color:#94d8d1}
@media(max-width:350px){.rail-lab{padding-inline:10px}.rail-stats strong{font-size:13px}.rail-stats strong span{font-size:9px}}
</style>
