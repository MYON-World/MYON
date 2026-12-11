import { findCity } from './world-regions.js'
import { changeResidence } from './player-profile.js'

// Lv0 only: deterministic actions, session-scoped results, no rewards or resource accounting.
export const fields = Object.freeze([
  {
    "name": "가구",
    "base": false,
    "actions": [
      "가구 제작"
    ]
  },
  {
    "name": "건설",
    "base": true,
    "actions": [
      "기초 시설 건설",
      "기초 시설 수리"
    ]
  },
  {
    "name": "건축자재",
    "base": false,
    "actions": [
      "건축자재 제작"
    ]
  },
  {
    "name": "게임",
    "base": false,
    "actions": [
      "게임 개발"
    ]
  },
  {
    "name": "경제",
    "base": true,
    "actions": [
      "거래 처리",
      "투자 처리"
    ]
  },
  {
    "name": "고무제품",
    "base": false,
    "actions": [
      "고무제품 제작"
    ]
  },
  {
    "name": "관광",
    "base": false,
    "actions": [
      "관광시설 이용"
    ]
  },
  {
    "name": "광학기기",
    "base": false,
    "actions": [
      "광학기기 제작"
    ]
  },
  {
    "name": "교육",
    "base": true,
    "actions": [
      "기초 학습"
    ]
  },
  {
    "name": "교통",
    "base": true,
    "actions": [
      "도시 이동",
      "시설 이동"
    ]
  },
  {
    "name": "국방기술",
    "base": false,
    "actions": [
      "기초 방위기술 연구"
    ]
  },
  {
    "name": "귀금속",
    "base": false,
    "actions": [
      "장신구 제작"
    ]
  },
  {
    "name": "금속가공",
    "base": false,
    "actions": [
      "금속제품 제작"
    ]
  },
  {
    "name": "금융",
    "base": false,
    "actions": [
      "기초 금융거래"
    ]
  },
  {
    "name": "금형",
    "base": false,
    "actions": [
      "금형 제작"
    ]
  },
  {
    "name": "기계부품",
    "base": false,
    "actions": [
      "기계부품 제작"
    ]
  },
  {
    "name": "기계제조",
    "base": false,
    "actions": [
      "기계 제작"
    ]
  },
  {
    "name": "기술",
    "base": true,
    "actions": [
      "기술 연구",
      "시제품 개발"
    ]
  },
  {
    "name": "나노소재",
    "base": false,
    "actions": [
      "나노소재 개발"
    ]
  },
  {
    "name": "농산물유통",
    "base": false,
    "actions": [
      "농산물 공급"
    ]
  },
  {
    "name": "농업",
    "base": false,
    "actions": [
      "작물 재배",
      "작물 수확"
    ]
  },
  {
    "name": "농업기계",
    "base": false,
    "actions": [
      "농기계 제작"
    ]
  },
  {
    "name": "도자기",
    "base": false,
    "actions": [
      "도자기 제작"
    ]
  },
  {
    "name": "디스플레이",
    "base": false,
    "actions": [
      "표시장치 제작"
    ]
  },
  {
    "name": "로봇",
    "base": false,
    "actions": [
      "로봇 제작"
    ]
  },
  {
    "name": "문화",
    "base": true,
    "actions": [
      "공연 개최",
      "전시 개최"
    ]
  },
  {
    "name": "문화유산",
    "base": false,
    "actions": [
      "해당 도시의 유산 탐방"
    ]
  },
  {
    "name": "문화콘텐츠",
    "base": false,
    "actions": [
      "콘텐츠 제작"
    ]
  },
  {
    "name": "물류",
    "base": true,
    "actions": [
      "물품 운송",
      "물품 보관"
    ]
  },
  {
    "name": "바이오",
    "base": false,
    "actions": [
      "생물학 연구"
    ]
  },
  {
    "name": "반도체",
    "base": false,
    "actions": [
      "반도체 제작"
    ]
  },
  {
    "name": "산업",
    "base": true,
    "actions": [
      "기본 제품 제작"
    ]
  },
  {
    "name": "상업",
    "base": false,
    "actions": [
      "상품 거래"
    ]
  },
  {
    "name": "생태산업",
    "base": false,
    "actions": [
      "생태환경 관리"
    ]
  },
  {
    "name": "생활서비스",
    "base": false,
    "actions": [
      "생활서비스 제공"
    ]
  },
  {
    "name": "석유화학",
    "base": false,
    "actions": [
      "석유화학제품 생산"
    ]
  },
  {
    "name": "섬유",
    "base": false,
    "actions": [
      "섬유 생산"
    ]
  },
  {
    "name": "소프트웨어",
    "base": false,
    "actions": [
      "프로그램 개발"
    ]
  },
  {
    "name": "수산물가공",
    "base": false,
    "actions": [
      "수산제품 제작"
    ]
  },
  {
    "name": "수산업",
    "base": false,
    "actions": [
      "어획"
    ]
  },
  {
    "name": "수자원",
    "base": true,
    "actions": [
      "급수 처리",
      "배수 처리"
    ]
  },
  {
    "name": "시멘트",
    "base": false,
    "actions": [
      "시멘트 생산"
    ]
  },
  {
    "name": "식량",
    "base": true,
    "actions": [
      "재배",
      "수확",
      "식량 생산"
    ]
  },
  {
    "name": "식품가공",
    "base": false,
    "actions": [
      "식품 제작"
    ]
  },
  {
    "name": "안전",
    "base": true,
    "actions": [
      "안전점검",
      "위험요소 제거"
    ]
  },
  {
    "name": "에너지",
    "base": false,
    "actions": [
      "에너지 생산"
    ]
  },
  {
    "name": "연구개발",
    "base": false,
    "actions": [
      "기초 기술 연구"
    ]
  },
  {
    "name": "우주기술",
    "base": false,
    "actions": [
      "우주기술 기초 연구"
    ]
  },
  {
    "name": "의료",
    "base": true,
    "actions": [
      "진료",
      "치료"
    ]
  },
  {
    "name": "의료기기",
    "base": false,
    "actions": [
      "의료기기 제작"
    ]
  },
  {
    "name": "의류",
    "base": false,
    "actions": [
      "의류 제작"
    ]
  },
  {
    "name": "의생명",
    "base": false,
    "actions": [
      "생명과학 연구"
    ]
  },
  {
    "name": "이차전지",
    "base": false,
    "actions": [
      "전지 제작"
    ]
  },
  {
    "name": "인공지능",
    "base": false,
    "actions": [
      "AI 모델 개발"
    ]
  },
  {
    "name": "인구",
    "base": true,
    "actions": [
      "인구 현황 조사"
    ]
  },
  {
    "name": "자동차",
    "base": false,
    "actions": [
      "자동차 제작"
    ]
  },
  {
    "name": "자동차부품",
    "base": false,
    "actions": [
      "자동차부품 제작"
    ]
  },
  {
    "name": "자원",
    "base": true,
    "actions": [
      "자원 탐사",
      "자원 채취"
    ]
  },
  {
    "name": "자원채굴",
    "base": false,
    "actions": [
      "광석 채취"
    ]
  },
  {
    "name": "전력",
    "base": true,
    "actions": [
      "발전",
      "전력 공급"
    ]
  },
  {
    "name": "전시산업",
    "base": false,
    "actions": [
      "전시 개최"
    ]
  },
  {
    "name": "전자기기",
    "base": false,
    "actions": [
      "전자기기 설계",
      "전자기기 제작",
      "전자기기 시험"
    ]
  },
  {
    "name": "전자부품",
    "base": false,
    "actions": [
      "전자부품 제작"
    ]
  },
  {
    "name": "정밀기기",
    "base": false,
    "actions": [
      "정밀기기 제작"
    ]
  },
  {
    "name": "정보",
    "base": true,
    "actions": [
      "자료 수집",
      "자료 기록"
    ]
  },
  {
    "name": "정보기술",
    "base": false,
    "actions": [
      "정보시스템 구축"
    ]
  },
  {
    "name": "조선",
    "base": false,
    "actions": [
      "선박 설계",
      "선박 기초 시제품 제작"
    ]
  },
  {
    "name": "주거",
    "base": true,
    "actions": [
      "주택 이용",
      "주택 관리"
    ]
  },
  {
    "name": "철강",
    "base": false,
    "actions": [
      "강재 생산"
    ]
  },
  {
    "name": "첨단소재",
    "base": false,
    "actions": [
      "신소재 개발"
    ]
  },
  {
    "name": "축산업",
    "base": false,
    "actions": [
      "가축 사육"
    ]
  },
  {
    "name": "출판",
    "base": false,
    "actions": [
      "출판물 제작"
    ]
  },
  {
    "name": "탄소소재",
    "base": false,
    "actions": [
      "탄소소재 제작"
    ]
  },
  {
    "name": "통신",
    "base": true,
    "actions": [
      "통신망 연결",
      "통신망 복구"
    ]
  },
  {
    "name": "피혁",
    "base": false,
    "actions": [
      "가죽제품 제작"
    ]
  },
  {
    "name": "한방산업",
    "base": false,
    "actions": [
      "한방제품 제작"
    ]
  },
  {
    "name": "항공기제조",
    "base": false,
    "actions": [
      "항공기 설계",
      "항공기 기초 시제품 제작"
    ]
  },
  {
    "name": "행정",
    "base": true,
    "actions": [
      "유저 등록 확인",
      "전입 등록",
      "민원 처리"
    ]
  },
  {
    "name": "화장품",
    "base": false,
    "actions": [
      "화장품 제작"
    ]
  },
  {
    "name": "화학",
    "base": false,
    "actions": [
      "화학제품 제작"
    ]
  },
  {
    "name": "환경",
    "base": true,
    "actions": [
      "환경 정화",
      "폐기물 처리"
    ]
  }
].map(f=>Object.freeze({...f,actions:Object.freeze(f.actions)})))
const byName=new Map(fields.map(f=>[f.name,f]))
export const CENTER='administrative-welfare-center'
export function createFieldState(){return {developed:{},results:{}}}
export function fieldStatus(state,cityId,name){
 const city=findCity(cityId),field=byName.get(name)
 if(!city||!field)return 'locked'
 if(city.specialties.includes(name))return 'specialty'
 if(field.base)return 'basic'
 if(name==='문화유산')return 'locked'
 return state.developed[cityId]?.includes(name)?'developed':'undeveloped'
}
export function facilityName(player){
 if(player?.facility===CENTER)return '행정복지센터'
 const name=player?.facility?.startsWith('field:')?player.facility.slice(6):''
 return byName.has(name)?name+' 활동 장소':''
}
export function developField(state,player,name){
 if(!player||player.facility!==CENTER||fieldStatus(state,player.currentCityId,name)!=='undeveloped')return {state,error:'해당 분야를 개발할 수 없습니다.'}
 const id=player.currentCityId
 return {state:{...state,developed:{...state.developed,[id]:[...(state.developed[id]??[]),name]}},message:name+' 기본 활동 개방'}
}
export function enterField(state,player,name){
 if(!player||!['basic','specialty','developed'].includes(fieldStatus(state,player.currentCityId,name)))return {error:'현재 도시에서 이용할 수 없는 분야입니다.'}
 return {profile:{...player,facility:name==='행정'?CENTER:'field:'+name}}
}
export function returnToCenter(player){return player&&findCity(player.currentCityId)?{...player,facility:CENTER}:player}
export function moveCity(player,targetCityId){
 if(!player||player.facility!=='field:교통'||!findCity(targetCityId)||targetCityId===player.currentCityId)return {error:'교통 활동 장소에서 다른 도시를 선택해 주세요.'}
 return {profile:{...player,currentCityId:targetCityId,facility:CENTER},message:findCity(targetCityId).name+' 도착'}
}
export function actionCount(state,cityId,name,action){return state.results[cityId]?.[name]?.[action]??0}
export function performField(state,player,name,action){
 const field=byName.get(name),cityId=player?.currentCityId
 if(!field?.actions.includes(action)||!['basic','specialty','developed'].includes(fieldStatus(state,cityId,name)))return {state,error:'이용할 수 없는 활동입니다.'}
 if(player.facility!==(name==='행정'?CENTER:'field:'+name))return {state,error:'해당 활동 장소로 이동해 주세요.'}
 if(name==='교통')return {state,error:'이동할 목적지를 선택해 주세요.'}
 let profile=player
 if(name==='행정'&&action==='전입 등록'){
  const r=changeResidence(player,cityId)
  if(r.error)return {state,error:r.error}
  profile=r.profile
 }
 const cityResults=state.results[cityId]??{},fieldResults=cityResults[name]??{}
 const count=(fieldResults[action]??0)+1
 return {profile,state:{...state,results:{...state.results,[cityId]:{...cityResults,[name]:{...fieldResults,[action]:count}}}},message:action+' 완료',count}
}
