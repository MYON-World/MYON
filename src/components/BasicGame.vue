<script setup>
import { computed,onMounted,onUnmounted,ref,watch } from 'vue'
import { missionProgress,activityRanking,externalPickupCount } from '../game-basic.js'
import { getGameField } from '../game-fields.js'
import { transactGame } from '../game-storage.js'
const props=defineProps({nowMs:{type:Number,required:true},clockReady:Boolean,api:{type:Function,required:true},account:{type:String,default:''},login:{type:Function,required:true},loginBusy:Boolean,loginError:String})
const state=ref(null),busy=ref(false),error=ref('')
const offers=ref([]),boardBusy=ref(false),boardError=ref(''),acceptBusy=ref(false),acceptError=ref('')
const refreshAt=ref(0),sortOrder=ref('server'),pickupCount=ref(0)
const sortedOffers=computed(()=>sortOrder.value==='server'?offers.value:[...offers.value].sort((a,b)=>sortOrder.value==='short'?a.durationMs-b.durationMs:b.durationMs-a.durationMs))
const ranking=computed(()=>activityRanking(state.value))
let disposed=false,boardFetchedAt=0,afterLogin=null
const number=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2})
const km=value=>number.format(value/1000)+' km'
const weight=value=>value>=1000?number.format(value/1000)+' t':number.format(value)+' kg'
function duration(ms){
 const sec=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=sec%60
 return [d?d+'일':'',h?h+'시간':'',m?m+'분':'',s||!d&&!h&&!m?s+'초':''].filter(Boolean).join(' ')
}
function info(mission){return [mission.weightKg?weight(mission.weightKg):'',mission.distanceM?km(mission.distanceM):'',duration(mission.durationMs)].filter(Boolean).join(' · ')}
const progress=computed(()=>missionProgress(state.value?.active,props.clockReady?props.nowMs:null))
const now=()=>props.clockReady?props.nowMs:null
async function save(command={type:'load'}){
 const saved=await transactGame({...command,nowMs:now()})
 if(!disposed)state.value=saved
 return saved
}
async function update(){
 if(busy.value||acceptBusy.value||disposed)return
 busy.value=true;error.value=''
 try{await save()}catch{if(!disposed)error.value='게임 저장소를 확인하지 못했습니다. 다시 시도해 주세요.'}
 finally{if(!disposed)busy.value=false}
}
async function loadBoard(force=false){
 if(boardBusy.value||disposed||(!force&&Date.now()-boardFetchedAt<30000))return
 boardBusy.value=true;boardError.value='';boardFetchedAt=Date.now()
 try{
  const data=await props.api('/api/game-missions')
  if(!Array.isArray(data.missions)||!Number.isFinite(data.refreshAtMs))throw Error('invalid')
  if(!disposed){
    const count=externalPickupCount(offers.value,data.missions,[state.value?.active?.id,state.value?.lastCompleted?.id,state.value?.pendingServerMission?.missionId])
    if(count)pickupCount.value=count
    offers.value=data.missions;refreshAt.value=data.refreshAtMs
  }
 }catch{if(!disposed){boardError.value='서버 임무를 불러오지 못했습니다. 다시 확인해 주세요.';offers.value=[];refreshAt.value=0;pickupCount.value=0}}
 finally{if(!disposed)boardBusy.value=false}
}
async function submitPending(pending){
 if(!pending)return
 if(!props.account){props.login();return}
 if(pending.account!==props.account){acceptError.value='임무를 요청한 계정으로 로그인해 주세요.';return}
 try{
  const data=await props.api('/api/game-missions/accept',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({missionId:pending.missionId,requestId:pending.requestId})})
  if(data.mission?.id!==pending.missionId||data.mission?.requestId!==pending.requestId)throw Error('invalid receipt')
  const saved=await save({type:'server-confirm',mission:data.mission})
  if(saved.pendingServerMission)throw Error('save pending')
  await loadBoard(true)
 }catch(e){
  if(e.status===409||e.status===400){
   await save({type:'server-reject',requestId:pending.requestId})
   acceptError.value=e.status===409?'NPC가 해당 임무를 이미 수령했습니다. 다른 임무를 선택해 주세요.':'임무 요청을 확인하지 못했습니다. 다른 임무를 선택해 주세요.'
   await loadBoard(true)
  }else if(e.status===401)acceptError.value='로그인이 만료되었습니다. 다시 로그인해 주세요.'
  else acceptError.value='서버 수락을 확인하지 못했습니다. 다시 확인해 주세요.'
 }
}
function loginOnly(){afterLogin=null;props.login()}
async function accept(missionId){
 if(disposed||busy.value||acceptBusy.value||!state.value||state.value.active||state.value.pendingServerMission||!props.clockReady)return
 if(!props.account){afterLogin=missionId;props.login();return}
 acceptBusy.value=true;acceptError.value=''
 try{
  const requestId=crypto.randomUUID()
  const saved=await save({type:'server-begin',missionId,requestId,account:props.account})
  if(saved.pendingServerMission?.requestId===requestId)await submitPending(saved.pendingServerMission)
 }catch{if(!disposed)acceptError.value='임무 요청을 저장하지 못했습니다. 다시 시도해 주세요.'}
 finally{if(!disposed)acceptBusy.value=false}
}
async function retryPending(){
 if(acceptBusy.value||!state.value?.pendingServerMission)return
 if(!props.account){props.login();return}
 acceptBusy.value=true;acceptError.value=''
 try{await submitPending(state.value.pendingServerMission)}catch{acceptError.value='임무 수락을 확인하지 못했습니다.'}
 finally{if(!disposed)acceptBusy.value=false}
}
function onVisible(){if(!document.hidden){void update();void loadBoard()}}
onMounted(async()=>{await update();if(disposed)return;void loadBoard(true);if(state.value?.pendingServerMission&&props.account)void retryPending();document.addEventListener('visibilitychange',onVisible)})
onUnmounted(()=>{disposed=true;document.removeEventListener('visibilitychange',onVisible)})
watch(()=>props.account,account=>{
 if(!account)return
 if(state.value?.pendingServerMission){void retryPending();return}
 if(afterLogin){const id=afterLogin;afterLogin=null;void accept(id)}
})
watch([()=>props.nowMs,()=>props.clockReady],()=>{
 if(!props.clockReady||document.hidden)return
 if(state.value?.active&&props.nowMs>=state.value.active.endsAtMs&&!busy.value&&!acceptBusy.value&&!error.value)void update()
 if(refreshAt.value&&props.nowMs>=refreshAt.value)void loadBoard()
})
</script>

