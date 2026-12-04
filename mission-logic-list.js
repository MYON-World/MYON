'use strict';
// Register independent missions here; the common engine owns slots, timing, saving and settlement.
// Return the exact integer parameter interval whose monotone cost fits a band.
function parameterInterval(min,max,cost,lo,hi){
  let a=min,b=max+1;
  while(a<b){const mid=Math.floor((a+b)/2);if(cost(mid)<lo)a=mid+1;else b=mid}
  const first=a;a=min;b=max+1;
  while(a<b){const mid=Math.floor((a+b)/2);if(cost(mid)<=hi)a=mid+1;else b=mid}
  return first<a?[first,a-1]:null;
}
// Preserve the original 99/1 parameter distribution, conditional on the selected cost band.
function rangedParameter(ranges,cost,lo,hi,rng,roll){
  const choices=ranges.map(([min,max,p])=>{const x=parameterInterval(min,max,cost,lo,hi);return x?{x,w:p*(x[1]-x[0]+1)/(max-min+1)}:null}).filter(Boolean);
  if(!choices.length)return null;
  let n=roll()*choices.reduce((s,c)=>s+c.w,0);
  for(const c of choices){n-=c.w;if(n<0)return rng(c.x[0],c.x[1])}
  const c=choices[choices.length-1];return rng(c.x[0],c.x[1]);
}
function fixedCostCandidate(d,s,lo,hi,rng,roll){
  const spec=d.create(rng,roll,s);
  return spec.cost>=lo&&spec.cost<=hi?spec:null;
}
// Facility contracts: material costs at acceptance, installments during operation.
// Each generated contract snapshots all three economic terms; no owned-facility system.
function facilityContract(id,name,baseCost,hours,baseRevenue){
  const baseDuration=hours*3600;
  return Object.freeze({
    id,name,kind:'facility',
    create(rng,roll){
      const scale=roll()<0.01?rng(200,300):rng(50,150);
      return {duration:Math.round(baseDuration*scale/100),cost:Math.ceil(baseCost*scale/100),revenue:Math.round(baseRevenue*scale/100)};
    },
    createInRange(lo,hi,rng,roll){
      const scale=rangedParameter([[50,150,.99],[200,300,.01]],x=>Math.ceil(baseCost*x/100),lo,hi,rng,roll);
      return scale===null?null:{duration:Math.round(baseDuration*scale/100),cost:Math.ceil(baseCost*scale/100),revenue:Math.round(baseRevenue*scale/100)};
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
function surveyContract(id,name,duration,revenue){
  return Object.freeze({id,name,kind:'survey',recovery:true,newMix:true,
    create(){return {duration,cost:0,revenue}},
    settlement(m){return m.revenue}
  });
}
// Fixed-duration and fixed-price contracts, with a departure reservation for selected passenger services.
function commerceContract(kind,id,name,duration,cost,revenue,scheduled=false){
  return Object.freeze({id,name,kind,scheduled,commerce:true,
    create(){return {duration,cost,revenue}},
    settlement(m){return m.revenue}
  });
}
const REWARD_BANDS=Object.freeze([[100,1000,500],[1001,10000,300],[10001,100000,150],[100001,1000000,40],[1000001,10000000,9],[10000001,100000000,1]]);
const MISSION_LOGIC_LIST=Object.freeze([
  // All newly generated ordinary missions use this free-to-accept idle contract.
  Object.freeze({
    id:'idle-income',name:'자원 탐사',kind:'idle',
    create(rng,roll,s){
      const minutes=roll()<.01?rng(2880,10080):rng(60,1440);
      return {duration:minutes*60,cost:0,rateLevel:s.management.upgrades.rate??0};
    },
    settlement(a){return packMoney(idleRate(a.rateLevel)*BigInt(a.duration/60))}
  }),
  Object.freeze({
    id:'idle-rate-research',name:'임무 단가',kind:'research',family:'rate',
    eligible(s,t){return researchAvailable(s,this,t)},
    create(rng,roll,s){
      const stage=(s.management.upgrades.rate??0)+1;
      return {stage,duration:Math.min(stage*600,86400),cost:packMoney(idleRate(stage-1)*600n)};
    },
    settlement(){return 0},
    complete(s,a){s.management.upgrades.rate=a.stage}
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
    id:'mission-refresh-research',name:'임무 갱신',kind:'research',family:'refresh',maxStage:10,
    eligible(s,t){return researchAvailable(s,this,t)},
    create(rng,roll,s){
      const stage=(s.management.upgrades.refresh??0)+1;
      return {stage,duration:stage*600,cost:100000*2**(stage-1)};
    },
    settlement(){return 0},
    complete(s,a){s.management.upgrades.refresh=a.stage}
  })
]);
// Retired definitions are retained only for settlement, acceptance and validation of saved missions.
const LEGACY_MISSION_LOGIC_LIST=Object.freeze([
  Object.freeze({
    id:'taxi-transport',name:'택시 운송',
    longChance:0.01,
    // Fuel: 10 km/L, 1,700 M/L, 50 km/h. Round up to whole M.
    fuelCost(duration){return Math.ceil(duration*85/36)},
    create(rng,roll){const duration=roll()<this.longChance?7200:rng(240,1800);return {duration,cost:this.fuelCost(duration)}},
    createInRange(lo,hi,rng,roll){
      const duration=rangedParameter([[240,1800,.99],[7200,7200,.01]],x=>this.fuelCost(x),lo,hi,rng,roll);
      return duration===null?null:{duration,cost:this.fuelCost(duration)};
    },
    // 50 km/h; 1.6 km base, 100 M per completed 100 m; integer ticks.
    fare(elapsed){return 4800+100*Math.max(0,Math.floor((Math.max(0,Math.floor(elapsed))*5-576)/36))},
    settlement(m){return this.fare(m.duration)}
  }),
  // Capital-free recovery contracts and repeatable instant reward.
  surveyContract('survey-market','시장 조사',600,1000),
  surveyContract('survey-traffic','교통량 조사',1800,3500),
  surveyContract('survey-facility','시설 현황 조사',3600,8000),
  surveyContract('survey-logistics','물류 수요 조사',7200,18000),
  surveyContract('survey-feasibility','사업 타당성 조사',21600,60000),
  Object.freeze({
    id:'myon-fund-reward',name:'마이온 자금보상',kind:'reward',recovery:true,newMix:true,instant:true,
    create(rng){let n=rng(1,1000);for(const [min,max,w] of REWARD_BANDS){n-=w;if(n<=0)return {duration:0,cost:0,revenue:rng(min,max)}}throw Error('Invalid reward roll')},
    settlement(m){return m.revenue}
  }),
  // Passenger transport and distribution contracts use their agreed fixed economics.
  commerceContract('passenger',"passenger-city-bus","시내버스 운행",1800,5000,15000,true),
  commerceContract('passenger',"passenger-express-bus","광역버스 운행",4200,15000,45000,true),
  commerceContract('passenger',"passenger-subway","지하철 운행",10800,100000,250000,false),
  commerceContract('passenger',"passenger-rail","일반열차 운행",21600,300000,750000,false),
  commerceContract('passenger',"passenger-highspeed-rail","고속열차 운행",14400,500000,1200000,false),
  commerceContract('passenger',"passenger-domestic-air","국내선 항공",5400,5000000,12500000,true),
  commerceContract('passenger',"passenger-international-air","국제선 항공",50400,50000000,125000000,false),
  commerceContract('passenger',"passenger-domestic-ferry","국내 여객선",43200,10000000,24000000,false),
  commerceContract('passenger',"passenger-international-ferry","국제 여객선",604800,300000000,900000000,false),
  commerceContract('passenger',"passenger-space","우주 여객운송",2592000,10000000000,30000000000,false),
  commerceContract('distribution',"distribution-household","생활용품 유통",7200,100000,120000),
  commerceContract('distribution',"distribution-food","식품 유통",14400,300000,360000),
  commerceContract('distribution',"distribution-clothes","의류 유통",43200,1000000,1300000),
  commerceContract('distribution',"distribution-electronics","전자제품 유통",86400,5000000,6000000),
  commerceContract('distribution',"distribution-appliances","가전제품 유통",172800,10000000,12500000),
  commerceContract('distribution',"distribution-car","자동차 유통",259200,50000000,60000000),
  commerceContract('distribution',"distribution-equipment","산업장비 유통",604800,100000000,130000000),
  commerceContract('distribution',"distribution-materials","원자재 유통",1209600,500000000,600000000),
  commerceContract('distribution',"distribution-energy","에너지 자원 유통",2592000,1000000000,1300000000),
  commerceContract('distribution',"distribution-advanced","첨단소재 유통",5184000,5000000000,6500000000),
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
const missionDefinition=id=>MISSION_LOGIC_LIST.find(m=>m.id===id)||LEGACY_MISSION_LOGIC_LIST.find(m=>m.id===id);
const missionName=(d,m)=>d.name+(d.kind==='research'?' '+m.stage+'단계':'');
