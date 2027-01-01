// Original, fictional, short independent cases. Add new data without changing the UI.
export const DIFFICULTIES=Object.freeze([
 {id:'easy',label:'쉬움',hintAfter:0,description:'힌트 바로 제공'},
 {id:'normal',label:'보통',hintAfter:2,description:'단서 2개 조사 후 힌트'},
 {id:'hard',label:'어려움',hintAfter:Infinity,description:'힌트 없이 추리'}
])
export const CASES=Object.freeze([
 {
  id:'medal-001',title:'사라진 기념 메달',place:'시립 전시관',
  intro:['폐관 직전, 전시장에 놓인 기념 메달이 사라졌다.','14:10까지는 선반에 있었지만 14:16에 사라진 것이 확인됐다.'],
  suspects:[
   {id:'doyun',name:'박도윤',role:'행사 진행 직원',statement:'14:10부터 안내 데스크에서 관람객을 응대했어요.'},
   {id:'seohyun',name:'이서현',role:'전시 안내원',statement:'14:08부터 휴게실에서 동료와 이야기를 나눴어요.'},
   {id:'harin',name:'정하린',role:'전시 지원 직원',statement:'내내 창고에 있었고 전시장에는 들어가지 않았어요.'}
  ],
  clues:[
   {id:'log',title:'출입 기록',text:'14:12 전시장 출입 기록에 하린의 개인 출입증이 남아 있다. 사건 시간 동안 다른 출입은 없었다.'},
   {id:'desk',title:'안내 데스크 기록',text:'14:09~14:17의 업무 영상에 도윤이 계속 안내 데스크에 있는 모습이 찍혀 있다.'},
   {id:'rest',title:'휴게실 증언',text:'두 동료가 14:08~14:18까지 서현과 함께 있었다고 확인했다.'},
   {id:'shelf',title:'전시장 사진',text:'14:13 찍힌 시설 점검 사진에 하린이 메달이 담긴 보관함을 들고 있는 모습이 보인다.'}
  ],
  answer:'harin',hint:'전시장에 가지 않았다고 말한 사람의 출입 기록과 사진을 대조해 보세요.',
  explanation:'도윤과 서현의 알리바이는 확인됐다. 하린은 전시장에 들어가지 않았다고 했으나 출입증 기록과 사진이 그 진술을 반박한다. 메달을 옮긴 사람은 정하린이다.'
 },
 {
  id:'award-002',title:'바뀌어 버린 수상작',place:'문화센터',
  intro:['어린이 미술전의 수상작 표찰이 폐장 직전 다른 작품으로 바뀌었다.','17:20~17:30 사이에 표찰을 바꾼 사람을 찾자.'],
  suspects:[
   {id:'minjae',name:'최민재',role:'전시 준비 담당',statement:'17:20 이후 작품실에 들어간 적이 없어요.'},
   {id:'yujin',name:'한유진',role:'행정 담당',statement:'17:18부터 사무실에서 정산을 했어요.'},
   {id:'jiwan',name:'오지완',role:'시설 담당',statement:'17:15부터 로비에서 안내했어요.'}
  ],
  clues:[
   {id:'photo',title:'전시 사진',text:'17:20 기념 사진에는 원래 표찰이 붙어 있다. 17:30 사진에는 다른 표찰이 붙었다.'},
   {id:'office',title:'사무실 확인',text:'17:18~17:32 사무실 회의 영상에 유진이 계속 참여하고 있다.'},
   {id:'lobby',title:'로비 안내 기록',text:'안내 담당자가 지완이 17:15~17:35까지 로비를 떠나지 않았다고 확인했다.'},
   {id:'door',title:'작품실 출입 기록',text:'17:24 민재가 작품실에 들어갔다. 17:20~17:30 중 다른 출입 기록은 없다.'}
  ],
  answer:'minjae',hint:'표찰이 바뀐 시각에 작품실에 들어간 사람이 누구인지 확인하세요.',
  explanation:'유진과 지완의 위치는 영상과 증언으로 확인됐다. 민재만 사건 시간 동안 작품실에 들어갔고, 자신의 진술과 출입 기록이 모순된다. 따라서 표찰을 바꾼 사람은 최민재다.'
 }
])
export function freshCase(index=0,difficulty='normal'){
 const i=Number.isInteger(index)&&index>=0&&index<CASES.length?index:0
 return {index:i,difficulty:DIFFICULTIES.some(d=>d.id===difficulty)?difficulty:'normal',started:false,revealed:[],selected:null,submitted:false}
}
export function mysteryAction(state,action){
 const current=CASES[state.index]
 if(action.type==='next')return freshCase((state.index+1)%CASES.length,state.difficulty)
 if(action.type==='retry')return freshCase(state.index,state.difficulty)
 if(action.type==='difficulty'&&!state.started&&DIFFICULTIES.some(d=>d.id===action.id))return {...state,difficulty:action.id}
 if(action.type==='start')return {...state,started:true}
 if(!state.started||state.submitted)return state
 if(action.type==='investigate'&&current.clues.some(c=>c.id===action.id)&&!state.revealed.includes(action.id))return {...state,revealed:[...state.revealed,action.id]}
 if(action.type==='select'&&current.suspects.some(s=>s.id===action.id))return {...state,selected:action.id}
 if(action.type==='submit'&&state.selected)return {...state,submitted:true}
 return state
}
export function canSeeHint(state){
 const difficulty=DIFFICULTIES.find(d=>d.id===state.difficulty)
 return state.started&&!state.submitted&&state.revealed.length>=difficulty.hintAfter
}
export const correctAnswer=state=>state.submitted&&state.selected===CASES[state.index].answer