<template>
 <section class="basic-game" aria-label="게임">
  <p v-if="error" class="game-notice" role="alert">{{ error }} <button type="button" @click="update()">다시 시도</button></p>
  <p v-if="!state&&!error" class="game-notice" role="status">게임 데이터 불러오는 중…</p>
  <template v-if="state">
   <section class="game-section" aria-label="전체 운영 현황">
    <div class="status-heading"><h2>운영 현황</h2><span class="dev-tag">개발 중</span></div>
    <p v-if="!ranking.length" class="game-empty">임무를 완료하면 분야별 실적이 표시됩니다.</p>
    <ol v-else class="activity-ranking">
      <li v-for="(item,index) in ranking" :key="item.id">
        <span class="rank-index">{{ index+1 }}</span><strong>{{item.label}}</strong>
        <span class="rank-count">{{number.format(item.count)}}건</span>
        <span class="rank-percent">{{ number.format(item.percent) }}%</span>
      </li>
    </ol>
   </section>
   <section class="game-section" aria-label="서버 임무판">
    <div class="status-heading"><h2>서버 임무판 <small>0단계</small></h2><button type="button" class="mission-refresh" :disabled="boardBusy" @click="loadBoard(true)">새로고침</button></div>
    <div class="mission-auth">
      <button v-if="!account" type="button" class="mission-login" :disabled="loginBusy" @click="loginOnly">{{loginBusy?'로그인 중…':'Google 로그인'}}</button>
      <span v-if="account" class="mission-login-status" role="status">로그인 완료</span>
      <small v-else>임무를 수락하려면 로그인해 주세요.</small>
    </div>
    <p v-if="loginError&&!account" class="game-notice" role="alert">{{loginError}}</p>
    <p v-if="boardError" class="game-notice" role="alert">{{boardError}}</p>
    <p v-if="acceptError" class="game-notice" role="alert">{{acceptError}}</p>
    <p v-if="state.pendingServerMission" class="game-notice">수락 확인 대기 중 <button type="button" :disabled="acceptBusy||loginBusy" @click="retryPending">다시 확인</button></p>
    <p v-if="pickupCount" class="npc-pickup" role="status">NPC가 임무 {{pickupCount}}건을 수령했습니다.</p>
    <div class="mission-sort"><label for="mission-sort">정렬</label><select id="mission-sort" v-model="sortOrder"><option value="server">기본순</option><option value="short">소요 시간 짧은 순</option><option value="long">소요 시간 긴 순</option></select></div>
    <p v-if="boardBusy&&!offers.length" class="game-empty">서버 임무 확인 중…</p>
    <p v-else-if="!offers.length&&!boardError" class="game-empty">현재 제공되는 임무가 없습니다.</p>
    <article v-for="mission in sortedOffers" :key="mission.id" class="mission-card">
      <div><div class="mission-field">{{getGameField(mission.fieldId)?.label||'임무'}}</div><strong>{{mission.title}}</strong><div class="mission-info">{{info(mission)}}</div></div>
      <button type="button" :disabled="acceptBusy||loginBusy||busy||!!state.active||!!state.pendingServerMission||!clockReady" @click="accept(mission.id)">수락</button>
    </article>
   </section>
   <section class="game-section" aria-label="진행 중인 임무">
    <h2>진행 중인 임무</h2>
    <article v-if="state.active" class="active-mission">
     <div class="mission-line"><strong>{{ state.active.title }}</strong><span class="mission-running">진행 중</span></div>
     <div class="mission-info">{{ getGameField(state.active.fieldId)?.label }} · {{ info(state.active) }}</div>
     <progress :value="progress.percent" max="100" aria-label="임무 진행률"></progress>
     <div class="mission-line mission-info"><span>{{ clockReady?duration(progress.remainingMs)+' 남음':'서버 시간 확인 중' }}</span><span>{{ progress.percent }}%</span></div>
    </article>
    <p v-else class="game-empty">{{ state.lastCompleted?state.lastCompleted.title+' 완료':'진행 중인 임무 없음' }}</p>
   </section>
   <small class="save-note">표준시간 기반 · 이 기기에 자동 저장</small>
  </template>
 </section>
