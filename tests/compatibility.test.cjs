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
