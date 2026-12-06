const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const root='public/runtime/'
test('classic runtime scripts parse independently',()=>{
  const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(p+'/'+x.name):[p+'/'+x.name])
  for(const p of walk(root).filter(p=>p.endsWith('.js')))new vm.Script(fs.readFileSync(p,'utf8'),{filename:p})
})
test('RION stages retain IDs and 24-hour approval rules',()=>{
  const catalog=['system','ui'].map(id=>JSON.parse(fs.readFileSync('src/rion/'+id+'/0/data.js','utf8').replace(/^export default /,'')))
  const ctx=vm.createContext({RION_CATALOG:catalog})
  vm.runInContext(fs.readFileSync(root+'core/rion-engine.js','utf8'),ctx)
  const result=vm.runInContext(`(()=>{const r=Rion.fresh(),epoch=Date.UTC(2026,11,7,15);
    Rion.discover(r,0,epoch);Rion.advance(r,86400,epoch,()=>0);
    const pending=r.jobs[0]?.id==='ui';Rion.accept(r,'ui',0,86400);
    Rion.advance(r,172799,epoch);const early=Object.hasOwn(r.levels,'ui');
    Rion.advance(r,172800,epoch);return [pending,early,r.levels.ui,Rion.valid(JSON.parse(JSON.stringify(r)))]})()`,ctx)
  assert.deepEqual(Array.from(result),[true,false,0,true])
})
test('existing save key and economic source are present',()=>{
  assert.match(fs.readFileSync(root+'core/session-state.js','utf8'),/myon\.session\.fixed-observation/)
  assert.match(fs.readFileSync(root+'content/idle/management-engine.js','utf8'),/function advanceManagement/)
})

test('idle RION conversion, cap, idempotence, upgrade and offline settlement',()=>{
 const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(root+'content/idle/mission-logic-list.js','utf8'),ctx);vm.runInContext(fs.readFileSync(root+'content/idle/management-engine.js','utf8'),ctx);
 const result=vm.runInContext(`(()=>{const m=makeManagement(0);m.balance=10;m.active=[{logic:'idle-income',rateLevel:17,duration:3600,start:0,end:3600,paid:0}];applyIdleRion(m,60);const balance=m.balance;applyIdleRion(m,60);const same=m.balance===balance;advanceIdleRion(m,120);return [same,m.idleRion.rate,m.balance-balance,idleUpgradeSpec(99000).cost,idleUpgradeSpec(100000)===null,idleUpgradeSpec(0).next]})()`,ctx);
 assert.deepEqual(Array.from(result),[true,100000,100000,14400000,true,1]);
})
test('both undiscovered stages are random candidates',()=>{
 const catalog=['system','idle','ui'].map(id=>JSON.parse(fs.readFileSync('src/rion/'+id+'/0/data.js','utf8').replace(/^export default /,'')));
 const ctx=vm.createContext({RION_CATALOG:catalog});vm.runInContext(fs.readFileSync(root+'core/rion-engine.js','utf8'),ctx);
 const result=vm.runInContext(`[0,.99].map(x=>{const r=Rion.fresh(),epoch=Date.UTC(2026,11,7,15);Rion.discover(r,0,epoch);Rion.advance(r,86400,epoch,()=>x);return r.jobs[0].id})`,ctx);
 assert.deepEqual(Array.from(result),['idle','ui']);
})

test('active list is save-based and story gates UI1',()=>{const catalog=['system/0','idle/0','ui/0','story/0','ui/1'].map(p=>JSON.parse(fs.readFileSync('src/rion/'+p+'/data.js','utf8').replace(/^export default /,'')));const ctx=vm.createContext({RION_CATALOG:catalog});vm.runInContext(fs.readFileSync(root+'core/rion-engine.js','utf8'),ctx);const result=vm.runInContext(`(()=>{const r=Rion.fresh(),epoch=Date.UTC(2026,11,7,15);Rion.discover(r,0,epoch);r.levels.ui=0;r.analysis.ui=0;r.jobs.push({id:'story',level:0,start:86400});Rion.advance(r,86400,epoch,()=>.99);const before=Rion.activeLevels(r,86400).map(x=>x.id).join(',');Rion.advance(r,172800,epoch,()=>.99);return [before,r.levels.story,r.jobs.some(j=>j.id==='ui'&&j.level===1),Rion.activeLevels(r,172800).map(x=>x.id).join(',')]})()`,ctx);assert.deepEqual(Array.from(result),['system,ui',0,true,'system,ui,story'])});
