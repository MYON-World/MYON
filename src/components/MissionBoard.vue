<script setup>
import { computed,onMounted,onUnmounted,ref,watch } from 'vue'
import { getGameField } from '../game-fields.js'
import { externalPickupMissions,missionSlot,overlayPickupCards,isLiveBoardRefresh } from '../game-basic.js'
const props=defineProps({nowMs:Number,clockReady:Boolean,api:{type:Function,required:true},initialView:Object,staged:Boolean,readMovementTime:Function,account:String,login:Function,logout:Function})
const snapshot=ref(null),error=ref(''),busy=ref(false),acceptBusy=ref(false),scroller=ref(null)
const number=new Intl.NumberFormat('ko-KR')
const active=computed(()=>(snapshot.value?.state?.activeMissions||[]).filter(m=>m.pausedAtMs==null&&!/^[abp]/.test(m.id)))
const offers=computed(()=>snapshot.value?.missions||[])
const pickups=ref([]),pickupTimers=new Map()
const visibleOffers=computed(()=>overlayPickupCards(offers.value,pickups.value).sort((a,b)=>a.durationMs-b.durationMs||missionSlot(a).localeCompare(missionSlot(b))))
const limit=computed(()=>snapshot.value?.state?.missionLimit||1)
const expansion=computed(()=>snapshot.value?.nextExpansion)
const reward=computed(()=>snapshot.value?.nextReward)
let disposed=false,refreshPromise=null,lastRefresh=0,pendingId=''
const duration=ms=>{const seconds=Math.max(0,Math.ceil(ms/1000));const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;return [h?h+'시간':'',m?m+'분':'',s?s+'초':''].filter(Boolean).join(' ')||'0초'}
const remain=m=>Math.max(0,m.endsAtMs-props.nowMs)
const progress=m=>Math.max(0,Math.min(100,(1-remain(m)/m.durationMs)*100))
function captureGameView(){return {gameTab:'missions',panelTab:'missions',scrollTop:scroller.value?.scrollTop||0}}
defineExpose({captureGameView})
function showPickup(mission){
 const slot=missionSlot(mission);clearTimeout(pickupTimers.get(slot))
 pickups.value=[...pickups.value.filter(m=>missionSlot(m)!==slot),mission]
 pickupTimers.set(slot,setTimeout(()=>{pickups.value=pickups.value.filter(m=>missionSlot(m)!==slot);pickupTimers.delete(slot)},5000))
}
function refresh(){
 if(disposed)return Promise.resolve()
 if(refreshPromise)return refreshPromise
 busy.value=true
 refreshPromise=(async()=>{
  try{
   const data=await props.api('/api/game-simple/state')
   if(disposed)return
   const now=Date.now()
   if(snapshot.value&&isLiveBoardRefresh(lastRefresh,now)&&!document.hidden){
    const ownIds=[...(snapshot.value.state?.activeMissions||[]),...(data.state?.activeMissions||[])].map(m=>m.id)
    ownIds.push(snapshot.value.state?.lastCompleted?.id,data.state?.lastCompleted?.id,pendingId)
    for(const m of externalPickupMissions(snapshot.value.missions,data.missions,ownIds))showPickup(m)
   }
   snapshot.value=data;lastRefresh=now;error.value=''
  }catch(e){if(!disposed)error.value=e.message||'임무 정보를 확인하지 못했어요.'}
 })().finally(()=>{busy.value=false;refreshPromise=null})
 return refreshPromise
}
async function accept(mission){
 if(acceptBusy.value||mission.npcPicked||active.value.length>=limit.value)return
 acceptBusy.value=true;pendingId=mission.id
 let message=''
 try{if(refreshPromise)await refreshPromise;const requestId=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random();await props.api('/api/game-simple/accept',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({missionId:mission.id,requestId})})}
 catch(e){message=e.message||'임무 수락을 확인하지 못했어요.'}
 finally{await refresh();pendingId='';if(message)error.value=message;acceptBusy.value=false}
}
async function expand(){
 if(acceptBusy.value||!expansion.value||snapshot.value.balanceM<expansion.value.cost)return
 acceptBusy.value=true
 let message=''
 try{if(refreshPromise)await refreshPromise;await props.api('/api/game-simple/expand',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expectedLimit:limit.value})})}
 catch(e){message=e.message||'임무 한도 확장을 확인하지 못했어요.'}
 finally{await refresh();if(message)error.value=message;acceptBusy.value=false}
}
async function improveReward(){
 if(acceptBusy.value||!reward.value||snapshot.value.balanceM<reward.value.cost)return
 acceptBusy.value=true;let message=''
 try{if(refreshPromise)await refreshPromise;await props.api('/api/game-simple/reward',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expectedLevel:snapshot.value.rewardLevel})})}
 catch(e){message=e.message||'보상 증가를 확인하지 못했어요.'}
 finally{await refresh();if(message)error.value=message;acceptBusy.value=false}
}
watch(()=>props.nowMs,now=>{
 if(!snapshot.value||busy.value||acceptBusy.value||!Number.isFinite(now))return
 if(now>=snapshot.value.refreshAtMs||active.value.some(m=>now>=m.endsAtMs))void refresh()
})
onMounted(()=>{if(scroller.value&&props.initialView?.scrollTop)scroller.value.scrollTop=props.initialView.scrollTop;void refresh()})
onUnmounted(()=>{disposed=true;for(const id of pickupTimers.values())clearTimeout(id)})
</script>
<template>
 <main ref="scroller" class="simple-board" aria-label="임무판">
  <header><h1>임무판</h1><span>자동 갱신</span></header>
  <div class="summary">
   <div><small>보유 자금</small><strong>{{snapshot?number.format(snapshot.balanceM):'—'}} <em>M</em></strong></div>
  </div>
  <p v-if="error" class="notice" role="alert">{{error}} <button @click="refresh">다시 시도</button></p>
  <section class="board-section" aria-label="진행 중인 임무">
   <h2>진행 중 <span>{{active.length}} / {{limit}}</span></h2>
   <div v-if="expansion" class="expand" aria-label="임무 한도 확장"><div><strong>임무 한도 {{limit}} → {{expansion.target}}</strong><small>{{number.format(expansion.cost)}} M</small></div><button :disabled="acceptBusy||!clockReady||snapshot.balanceM<expansion.cost" @click="expand">확장</button></div>
   <div v-if="reward" class="expand" aria-label="임무 보상 증가"><div><strong>임무 보상 {{snapshot.rewardPercent}}% → {{reward.target}}%</strong><small>{{number.format(reward.cost)}} M</small></div><button :disabled="acceptBusy||!clockReady||snapshot.balanceM<reward.cost" @click="improveReward">증가</button></div>
   <p v-if="!active.length" class="empty">진행 중인 임무가 없습니다.</p>
   <article v-for="mission in active" :key="mission.id" class="card active-card">
    <strong>{{mission.title}}</strong>
    <div class="inline"><span>{{remain(mission)>0?duration(remain(mission))+' 남음':'완료 확인 중'}}</span><span>+{{number.format(mission.rewardAmount||0)}} M</span></div>
    <div class="progress" role="progressbar" :aria-valuenow="Math.round(progress(mission))" aria-valuemin="0" aria-valuemax="100"><i :style="{width:progress(mission)+'%'}"/></div>
   </article>
   <p v-if="snapshot?.state?.lastCompleted" class="completed">최근 완료 · {{snapshot.state.lastCompleted.title}} · +{{number.format(snapshot.state.lastCompleted.rewardAmount||0)}} M</p>
  </section>
  <section class="board-section" aria-label="신규 임무">
   <h2>신규 임무 <span>{{offers.length}}건</span></h2>
   <p v-if="busy&&!offers.length" class="empty">임무 불러오는 중…</p>
   <p v-else-if="snapshot&&!offers.length" class="empty">새로운 임무를 기다리는 중입니다.</p>
   <article v-for="mission in visibleOffers" :key="missionSlot(mission)" class="card offer-card" :class="{picked:mission.npcPicked}">
    <div><small>{{getGameField(mission.fieldId)?.label||'일반'}}</small><strong>{{mission.title}}</strong><div class="inline"><span>{{duration(mission.durationMs)}}</span><span>+{{number.format(mission.rewardAmount||0)}} M</span></div></div>
    <span v-if="mission.npcPicked" class="npc-picked" role="status">NPC 수령</span><button v-else :disabled="!snapshot||acceptBusy||active.length>=limit||!clockReady" @click="accept(mission)">수락</button>
   </article>
  </section>
 </main>
