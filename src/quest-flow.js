import { repeatMissions } from './repeat-missions.js'
import { loadMissionState } from './mission-save.js'

// UI trial only: not canonical story or a working diagnosis feature.
const singles = [
  {
    "id": "sample-restore",
    "title": "도시 기능 복구",
    "request": "주변 시설에서 감지된 이상 신호를 확인해 줘.",
    "steps": [
      "시설 상태 확인",
      "이상 원인 분석",
      "시설 기능 복구"
    ],
    "next": "sample-diagnose"
  },
  {
    "id": "sample-diagnose",
    "title": "시설 진단",
    "request": "복구 과정에서 발견한 진단 기능을 확인해 봐.",
    "steps": [
      "진단 기능 확인",
      "데이터 분석"
    ],
    "unlock": "시설 진단 리온",
    "next": "sample-investigate"
  },
  {
    "id": "sample-investigate",
    "title": "전력시설 조사",
    "request": "시설 진단 결과를 토대로 전력 공급원을 조사해 줘.",
    "steps": [
      "공급원 확인",
      "조사 결과 정리"
    ]
  }
]
export const catalog = [...repeatMissions.map(m=>({...m,type:"repeat",steps:[m.request]})),...singles.map(m=>({...m,type:"single",level:0}))]
const byId = new Map(catalog.map(m=>[m.id,m]))
const LIMIT=3, SEARCH_MS=10000
export const KEY="myon.lv0.quest-flow.v2"

function eligible(s){
  const used=new Set([...s.available,...s.accepted.map(q=>q.id),...s.completed])
  return catalog.filter(m=>!used.has(m.id)&&(m.type==="repeat"||m.id==="sample-restore"||catalog.some(p=>p.next===m.id&&s.completed.includes(p.id))))
}

function fill(s,random,exclude){
  if(s.available.length>=LIMIT)return s
  const pool=eligible(s),preferred=pool.filter(m=>m.id!==exclude),choices=preferred.length?preferred:pool
  const next=pool.find(m=>m.type==="single")??choices[Math.floor(random()*choices.length)]
  return next?{...s,available:[...s.available,next.id]}:s
}

function ensureSearch(s,at,exclude=null){
  return !s.search&&s.available.length<LIMIT&&eligible(s).length?{...s,search:{start:at,end:at+SEARCH_MS,completed:exclude}}:s
}

export function initialFlow(random=Math.random){
  let s={available:[],accepted:[],active:null,search:null,completed:[],unlocks:[]}
  while(s.available.length<LIMIT){const next=fill(s,random,null);if(next===s)break;s=next}
  return s
}

export function migrateFlow(old,now=Date.now()){
  const a=old.active
  return ensureSearch({available:old.available.filter(id=>id!==a?.id),accepted:a?[{id:a.id,step:0,duration:a.end-a.start,remaining:a.end-a.start}]:[],active:a?{...a}:null,search:old.search?{...old.search}:null,completed:[],unlocks:[]},now)
}

export function acceptFlow(s,id,now=Date.now(),random=Math.random){
  if(!s.available.includes(id))return s
  const m=byId.get(id),duration=m.type==="single"?10000:(10+Math.floor(random()*51))*1000
  return ensureSearch({...s,available:s.available.filter(x=>x!==id),accepted:[...s.accepted,{id,step:0,duration,remaining:duration}]},now)
}

export function startFlow(s,id,now=Date.now(),random=Math.random){
  s=advanceFlow(s,now,random)
  if(!s.accepted.some(q=>q.id===id)||s.active?.id===id)return s
  if(s.active){
    const a=s.active
    s={...s,accepted:s.accepted.map(q=>q.id===a.id?{...q,remaining:Math.max(1,Math.min(q.remaining,a.end-now))}:q),active:null}
  }
  const q=s.accepted.find(q=>q.id===id)
  return {...s,active:{id,start:now,end:now+q.remaining}}
}

