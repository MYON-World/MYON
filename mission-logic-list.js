'use strict';
// Register independent missions here; the common engine owns slots, timing, saving and settlement.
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
  })
]);
const missionDefinition=id=>MISSION_LOGIC_LIST.find(m=>m.id===id);
const missionName=(d,m)=>d.name+(d.kind==='research'?' '+m.stage+'단계':'');
