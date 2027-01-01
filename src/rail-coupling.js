import { fixedFormation } from './rail-operations.js'
import { horizontalParts,alignedConsist,FIXED_TRAIN_SCALE } from './rail-observation.js'

// Separate route and physical formation. These are fictional test routes.
export const BRANCH_ROUTES=Object.freeze([
 {id:'A',name:'동부행',route:'분기역 ↔ 동부역'},
 {id:'B',name:'남부행',route:'분기역 ↔ 남부역'}
])
export const COUPLING_WIDTH=896
export const COUPLING_DURATION=34000
export const COUPLING_STEPS=Object.freeze([
 {time:0,label:'복합 운행'}, {time:3000,label:'분기역 정차'},
 {time:6000,label:'분리 시작'}, {time:10000,label:'개별 출발'},
 {time:15000,label:'노선 관람'}, {time:19000,label:'복귀 진입'},
 {time:24000,label:'재연결'}, {time:28000,label:'복합 복귀'}
])
const cars=fixedFormation('ktx-eum')
const size=32*FIXED_TRAIN_SCALE*cars.length
const left=(COUPLING_WIDTH-2*size)/2, right=left+size
const limit=(n)=>Math.max(0,Math.min(1,n))
const ease=(p)=>{p=limit(p);return p*p*(3-2*p)}
const move=(from,to,t,start,end)=>from+(to-from)*ease((t-start)/(end-start))
export function couplingFrame(elapsed,followId='A'){
 const t=Math.max(0,Math.min(COUPLING_DURATION,elapsed))
 const follow=BRANCH_ROUTES.find(b=>b.id===followId)||BRANCH_ROUTES[0]
 let a=left,b=right,phase='복합 운행',detail='12량 · 분기역 방면',direction=-1,joined=true,visible=['A','B']
 if(t<3000){a=move(left+110,left,t,0,3000);b=a+size}
 else if(t<6000){phase='분기역 정차';detail='연결 해제 준비 · 중간 운전실 소등'}
 else if(t<10000){joined=false;phase='분리 시작';detail='두 편성 운전실 점등 · A편성 먼저 이동';a=move(left,left-74,t,6000,10000)}
 else if(t<15000){joined=false;phase='개별 출발';detail='A 동부행 · B 남부행';a=move(left-74,-size-20,t,10000,13000);b=move(right,-size-20,t,12700,15000)}
 else if(t<19000){joined=false;phase='노선 관람';detail=follow.name+' · 선택 편성 추적';visible=[follow.id];a=b=(COUPLING_WIDTH-size)/2}
 else if(t<24000){joined=false;direction=1;phase='복귀 진입';detail='B편성 먼저 정차 · A편성 후속 진입';b=move(-size,right,t,19000,21700);a=move(-size,left-44,t,20800,24000)}
 else if(t<28000){direction=1;joined=t>=26500;phase=joined?'재연결 완료':'재연결';detail=joined?'12량 · 중간 운전실 소등':'A편성이 B편성에 접근';a=move(left-44,left,t,24000,26500)}
 else {direction=1;phase=t===COUPLING_DURATION?'복귀 완료':'복합 복귀';detail='12량 · 역방향 →';a=move(left,COUPLING_WIDTH+20,t,28000,34000);b=a+size}
 const trains=[{id:'A',x:a},{id:'B',x:b}].filter(g=>visible.includes(g.id)).map(g=>{
  const parts=horizontalParts(cars,direction)
  const edge=direction===-1?g.x:g.x+size
  const rendered=alignedConsist(parts,direction,72,FIXED_TRAIN_SCALE,edge,COUPLING_WIDTH)
  return {...g,cars:rendered.map(p=>({...p,cabDark:joined&&((g.id==='A'&&p.physicalIndex===5)||(g.id==='B'&&p.physicalIndex===0))}))}
 })
 return {t,phase,detail,direction,joined,follow,visible,trains}
}

// The two exact lamp regions in the original KTX_Eum.png horizontal
// column 7. The off-state is a preview derivative, not a DTS original row.
export function ktxLampPoints(car){
 if(car.trainId!=='ktx-eum'||!car.cabDark)return []
 return car.id==='ktx-eum:0'?[[6,4],[2,6],[2,8]]:
  car.id==='ktx-eum:243'?[[24,4],[28,6],[28,8]]:[]
}
