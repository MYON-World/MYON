import {findCity} from './world-regions.js'
export const PROFILE_KEY='myon.player.v1'
export function validateProfile(input){
 const city=findCity(input?.cityId),name=typeof input?.name==="string"?input.name.trim():""
 if(!city)return {error:"시작 도시를 선택해 줘."}
 if(!name||name.length>24)return {error:"캐릭터 이름을 1~24자로 입력해 줘."}
 if(!["male","female","unspecified"].includes(input.gender))return {error:"성별을 선택해 줘."}
 const age=Number(input.age)
 if(input.age===""||!Number.isInteger(age)||age<1||age>120)return {error:"나이는 1~120세 사이의 정수로 입력해 줘."}
 return {profile:{cityId:city.id,name,gender:input.gender,age,facility:"administrative-welfare-center"}}
}

export function loadProfile(storage){
 try{const raw=JSON.parse((storage??globalThis.localStorage).getItem(PROFILE_KEY));if(raw?.version!==1)return null;return validateProfile(raw.profile).profile??null}catch{return null}
}

export function saveProfile(input,storage){
 const result=validateProfile(input);if(result.error)return result
 try{(storage??globalThis.localStorage).setItem(PROFILE_KEY,JSON.stringify({version:1,profile:result.profile}));return result}catch{return {error:"정보를 저장할 수 없어. 브라우저 저장소를 확인하고 다시 시도해 줘."}}
}

// Session only: existing persisted profiles are left untouched while saving is disabled.
export function createSessionProfile(input) {
 const result=validateProfile(input)
 if(result.error)return result
 const p=result.profile
 return {profile:{...p,residenceCityId:p.cityId,currentCityId:p.cityId}}
}

// A transfer can only register the city of the administrative welfare center actually visited.
export function changeResidence(player,targetCityId) {
 if(!player || !findCity(targetCityId) || player.currentCityId!==targetCityId || player.facility!=='administrative-welfare-center')return {error:'변경할 도시의 행정복지센터에서 전입 등록해 줘.'}
 return {profile:{...player,residenceCityId:targetCityId}}
}
