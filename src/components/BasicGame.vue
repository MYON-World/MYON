<script setup>
import { computed,onMounted,onUnmounted,ref,watch } from 'vue'
import { missionProgress,fieldOffers,activityRanking } from '../game-basic.js'
import { fieldCategories,getGameField,gameFields } from '../game-fields.js'
import { transactGame } from '../game-storage.js'
const props=defineProps({nowMs:{type:Number,required:true},clockReady:Boolean})
const state=ref(null),busy=ref(false),error=ref('')
const ranking=computed(()=>activityRanking(state.value))
const categoryId=ref(''),groupId=ref(''),fieldId=ref('')
const groups=computed(()=>fieldCategories.find(c=>c.id===categoryId.value)?.groups||[])
const fields=computed(()=>groups.value.find(g=>g.id===groupId.value)?.fields||[])
const field=computed(()=>getGameField(fieldId.value))
const offers=computed(()=>state.value?fieldOffers(state.value,fieldId.value):[])
function setCategory(){groupId.value=groups.value[0]?.id||'';setGroup()}
function setGroup(){fieldId.value=fields.value[0]?.id||''}
let disposed=false
const number=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2})
const km=value=>number.format(value/1000)+' km'
const weight=value=>value>=1000?number.format(value/1000)+' t':number.format(value)+' kg'
function duration(ms){
 const sec=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60
 return [h?h+'시간':'',m?m+'분':'',s||!h&&!m?s+'초':''].filter(Boolean).join(' ')
}
function info(mission){return [mission.weightKg?weight(mission.weightKg):'',mission.distanceM?km(mission.distanceM):'',duration(mission.durationMs)].filter(Boolean).join(' · ')}
const progress=computed(()=>missionProgress(state.value?.active,props.clockReady?props.nowMs:null))
async function update(type='load',missionId=null){
 if(busy.value||disposed||(type==='accept'&&!props.clockReady))return
 busy.value=true;error.value=''
 try{const saved=await transactGame({type,missionId,fieldId:fieldId.value,nowMs:props.clockReady?props.nowMs:null});if(!disposed)state.value=saved}
 catch{if(!disposed)error.value='게임 저장소를 확인하지 못했습니다. 다시 시도해 주세요.'}
 finally{if(!disposed)busy.value=false}
}
function onVisible(){if(!document.hidden)void update()}
onMounted(()=>{void update();document.addEventListener('visibilitychange',onVisible)})
onUnmounted(()=>{disposed=true;document.removeEventListener('visibilitychange',onVisible)})
watch([()=>props.nowMs,()=>props.clockReady],()=>{if(props.clockReady&&state.value?.active&&props.nowMs>=state.value.active.endsAtMs&&!busy.value&&!error.value)void update()})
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
   <section class="game-section" aria-label="분야 선택">
    <h2>분야 선택 <small>{{ gameFields.length }}개 분야</small></h2>
    <div class="field-selects">
     <label>대분류<select v-model="categoryId" @change="setCategory"><option value="">분야 선택</option><option v-for="c in fieldCategories" :key="c.id" :value="c.id">{{c.label}}</option></select></label>
     <label>중분류<select v-model="groupId" :disabled="!categoryId" @change="setGroup"><option v-if="!groupId" value="">중분류 선택</option><option v-for="g in groups" :key="g.id" :value="g.id">{{g.label}}</option></select></label>
     <label>소분류<select v-model="fieldId" :disabled="!groupId"><option v-if="!fieldId" value="">소분류 선택</option><option v-for="f in fields" :key="f.id" :value="f.id">{{f.label}}</option></select></label>
    </div>
    <p v-if="field" class="stage-label">{{ field?.label }} · 0단계 · 완료 {{ state.fieldCounts[fieldId]||0 }}건</p>
   </section>
   <section class="game-section" aria-label="신규 임무">
    <h2>신규 임무 <small>개인 · 0단계</small></h2>
    <p v-if="!fieldId" class="game-empty">분야를 선택하면 임무를 확인할 수 있습니다.</p>
    <article v-for="mission in offers" :key="mission.id" class="mission-card">
     <div><strong>{{mission.title}}</strong><div class="mission-info">{{info(mission)}}</div></div>
     <button type="button" :disabled="busy||!!state.active||!clockReady" @click="update('accept',mission.id)">수락</button>
    </article>
    <p v-if="!clockReady" class="game-notice" role="status">서버 표준시간 확인 중</p>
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
.field-selects { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.field-selects label { display:flex; flex-direction:column; gap:5px; font-size:12px; color:#b9c9d4; min-width:0; }
.field-selects select { min-width:0; width:100%; min-height:37px; background:#192c39; border:1px solid #8daebc55; border-radius:6px; color:#e2f5f4; padding:6px; font:inherit; }
.stage-label { color:#83d9d0; font-size:12px; margin:8px 0 0; }
@media(max-width:400px){.field-selects{grid-template-columns:1fr 1fr}.field-selects label:last-child{grid-column:1/-1}}
</style>
