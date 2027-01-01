<script setup>
import {ref} from 'vue'
import {NPC_NAME_COUNTS,NPC_SURNAMES,generateNpcNames} from '../npc-name-generator.js'
import {normalizeNpcGeneratorView} from '../game-view-state.js'
const props=defineProps({initialView:Object,assignmentRole:{type:String,default:''},assigning:Boolean,assignmentError:String})
const emit=defineEmits(['confirm'])
const gender=ref('mixed'),surname=ref(''),count=ref(5),candidates=ref([]),selected=ref(null)
function captureView(){return {gender:gender.value,surname:surname.value,count:count.value,candidates:candidates.value.map(candidate=>({...candidate})),selectedName:selected.value?.name||''}}
function restoreView(view){const restored=normalizeNpcGeneratorView(view);if(!restored)return;gender.value=restored.gender;surname.value=restored.surname;count.value=restored.count;candidates.value=restored.candidates;selected.value=candidates.value.find(candidate=>candidate.name===restored.selectedName)||null}
restoreView(props.initialView)
defineExpose({captureView,restoreView})
function generate(){candidates.value=generateNpcNames({gender:gender.value,surname:surname.value,count:count.value});selected.value=null}
</script>
<template>
 <div class="npc-generator">
  <header><h2>NPC 이름 생성기</h2><p>원하는 조건에 맞춰 이름 후보를 생성하세요.</p></header>
  <form class="npc-form" @submit.prevent="generate">
   <label for="npc-gender">성별</label>
   <select id="npc-gender" v-model="gender"><option value="mixed">혼합</option><option value="female">여성</option><option value="male">남성</option></select>
   <label for="npc-surname">성씨</label>
   <select id="npc-surname" v-model="surname"><option value="">랜덤</option><option v-for="name in NPC_SURNAMES" :key="name" :value="name">{{name}}</option></select>
   <label for="npc-count">생성 인원</label>
   <select id="npc-count" v-model.number="count"><option v-for="n in NPC_NAME_COUNTS" :key="n" :value="n">{{n}}명</option></select>
   <button class="npc-generate" type="submit">{{candidates.length?'다시 생성':'이름 생성'}}</button>
  </form>
  <section v-if="candidates.length" aria-label="생성 결과" class="npc-results">
   <h3>생성 결과 <small>{{candidates.length}}명</small></h3>
   <button v-for="candidate in candidates" :key="candidate.name" type="button" class="npc-candidate" :aria-pressed="selected?.name===candidate.name" @click="selected=candidate"><strong>{{candidate.name}}</strong><small>{{candidate.gender==='female'?'여성':'남성'}}</small><span>{{selected?.name===candidate.name?'선택됨':'선택'}}</span></button>
  </section>
  <p v-if="selected" class="npc-selected" role="status">선택한 이름 <strong>{{selected.name}}</strong> · {{selected.gender==='female'?'여성':'남성'}}</p>
  <button v-if="assignmentRole&&selected" class="npc-generate" type="button" :disabled="assigning" @click="emit('confirm',selected)">{{assigning?'배정 중…':'확정 및 '+assignmentRole+' 배정'}}</button>
  <p v-if="assignmentError" class="npc-hint" role="alert">{{assignmentError}}</p>
  <p class="npc-hint">{{assignmentRole?'이름을 확정하면 '+assignmentRole+'에 배정됩니다.':'이름 생성 및 후보 선택을 할 수 있습니다.'}}</p>
 </div>
</template>
<style scoped>
.npc-generator{display:grid;gap:14px;color:#e2f5f4}
header h2,h3,p{margin:0}header h2{font-size:16px}header p,.npc-hint{color:#a9bdc8;font-size:12px;line-height:1.5;margin-top:5px}
.npc-form{display:grid;grid-template-columns:minmax(74px,.65fr) minmax(0,1fr);align-items:center;gap:10px;font-size:13px}
.npc-form select,.npc-generate,.npc-candidate{width:100%;min-height:42px;background:#182c39;border:1px solid #83d9d044;color:#e2f5f4;border-radius:8px;padding:9px 12px;font:inherit}
.npc-generate{grid-column:1/-1;background:#83d9d0;color:#102332;font-weight:700;cursor:pointer}
.npc-results{display:grid;gap:7px}h3{display:flex;align-items:center;justify-content:space-between;font-size:14px}h3 small{font-size:11px;color:#9db4c4;font-weight:400}
.npc-candidate{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:12px;text-align:left;cursor:pointer}.npc-candidate[aria-pressed="true"]{background:#214b50;border-color:#83d9d0}.npc-candidate small,.npc-candidate span{font-size:12px;color:#afd1d2}
.npc-selected{border:1px solid #83d9d055;border-radius:8px;padding:10px;font-size:13px}.npc-selected strong{color:#83d9d0}
</style>
