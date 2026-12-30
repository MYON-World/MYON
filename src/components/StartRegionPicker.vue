<script setup>
import {computed,onMounted,onUnmounted,ref,watch} from 'vue'
const props=defineProps({modelValue:{type:String,default:''},readonly:Boolean,disabled:Boolean})
const emit=defineEmits(['update:modelValue'])
const base=import.meta.env.BASE_URL+'data/myon/world/kr/'
const provinces=ref([]),rows=ref([]),province=ref(''),path=ref([]),loading=ref(false),error=ref('')
const map=computed(()=>new Map(rows.value.map(row=>[row[0],row])))
const children=parent=>rows.value.filter(row=>row[1]===parent)
const levels=computed(()=>{
 const result=[]
 if(!province.value||!rows.value.length)return result
 let parent=province.value
 for(let depth=0;depth<5;depth++){
  const options=children(parent)
  if(!options.length)break
  const selected=path.value[depth]||''
  result.push({parent,options,selected,label:options.every(row=>row[3]==='eup-myeon-dong')?'읍·면·동':'시·군·구'})
  if(!selected||!options.some(row=>row[0]===selected)||map.value.get(selected)?.[3]==='eup-myeon-dong')break
  parent=selected
 }
 return result
})
const fullName=computed(()=>{
 let code=props.modelValue,names=[],seen=new Set()
 while(code&&!seen.has(code)){
  const row=map.value.get(code)
  if(!row)return ''
  seen.add(code);names.unshift(row[2]);code=row[1]
 }
 return names.join(' ')
})
let generation=0,disposed=false
async function getJson(url){
 const r=await fetch(url)
 if(!r.ok)throw Error('지역 데이터')
 return r.json()
}
async function loadProvince(code,leaf=''){
 const current=++generation
 province.value=code;path.value=[];rows.value=[];error.value=''
 if(!code){loading.value=false;return}
 const file=provinces.value.find(p=>p.code===code)?.file
 if(!/^\d{2}\.json$/.test(file||'')){error.value='지역을 찾지 못했습니다.';return}
 loading.value=true
 try{
  const data=await getJson(base+file)
  if(disposed||current!==generation)return
  if(!Array.isArray(data))throw Error('지역 데이터')
  rows.value=data
  if(leaf){
   let currentCode=leaf,selected=[]
   while(currentCode&&currentCode!==code&&selected.length<5){
    const row=data.find(item=>item[0]===currentCode)
    if(!row)break
    selected.unshift(currentCode);currentCode=row[1]
   }
   if(currentCode===code)path.value=selected
  }
 }catch{if(!disposed&&current===generation)error.value='지역 데이터를 불러오지 못했습니다.'}
 finally{if(!disposed&&current===generation)loading.value=false}
}
async function init(){
 error.value='';loading.value=true
 try{
  const data=await getJson(base+'index.json')
  if(disposed)return
  provinces.value=data.provinces
  const leaf=props.modelValue
  const code=leaf?provinces.value.find(p=>p.code.slice(0,2)===leaf.slice(0,2))?.code:province.value
  if(code)await loadProvince(code,leaf)
 }catch{if(!disposed)error.value='지역 목록을 불러오지 못했습니다.'}
 finally{if(!disposed)loading.value=false}
}
function changeProvince(code){emit('update:modelValue','');void loadProvince(code)}
function choose(depth,code){
 path.value=[...path.value.slice(0,depth),code]
 emit('update:modelValue',map.value.get(code)?.[3]==='eup-myeon-dong'?code:'')
}
onMounted(init)
onUnmounted(()=>{disposed=true;++generation})
watch(()=>props.modelValue,code=>{
 if(props.readonly&&code&&provinces.value.length){const p=provinces.value.find(p=>p.code.slice(0,2)===code.slice(0,2));if(p)void loadProvince(p.code,code)}
})
</script>
<template>
 <div class="region-picker">
  <template v-if="readonly">
   <span v-if="fullName">{{fullName}}</span>
   <span v-else-if="loading">지역 확인 중…</span>
   <span v-else>{{modelValue}}</span>
  </template>
  <template v-else>
   <label for="start-province">시·도</label>
   <select id="start-province" :value="province" :disabled="disabled||!provinces.length" @change="changeProvince($event.target.value)">
    <option value="">시·도 선택</option>
    <option v-for="p in provinces" :key="p.code" :value="p.code">{{p.name}}</option>
   </select>
   <template v-for="(level,i) in levels" :key="level.parent">
    <label :for="'start-region-'+i">{{level.label}}</label>
    <select :id="'start-region-'+i" :value="level.selected" :disabled="disabled||loading" @change="choose(i,$event.target.value)">
     <option value="">{{level.label}} 선택</option>
     <option v-for="row in level.options" :key="row[0]" :value="row[0]">{{row[2]}}</option>
    </select>
   </template>
   <small v-if="loading">지역 불러오는 중…</small>
  </template>
  <small v-if="error" role="alert">{{error}} <button type="button" @click="init">다시 시도</button></small>
 </div>
</template>
<style scoped>
.region-picker { display:grid; gap:7px; min-width:0; }
.region-picker label,.region-picker small { font-size:12px; color:#b9c9d4; }
.region-picker select { min-height:42px; width:100%; border:1px solid #8daebc66; border-radius:7px; padding:8px 10px; font:inherit; color:inherit; background:#111e2b; }
.region-picker button { border:0; border-radius:5px; padding:5px 8px; background:#83d9d0; color:#0e252c; }
</style>