</template>

<style scoped>
.basic-game { max-width:760px; margin:auto; padding:20px 16px 28px; display:flex; flex-direction:column; gap:14px; color:#e2f5f4; }
.status-heading,.mission-line { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.status-heading h2 { margin:0 0 10px; }
.dev-tag { font-size:11px; line-height:1; padding:5px 8px; border:1px solid #e7bb6e66; color:#f6cf8a; border-radius:5px; white-space:nowrap; }
.game-section { border:1px solid #ffffff19; background:#152632; border-radius:10px; padding:14px; }
.game-section h2 { font-size:15px; margin:0 0 10px; }
.game-section h2 small { font-size:11px; color:#9fb8c5; font-weight:400; margin-left:5px; }
.mission-info { font-size:12px; color:#b9c9d4; line-height:1.5; }
.activity-ranking { list-style:none; margin:4px 0 0; padding:0; }
.activity-ranking li { display:grid; grid-template-columns:24px minmax(0,1fr) auto 58px; align-items:center; gap:8px; padding:8px 0; border-bottom:1px solid #ffffff12; font-size:13px; }
.activity-ranking li:last-child { border:0; }
.rank-index,.rank-percent { color:#9fb8c5; font-variant-numeric:tabular-nums; }
.rank-count,.rank-percent { text-align:right; white-space:nowrap; }
.rank-count { font-weight:600; color:#83d9d0; }
.game-empty,.game-notice { font-size:13px; color:#b9c9d4; margin:8px 0; }
.mission-card,.active-mission { border:1px solid #8daebc40; background:#192c39; padding:12px; border-radius:8px; }
.mission-card { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:7px; }
.mission-card strong,.active-mission strong { font-size:14px; font-weight:650; }
.mission-info { margin-top:4px; font-variant-numeric:tabular-nums; }
.mission-running { font-size:12px; color:#83d9d0; }
.active-mission progress { display:block; width:100%; height:8px; margin:10px 0; accent-color:#83d9d0; }
.mission-card button,.game-notice button { border:1px solid #83d9d077; border-radius:7px; min-height:38px; background:#83d9d0; color:#0e252c; padding:7px 13px; font:inherit; font-weight:650; flex-shrink:0; cursor:pointer; }
.mission-card button:disabled { opacity:.45; cursor:not-allowed; }
.save-note { font-size:11px; text-align:center; color:#91aab7; }
.mission-auth { display:flex; flex-wrap:wrap; align-items:center; gap:9px; margin:2px 0 10px; }
.mission-auth small { color:#b9c9d4; font-size:12px; }
.mission-login { min-height:38px; padding:7px 12px; border-radius:7px; border:1px solid #83d9d0; background:#83d9d0; color:#0e252c; font:inherit; font-weight:650; cursor:pointer; }
.mission-login:disabled { opacity:.5; cursor:not-allowed; }
.mission-login-status { font-size:12px; color:#83d9d0; }
.mission-refresh { color:#83d9d0; background:transparent; border:0; font:inherit; font-size:12px; cursor:pointer; }
.mission-refresh:disabled { opacity:.5; }
.npc-pickup { margin:6px 0; color:#9fb8c5; font-size:12px; }
.mission-sort { display:flex; align-items:center; justify-content:flex-end; gap:8px; font-size:12px; color:#b9c9d4; margin:8px 0; }
.mission-sort select { font:inherit; color:#e2f5f4; background:#192c39; border:1px solid #8daebc66; border-radius:6px; padding:8px; }
.mission-field { font-size:11px; color:#83d9d0; margin-bottom:3px; }
</style>
