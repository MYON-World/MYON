import { catalog, loadFlow as loadLegacyFlow } from './quest-flow.js'
export { catalog }
export const KEY='myon.lv0.quest-flow.v3'
const byId=new Map(catalog.map(m=>[m.id,m]))
const LIMIT=3
function eligible(s){
 const used=new Set([...s.available,...s.accepted.map(q=>q.id),...s.completed])
 return catalog.filter(m=>!used.has(m.id)&&(m.type==='repeat'||m.id==='sample-restore'||catalog.some(p=>p.next===m.id&&s.completed.includes(p.id))))
}
function fill(s,exclude=null){
 let available=[...s.available]
 while(available.length<LIMIT){
  const pool=eligible({...s,available})
  const next=pool.find(m=>m.type==='single')??pool.find(m=>m.id!==exclude)??pool[0]
  if(!next)break
  available.push(next.id)
 }
 return {...s,available}
}
export function initialFlow(){return fill({available:[],accepted:[],active:null,completed:[],unlocks:[]})}
export function acceptFlow(s,id){
 if(!s.available.includes(id))return s
 return fill({...s,available:s.available.filter(x=>x!==id),accepted:[...s.accepted,{id,step:0}]})
}
export function startFlow(s,id){
 if(!s.accepted.some(q=>q.id===id)||s.active?.id===id)return s
 return {...s,active:{id}}
}
export function completeStep(s,id){
 if(s.active?.id!==id)return s
 const q=s.accepted.find(q=>q.id===id),m=byId.get(id)
 if(!q||!m)return s
 if(q.step+1<m.steps.length)return {...s,accepted:s.accepted.map(x=>x.id===id?{...x,step:x.step+1}:x)}
 let next={...s,active:null,accepted:s.accepted.filter(x=>x.id!==id),completed:m.type==='single'?[...s.completed,id]:s.completed,unlocks:m.unlock&&!s.unlocks.includes(m.unlock)?[...s.unlocks,m.unlock]:s.unlocks}
 if(m.next&&!next.available.includes(m.next)&&next.available.length<LIMIT)next={...next,available:[...next.available,m.next]}
 return fill(next,id)
}
function valid(s){
 if(!s||!Array.isArray(s.available)||!Array.isArray(s.accepted)||!Array.isArray(s.completed)||!Array.isArray(s.unlocks)||s.available.length>LIMIT)return false
 const ids=[...s.available,...s.accepted.map(q=>q?.id),...s.completed]
 if(ids.some(id=>!byId.has(id))||new Set(ids).size!==ids.length)return false
 if(s.completed.some(id=>byId.get(id).type!=='single'))return false
 if(s.accepted.some(q=>!Number.isInteger(q.step)||q.step<0||q.step>=byId.get(q.id).steps.length))return false
 if(s.unlocks.some(u=>!catalog.some(m=>m.unlock===u&&s.completed.includes(m.id)))||new Set(s.unlocks).size!==s.unlocks.length)return false
 return s.active===null||s.accepted.some(q=>q.id===s.active?.id)
}
export function migrateFlow(old){
 return fill({available:[...old.available],accepted:old.accepted.map(q=>({id:q.id,step:q.step})),active:old.active?{id:old.active.id}:null,completed:[...old.completed],unlocks:[...old.unlocks]})
}
export function loadFlow(storage,now=Date.now()){
 try{const raw=(storage??globalThis.localStorage).getItem(KEY);if(raw){const d=JSON.parse(raw);if(d.version===3&&valid(d.state))return d.state}}catch{}
 // Preserve legacy completion/elapsed-time settlement. All new steps require a direct action.
 return migrateFlow(loadLegacyFlow(storage,now,()=>0))
}
export function saveFlow(s,storage){try{(storage??globalThis.localStorage).setItem(KEY,JSON.stringify({version:3,state:s}));return true}catch{return false}}
