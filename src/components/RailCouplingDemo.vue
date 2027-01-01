<script setup>
import {ref,onMounted,onUnmounted,computed} from 'vue'
import {TRAINS} from '../rail-demo-data.js'
import {BRANCH_ROUTES,COUPLING_WIDTH,COUPLING_DURATION,COUPLING_STEPS,couplingFrame,ktxLampPoints} from '../rail-coupling.js'

const canvas=ref(null),t=ref(3000),playing=ref(false),follow=ref('A'),loaded=ref(false)
const frame=computed(()=>couplingFrame(t.value,follow.value))
let image,animation=0,start=0
function render(){
 const ctx=canvas.value?.getContext('2d')
 if(!ctx||!loaded.value)return
 ctx.clearRect(0,0,COUPLING_WIDTH,100)
 ctx.imageSmoothingEnabled=false
 for(const group of frame.value.trains)for(const car of group.cars){
  const s=car.crop
  ctx.drawImage(image,s.x,s.y,s.w,s.h,car.x,car.y,car.w,car.h)
  // Test-only dark lamps: use precise source pixel coordinates, not the whole cab.
  ctx.fillStyle='#101010'
  for(const [x,y] of ktxLampPoints(car))ctx.fillRect(car.x+x*2,car.y+y*2,2,2)
  // TC2 nose ends one source pixel before its slot edge. The join-only
  // test connector occupies the gap until the two units separate.
  if(car.cabDark&&car.id==='ktx-eum:243')ctx.fillRect(car.x+62,car.y+18,2,4)
 }
}
function tick(now){
 if(playing.value){
  t.value=Math.min(COUPLING_DURATION,now-start)
  if(t.value>=COUPLING_DURATION)playing.value=false
 }
 render();animation=requestAnimationFrame(tick)
}
function play(){
 if(t.value>=COUPLING_DURATION)t.value=0
 start=performance.now()-t.value;playing.value=true
}
function replay(){t.value=0;play()}
function jump(time){playing.value=false;t.value=time;render()}
onMounted(()=>{
 image=new Image()
 image.onload=()=>{loaded.value=true;render()}
 image.src=TRAINS.find(t=>t.id==='ktx-eum').sheet
 animation=requestAnimationFrame(tick)
})
onUnmounted(()=>{cancelAnimationFrame(animation);if(image)image.onload=null})
</script>

<template>
 <section class="coupling" aria-label="복합열차 분리·연결 테스트">
  <header><div><small>MYON · COUPLING LAB</small><h2>복합편성 분리·연결</h2></div><strong>{{frame.joined?'12량 복합':'6량 + 6량'}}</strong></header>
  <div class="coupling-scroll"><canvas ref="canvas" :width="COUPLING_WIDTH" height="100" :style="{width:(COUPLING_WIDTH/640*100)+'%'}" role="img" :aria-label="frame.phase+' '+frame.detail"/></div>
  <div class="status"><strong>{{frame.phase}}</strong><span>{{frame.direction===-1?'← 순방향':'역방향 →'}}</span></div>
  <p class="detail">{{frame.detail}}</p>
  <div class="routes"><button v-for="route in BRANCH_ROUTES" :key="route.id" :aria-pressed="follow===route.id" @click="follow=route.id;render()"><strong>{{route.id}}편성 · {{route.name}}</strong><small>{{route.route}}</small></button></div>
  <p class="hint">분리 후 선택 노선을 관람합니다. 복귀 시 B편성 먼저 진입, A편성 연결.</p>
  <div class="steps"><button v-for="step in COUPLING_STEPS" :key="step.time" :aria-pressed="frame.phase===step.label" @click="jump(step.time)">{{step.label}}</button></div>
  <div class="controls"><button :disabled="!loaded" @click="replay">처음부터 재생</button><button :disabled="!loaded" @click="playing?playing=false:play()">{{playing?'일시정지':'계속 재생'}}</button></div>
  <input type="range" min="0" :max="COUPLING_DURATION" step="100" :value="t" aria-label="복합편성 시간 이동" @input="jump(Number($event.target.value))"/>
  <p class="hint">DTS 길이 8 · 32px 원본 슬롯 · 2배 고정. 중간 운전실 소등은 원본 램프 위치를 사용한 테스트용 상태입니다. 긴 편성은 좌우 스크롤.</p>
 </section>
</template>
<style scoped>
.coupling{display:grid;gap:9px;padding:12px;background:#152632;border:1px solid #83d9d033;border-radius:10px;color:#d6e9ea}
header,.status{display:flex;align-items:center;justify-content:space-between;gap:6px}header small{font-size:10px;color:#84d5cb;letter-spacing:.12em}h2{font-size:16px;margin:4px 0}header>strong,.status span{font-size:11px;color:#9ce5da}
.coupling-scroll{overflow-x:auto;scrollbar-width:none}.coupling-scroll::-webkit-scrollbar{display:none}canvas{display:block;max-width:none;image-rendering:pixelated;height:auto}
.status strong{font-size:14px}.detail,.hint{font-size:11px;color:#b8cdd2;line-height:1.5;margin:0}
.routes,.controls{display:grid;grid-template-columns:1fr 1fr;gap:6px}.routes button{display:grid;gap:4px}.routes small{font-size:10px;color:#a8bdc6}
button{font:inherit;font-size:11px;color:#d6e9ea;background:#111e2b;border:1px solid #83d9d044;border-radius:6px;min-height:34px;padding:5px;cursor:pointer}button[aria-pressed=true]{border-color:#83d9d0;background:#25404a;color:#a3e7df}button:disabled{opacity:.5}
.steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.steps button{font-size:10px}.controls button:first-child{background:#83d9d0;color:#152a32;font-weight:700}input{width:100%;accent-color:#83d9d0;margin:0}
</style>
