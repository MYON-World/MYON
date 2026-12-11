<script setup>
import { computed, ref, watch } from 'vue'
import { regions, findCity } from '../world-regions.js'
import { fields, CENTER, fieldStatus, developField, enterField, returnToCenter, moveCity, performField, actionCount } from '../field-functions.js'
const props=defineProps({player:{type:Object,required:true},state:{type:Object,required:true}})
const emit=defineEmits(['profile','state'])
const selected=ref('')
const message=ref('')
const showDevelopment=ref(false)
const targetRegion=ref('')
const targetCity=ref('')
const facilityTarget=ref('')
const city=computed(()=>findCity(props.player.currentCityId))
const available=computed(()=>fields.filter(f=>['basic','specialty','developed'].includes(fieldStatus(props.state,city.value.id,f.name))))
const undeveloped=computed(()=>fields.filter(f=>fieldStatus(props.state,city.value.id,f.name)==='undeveloped'))
const current=computed(()=>available.value.find(f=>f.name===selected.value))
const destinations=computed(()=>regions.find(r=>r.id===targetRegion.value)?.cities.filter(c=>c.id!==city.value.id)??[])
const label=name=>({specialty:'특화',basic:'공통',developed:'개발 완료'}[fieldStatus(props.state,city.value.id,name)]??'')
watch(()=>props.player.currentCityId,()=>{selected.value='';targetRegion.value='';targetCity.value='';facilityTarget.value='';showDevelopment.value=false})
watch(targetRegion,()=>{targetCity.value=''})
function choose(name){
 const r=enterField(props.state,props.player,name)
 if(r.error){message.value=r.error;return}
 selected.value=name
 emit('profile',r.profile)
 message.value=''
}
function center(){
 emit('profile',returnToCenter(props.player))
 selected.value=''
 message.value=''
}
function develop(name){
 const r=developField(props.state,props.player,name)
 message.value=r.error??r.message
 if(!r.error)emit('state',r.state)
}
function act(action){
 const r=performField(props.state,props.player,selected.value,action)
 message.value=r.error??r.message
 if(!r.error){emit('state',r.state);emit('profile',r.profile)}
}
function travel(){
 const r=moveCity(props.player,targetCity.value)
 message.value=r.error??r.message
 if(!r.error){selected.value='';emit('profile',r.profile)}
}
function moveFacility(){
 if(facilityTarget.value==='center')center()
 else if(facilityTarget.value)choose(facilityTarget.value)
}
</script>
<template>
  <section class="layout-region content-region" aria-label="분야별 활동">
    <div class="story-heading"><strong>분야별 활동</strong><span class="story-meta">Lv.0</span></div>
    <template v-if="current">
      <div class="story-heading"><strong>{{ current.name }} 리온</strong><span class="story-meta">{{ label(current.name) }}</span></div>
      <template v-if="current.name==='교통'">
        <label class="story-meta">이동할 광역지역
          <select v-model="targetRegion" class="story-action field-select">
            <option value="">지역 선택</option><option v-for="r in regions" :key="r.id" :value="r.id">{{ r.name }}</option>
          </select>
        </label>
        <label class="story-meta">이동할 도시
          <select v-model="targetCity" class="story-action field-select">
            <option value="">도시 선택</option><option v-for="c in destinations" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
        <button class="story-action" type="button" :disabled="!targetCity" @click="travel">도시 이동</button>
        <label class="story-meta">현재 도시의 활동 장소
          <select v-model="facilityTarget" class="story-action field-select">
            <option value="">장소 선택</option><option value="center">행정복지센터</option>
            <option v-for="f in available.filter(f=>f.name!=='교통'&&f.name!=='행정')" :key="f.name" :value="f.name">{{ f.name }} 활동 장소</option>
          </select>
        </label>
        <button class="story-action" type="button" :disabled="!facilityTarget" @click="moveFacility">시설 이동</button>
      </template>
      <template v-else>
        <button v-for="action in current.actions" :key="action" class="wiki-entry" type="button" @click="act(action)">
          <span>{{ action }}</span><small>{{ actionCount(state,city.id,current.name,action) }}회</small>
        </button>
      </template>
      <button class="story-action" type="button" @click="center">행정복지센터로 돌아가기</button>
    </template>
    <template v-else>
      <button v-if="player.facility!==CENTER" class="story-action" type="button" @click="center">행정복지센터로 돌아가기</button>
      <button v-for="f in available" :key="f.name" class="wiki-entry" type="button" @click="choose(f.name)">
        <span>{{ f.name }}</span><small>{{ label(f.name) }}</small>
      </button>
      <button class="story-action" type="button" :disabled="player.facility!==CENTER" @click="showDevelopment=!showDevelopment">다른 분야 개발{{ showDevelopment?' 닫기':'' }}</button>
      <template v-if="showDevelopment && player.facility===CENTER">
        <button v-for="f in undeveloped" :key="f.name" class="wiki-entry" type="button" @click="develop(f.name)"><span>{{ f.name }}</span><small>개발</small></button>
      </template>
    </template>
    <p v-if="message" class="story-meta" role="status">{{ message }}</p>
  </section>
</template>
<style scoped>
.field-select { display:block; width:100%; margin-top:4px; background:#15212c; color:#f3f6ff; }
</style>
