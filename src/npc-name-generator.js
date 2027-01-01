// NPC RION: static Korean name catalogue; generated candidates are not persisted.
export const NPC_SURNAMES=Object.freeze('김 이 박 최 정 강 조 윤 장 임 한 오 서 신 권 황 안 송 류 전 홍 고 문 양 손 배 백 허 유 남 심 노 하 곽 성 차 주 우 민'.split(' '))
const givenNames=Object.freeze({
 female:Object.freeze('서윤 지민 수빈 서연 하윤 지우 민서 다은 예린 나연 채원 예은 유진 하은 소연 지현 수현 지은 지원 은지 혜원 소희 예지 세은 다연 채은 가은 은서 하린 유나 민지 아린 예원 수아 지수 나은 현서 서현 연우 수진'.split(' ')),
 male:Object.freeze('민준 서준 도윤 하준 지호 우진 현우 재민 지훈 준영 정우 수호 민재 현준 성민 동현 태윤 윤재 지환 도현 건우 은우 시우 주원 준서 재훈 민성 상민 승현 영준 태현 현수 진우 유준 도하 정민 다온 승우 명준 준혁'.split(' '))
})
export const NPC_NAME_COUNTS=Object.freeze([1,5,10,20])
export function generateNpcNames({gender='mixed',count=5,surname=''}={},random=Math.random){
 if(!['female','male','mixed'].includes(gender)||!NPC_NAME_COUNTS.includes(count)||(surname&&!NPC_SURNAMES.includes(surname)))throw new RangeError('Invalid NPC name generation options')
 const pool=[],seen=new Set()
 for(const sex of gender==='mixed'?['female','male']:[gender]){
  for(const last of surname?[surname]:NPC_SURNAMES)for(const first of givenNames[sex]){
   const name=last+first
   if(!seen.has(name)){seen.add(name);pool.push({name,gender:sex})}
  }
 }
 // Partial Fisher-Yates: unique candidates even with repeated random values.
 for(let i=0;i<count;i++){const j=i+Math.min(pool.length-i-1,Math.max(0,Math.floor(random()*(pool.length-i))));[pool[i],pool[j]]=[pool[j],pool[i]]}
 return pool.slice(0,count)
}

export function isNpcNameCandidate(name,gender){return ['female','male'].includes(gender)&&typeof name==='string'&&name.length===3&&NPC_SURNAMES.includes(name[0])&&!!givenNames[gender]?.includes(name.slice(1))}
