'use strict';
function formatMissionTime(seconds){
  seconds=Math.max(0,Math.ceil(seconds));
  const totalDays=Math.floor(seconds/DAY);
  const years=Math.floor(totalDays/365),days=totalDays%365;
  const hours=Math.floor(seconds%DAY/HOUR),minutes=Math.floor(seconds%HOUR/MINUTE),secs=seconds%MINUTE;
  if(seconds<MINUTE)return secs+'초';
  if(seconds<HOUR)return minutes+'분 '+secs+'초';
  if(seconds<=2*HOUR)return hours+'시 '+minutes+'분 '+secs+'초';
  return (years?years+'년 ':'')+(days?days+'일 ':'')+hours+'시 '+minutes+'분';
}


const clockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function updateClock(){
  const p=Object.fromEntries(clockFormat.formatToParts(new Date()).map(x=>[x.type,x.value]));
  document.getElementById('clock-time').textContent=p.hour+':'+p.minute;
  document.getElementById('clock-date').textContent=p.year+'.'+p.month+'.'+p.day;
}

