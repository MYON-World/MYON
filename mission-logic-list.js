'use strict';
// Register independent missions here; the common engine owns slots, timing, saving and settlement.
// Facility contracts: material costs at acceptance, contract payment at completion.
// Each generated contract snapshots all three economic terms; no owned-facility system.
function facilityContract(id,name,baseCost,hours,baseRevenue){
  const baseDuration=hours*3600;
  return Object.freeze({
    id,name,kind:'facility',researchIndex:0,
    create(rng,roll){
      const scale=roll()<0.01?rng(200,300):rng(50,150);
      return {duration:Math.round(baseDuration*scale/100),cost:Math.ceil(baseCost*scale/100),revenue:Math.round(baseRevenue*scale/100)};
    },
    settlement(m){
      // The accepted contract keeps its original payment if the reference rates change later.
      return Number.isSafeInteger(m.revenue)&&m.revenue>=0?m.revenue:Math.round(m.duration*baseRevenue/baseDuration);
    }
  });
}
// Delivery contracts use the same proportional scale and immutable payment snapshot.
// Their upfront cost represents fuel and tolls, not facility materials.
function logisticsContract(id,name,cost,hours,revenue){
  return Object.freeze({...facilityContract(id,name,cost,hours,revenue),kind:'logistics'});
}
const MISSION_LOGIC_LIST=Object.freeze([
  Object.freeze({
    id:'taxi-transport',name:'택시 운송',researchIndex:0,
    longChance:0.01,
    // Fuel: 10 km/L, 1,700 M/L, 50 km/h. Round up to whole M.
    fuelCost(duration){return Math.ceil(duration*85/36)},
    create(rng,roll){const duration=roll()<this.longChance?7200:rng(240,1800);return {duration,cost:this.fuelCost(duration)}},
    // 50 km/h; 1.6 km base, 100 M per completed 100 m; integer ticks.
    fare(elapsed){return 4800+100*Math.max(0,Math.floor((Math.max(0,Math.floor(elapsed))*5-576)/36))},
    settlement(m){return this.fare(m.duration)}
  }),
  // Research missions use the same registry as transport missions.
  Object.freeze({
    id:'auto-accept-research',name:'임무 자동수락',kind:'research',family:'auto',maxStage:7,
    eligible(s,t){return researchAvailable(s,this,t)},
    create(rng,roll,s){const stage=s.management.upgrades.auto+1;return {duration:86400,cost:stage*1000000,stage}},
    settlement(){return 0},
    complete(s,a){s.management.upgrades.auto=a.stage;if(a.stage===1)s.management.upgrades.autoEnabled=true}
  }),
  Object.freeze({
    id:'slot-expansion-research',name:'임무판 증설',kind:'research',family:'expansion',
    eligible(s,t){return researchAvailable(s,this,t)},
    create(rng,roll,s){const stage=s.management.upgrades.expansion+1;return {duration:7200,cost:stage*2000000,stage}},
    settlement(){return 0},
    complete(s,a,t){
      const m=s.management;m.upgrades.expansion=a.stage;
      const previous=m.slotBuildEnds[m.slotBuildEnds.length-1];
      const start=Math.max(t,previous===null?m.constructionStart+BUILD_TOTAL:previous);
      for(let i=1;i<=10;i++){m.slots.push(null);m.slotBuildEnds.push(start+i*BUILD_STEP)}
    }
  }),
  // One-time, irreversible observation retirement. Manual acceptance only.
  Object.freeze({
    id:'observation-purge',name:'관전임무 전체폐기',kind:'special',manualOnly:true,
    eligible(s,t,exclude=-1){return observationPurgeAvailable(s,t,exclude)},
    create(){return {duration:86400,cost:0}},
    settlement(){return 0},
    complete(s,a,t){if(s.observationPurgeAt==null)s.observationPurgeAt=t}
  }),
  // Facility installation and maintenance; add new categories here.
  facilityContract('facility-transport-install','교통시설 설치',500000,48,800000),
  facilityContract('facility-transport-maintenance','교통시설 유지보수',50000,4,150000),
  facilityContract('facility-commercial-install','상업시설 설치',1000000,72,1600000),
  facilityContract('facility-commercial-maintenance','상업시설 유지보수',100000,6,250000),
  facilityContract('facility-telecom-install','통신시설 설치',2000000,120,3200000),
  facilityContract('facility-telecom-maintenance','통신시설 유지보수',150000,8,400000),
  facilityContract('facility-safety-install','안전시설 설치',3000000,168,4800000),
  facilityContract('facility-safety-maintenance','안전시설 유지보수',200000,12,500000),
  facilityContract('facility-logistics-install','물류시설 설치',5000000,336,8000000),
  facilityContract('facility-logistics-maintenance','물류시설 유지보수',500000,24,1000000),
  facilityContract('facility-industrial-install','산업시설 설치',10000000,720,16000000),
  facilityContract('facility-industrial-maintenance','산업시설 유지보수',1000000,48,2200000),
  facilityContract('facility-energy-install','에너지시설 설치',20000000,1440,32000000),
  facilityContract('facility-energy-maintenance','에너지시설 유지보수',2000000,72,4000000),
  facilityContract('facility-environment-install','환경시설 설치',30000000,2160,48000000),
  facilityContract('facility-environment-maintenance','환경시설 유지보수',3000000,120,6000000),
  // Logistics delivery; base cost, hours, contract revenue.
  logisticsContract('logistics-parcel-small','소화물 배송',1500,0.5,8000),
  logisticsContract('logistics-parcel','택배 배송',15000,4,100000),
  logisticsContract('logistics-local-freight','근거리 화물운송',20000,2,80000),
  logisticsContract('logistics-regional-freight','광역 화물운송',50000,4,180000),
  logisticsContract('logistics-long-freight','장거리 화물운송',120000,8,400000),
  logisticsContract('logistics-heavy-freight','대형 화물운송',250000,12,700000),
  logisticsContract('logistics-special-freight','특수 화물운송',500000,24,1500000)
]);
const missionDefinition=id=>MISSION_LOGIC_LIST.find(m=>m.id===id);
const missionName=(d,m)=>d.name+(d.kind==='research'?' '+m.stage+'단계':'');