export function advanceFlow(s,now=Date.now(),random=Math.random){
  while(true){
    const a=s.active,b=s.search,at=Math.min(a?.end??Infinity,b?.end??Infinity)
    if(at>now||!Number.isFinite(at))return s
    if(b&&b.end===at)s=ensureSearch(fill({...s,search:null},random,b.completed),at)
    if(a&&a.end===at){
      const q=s.accepted.find(q=>q.id===a.id),m=byId.get(a.id)
      if(q.step+1<m.steps.length){
        const duration=10000
        s={...s,accepted:s.accepted.map(x=>x.id===a.id?{...x,step:q.step+1,duration,remaining:duration}:x),active:{id:a.id,start:at,end:at+duration}}
      }else{
        s={...s,accepted:s.accepted.filter(x=>x.id!==a.id),active:null,completed:m.type==="single"?[...s.completed,a.id]:s.completed,unlocks:m.unlock&&!s.unlocks.includes(m.unlock)?[...s.unlocks,m.unlock]:s.unlocks}
        if(m.next&&s.available.length<LIMIT&&!s.available.includes(m.next)){s={...s,available:[...s.available,m.next]};if(s.available.length===LIMIT)s={...s,search:null}}
        s=ensureSearch(s,at,a.id)
      }
    }
  }
}

export function flowProgress(s,now=Date.now()){
  const a=s.active;if(!a)return 0
  const q=s.accepted.find(q=>q.id===a.id)
  return Math.max(0,Math.min(100,(q.duration-q.remaining+now-a.start)/q.duration*100))
}

export function flowSearchProgress(s,now=Date.now()){
  return s.search?Math.max(0,Math.min(100,(now-s.search.start)/SEARCH_MS*100)):0
}

function validFlow(s){
  if(!s||!Array.isArray(s.available)||!Array.isArray(s.accepted)||!Array.isArray(s.completed)||!Array.isArray(s.unlocks)||s.available.length>LIMIT)return false
  const all=[...s.available,...s.accepted.map(q=>q?.id),...s.completed]
  if(all.some(id=>!byId.has(id))||new Set(all).size!==all.length)return false
  if(s.completed.some(id=>byId.get(id).type!=="single"))return false
  if(s.unlocks.some(u=>!catalog.some(m=>m.unlock===u&&s.completed.includes(m.id)))||new Set(s.unlocks).size!==s.unlocks.length)return false
  if(s.accepted.some(q=>!Number.isInteger(q.step)||q.step<0||q.step>=byId.get(q.id).steps.length||!Number.isSafeInteger(q.duration)||q.duration<10000||q.duration>60000||!Number.isSafeInteger(q.remaining)||q.remaining<1||q.remaining>q.duration))return false
  const time=a=>a&&Number.isSafeInteger(a.start)&&Number.isSafeInteger(a.end)&&a.start>=0&&a.end>a.start
  if(s.active!==null&&(!time(s.active)||!s.accepted.some(q=>q.id===s.active.id&&q.remaining===s.active.end-s.active.start)))return false
  if(s.search!==null&&(!time(s.search)||s.search.end-s.search.start!==SEARCH_MS||s.available.length>=LIMIT||(s.search.completed!==null&&!byId.has(s.search.completed))))return false
  return true
}

export function saveFlow(s,storage){
  try{(storage??globalThis.localStorage).setItem(KEY,JSON.stringify({version:2,state:s}));return true}catch{return false}
}

export function loadFlow(storage,now=Date.now(),random=Math.random){
  try{
    const raw=(storage??globalThis.localStorage).getItem(KEY)
    if(raw){const data=JSON.parse(raw);if(data.version===2&&validFlow(data.state))return advanceFlow(data.state,now,random)}
  }catch{}
  const old=loadMissionState(storage)
  return old?advanceFlow(migrateFlow(old,now),now,random):initialFlow(random)
}
