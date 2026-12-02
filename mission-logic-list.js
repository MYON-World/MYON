'use strict';
// Register independent missions here; the common engine owns slots, timing, saving and settlement.
const MISSION_LOGIC_LIST=Object.freeze([
  Object.freeze({
    id:'taxi-transport',name:'택시 운송',researchIndex:0,
    longChance:0.01,
    create(rng,roll){return {duration:roll()<this.longChance?7200:rng(240,1800),cost:0}},
    // 50 km/h; 1.6 km base, 100 M per completed 100 m; integer ticks.
    fare(elapsed){return 4800+100*Math.max(0,Math.floor((Math.max(0,Math.floor(elapsed))*5-576)/36))},
    settlement(m){return this.fare(m.duration)}
  })
]);
const missionDefinition=id=>MISSION_LOGIC_LIST.find(m=>m.id===id);