</template>
<style scoped>
.simple-board{width:min(100%,560px);height:100%;margin:0 auto;box-sizing:border-box;overflow-y:auto;scrollbar-width:none;padding:18px 14px 30px;color:#e2f5f4;display:flex;flex-direction:column;gap:12px}.simple-board::-webkit-scrollbar{display:none}
header,h2,.inline{display:flex;align-items:center;justify-content:space-between;gap:8px}h1{font-size:21px;margin:0}header>span,h2>span{font-size:11px;color:#87d8d1;font-weight:400}
.summary{display:grid;grid-template-columns:1fr;gap:8px}.summary>div,.board-section{border:1px solid #83d9d033;border-radius:8px;background:#152632;padding:12px}.summary>div{display:flex;align-items:center;justify-content:space-between;gap:10px}.summary small,.card small{color:#a8bdc6;font-size:11px}.summary strong{font-size:19px;font-variant-numeric:tabular-nums;text-align:right;overflow-wrap:anywhere}.summary em{font-style:normal;font-size:12px;color:#83d9d0}
.expand{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid #83d9d033;border-radius:6px;background:#111e2b}.expand>div{display:grid;gap:4px}.expand strong{font-size:12px}.expand small{font-size:11px;color:#a8bdc6}.expand button{border:0;border-radius:6px;background:#83d9d0;color:#142a32;font-weight:700;font-size:12px;padding:9px 13px;min-height:40px;cursor:pointer}.expand button:disabled{opacity:.4;cursor:default}.board-section{display:grid;gap:8px}h2{font-size:14px;margin:0 0 3px}.card{background:#111e2b;border:1px solid #83d9d022;border-radius:6px;padding:10px;display:grid;gap:7px}.card strong{display:block;font-size:13px;line-height:1.4;overflow-wrap:anywhere}.offer-card{grid-template-columns:minmax(0,1fr) auto;align-items:center}.offer-card>div{display:grid;gap:5px}.inline{font-size:11px;color:#adc3cc}.inline>span:last-child{color:#a0e9c7;white-space:nowrap}.offer-card button,.notice button{border:0;border-radius:6px;background:#83d9d0;color:#142a32;font-weight:700;font-size:12px;padding:9px 13px;cursor:pointer;min-height:40px}.offer-card button:disabled{opacity:.4;cursor:default}.npc-picked{font-size:11px;color:#afc6ce;min-width:52px;text-align:center;padding:9px 5px;border:1px solid #83d9d033;border-radius:6px}.picked{opacity:.75}.empty,.completed,.notice{font-size:11px;color:#a8bdc6;margin:0;line-height:1.6}.completed{color:#a0e9c7}.notice{color:#edcda0}.progress{height:5px;border-radius:5px;background:#30434b;overflow:hidden}.progress i{display:block;height:100%;background:#83d9d0;transition:width .35s}
</style>
