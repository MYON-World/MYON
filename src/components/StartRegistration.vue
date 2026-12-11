<script setup>
import {computed,ref} from 'vue'
import {regions,findRegion,findCity} from '../world-regions.js'
import {createSessionProfile} from '../player-profile.js'
const emit=defineEmits(['registered'])
const regionId=ref(''),cityId=ref(''),step=ref('region')
const name=ref(''),gender=ref(''),age=ref(''),error=ref('')
const region=computed(()=>findRegion(regionId.value))
const city=computed(()=>findCity(cityId.value))
function pickRegion(id){regionId.value=id;cityId.value='';step.value='city';error.value=''}
function pickCity(id){cityId.value=id;step.value='confirm';error.value=''}
function back(){error.value='';if(step.value==='city'){regionId.value='';step.value='region'}else if(step.value==='confirm'){cityId.value='';step.value='city'}else if(step.value==='register'){step.value='confirm'}}
function register(){const result=createSessionProfile({cityId:cityId.value,name:name.value,gender:gender.value,age:age.value});if(result.error){error.value=result.error;return}emit('registered',result.profile)}
</script>
<template>
 <div class="menu-layout current-layout registration-layout" aria-label="시작 지역 및 유저 등록">
  <section class="layout-region information-region content-region"><div class="story-message"><strong>리온</strong><p>{{ step==='region'?'시작할 지역을 선택해 봐.':step==='city'?'활동을 시작할 도시를 선택해 줘.':step==='confirm'?'이 도시에서 시작할까?':'행정복지센터에서 유저 정보를 등록해 줘.' }}</p></div></section>
  <section v-if="step==='region'" class="layout-region content-region"><div class="story-heading"><strong>지역 선택</strong><span class="story-meta">{{ regions.length }}개</span></div><button v-for="item in regions" :key="item.id" class="wiki-entry registration-option" type="button" @click="pickRegion(item.id)"><span>{{ item.name }}</span><small>{{ item.cities.length }}개 도시</small></button></section>
  <section v-else-if="step==='city'" class="layout-region content-region"><div class="story-heading"><strong>{{ region.name }}</strong><span class="story-meta">도시 선택</span></div><button v-for="item in region.cities" :key="item.id" class="wiki-entry registration-option" type="button" @click="pickCity(item.id)"><span>{{ item.name }}</span><small>›</small></button><button class="story-action" type="button" @click="back">지역 다시 선택</button></section>
  <section v-else-if="step==='confirm'" class="layout-region content-region"><div class="story-block"><p class="story-meta">{{ region.name }}</p><h3>{{ city.name }}</h3><p>특화 분야 · {{ city.specialties.join(' · ') || '미설정' }}</p><p class="story-meta">{{ city.specialties.length?'특화 추가 보상 예정 · 수치 미정':'특화 보상 미설정' }}</p><p>시작 장소 · 행정복지센터</p></div><button class="story-action" type="button" @click="step='register'">행정복지센터 진입</button><button class="story-action" type="button" @click="back">도시 다시 선택</button></section>
  <section v-else class="layout-region content-region"><div class="story-heading"><strong>행정복지센터</strong><span class="story-meta">{{ city.name }}</span></div><form class="registration-form" @submit.prevent="register"><strong>유저 정보 등록</strong><label>캐릭터 이름<input class="wiki-search" v-model="name" maxlength="24" placeholder="이름 입력" required></label><label>성별<select class="wiki-search" v-model="gender" required><option disabled value="">선택</option><option value="male">남성</option><option value="female">여성</option><option value="unspecified">미지정</option></select></label><label>나이<input class="wiki-search" v-model="age" type="number" min="1" max="120" step="1" placeholder="나이 입력" required></label><p v-if="error" role="alert" class="story-status">{{ error }}</p><button class="story-action" type="submit">등록 완료</button></form><button class="story-action" type="button" @click="back">이전</button></section>
 </div>
</template>
