'use strict';
// Isolated development preview. All state is in memory; no game runtime or storage APIs.
(()=>{
const root=document.getElementById('myon'),q=id=>document.getElementById(id);
const shapes=[
['M40 4 72 22v36L56 67 M44 39 72 22','M40 4 8 22v36L40 76 M8 22 35 38 M24 13 56 32','M47 72 40 76 M40 65V76 M56 32V51','M40 45V58 M35 38 43 34 38 47 46 54 40 65'],
['M40 6 A34 34 0 0 1 72 29 M51 9 Q63 25 61 37','M34 7 A34 34 0 0 0 8 49 M9 35 Q23 25 36 30','M16 61 A34 34 0 0 0 61 67 M37 69 L32 53','M72 39 A34 34 0 0 1 66 57 M43 17 L35 34 47 40 36 53 49 63 M12 43 Q29 56 45 51'],
['M17 19 A34 16 -35 0 1 67 11 M54 15 L47 28','M10 31 Q-1 56 23 62 L33 55 M20 15 Q40 7 62 35','M47 63 Q75 61 73 42 M45 52 L58 70','M36 31 L48 30 53 43 44 51 31 45 36 31 M41 31 L38 40 47 45 M17 46 L28 41']];
let timers=[],balance=1206221549,rate=1135,corrupt=false,stage='access';
function after(ms,fn){timers.push(setTimeout(fn,ms))}
function every(ms,fn){timers.push(setInterval(fn,ms))}
function clear(){timers.forEach(id=>{clearTimeout(id);clearInterval(id)});timers=[]}
function funds(){q('funds').textContent=balance.toLocaleString('ko-KR')+' M'}
function symbol(n){q('symbol').innerHTML=shapes[n].map((d,i)=>'<path class="f'+(i+1)+'" d="'+d+'" stroke="currentColor" stroke-width="1.8"/>').join('')}
function fmt(n){return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')}
function clock(){const d=new Date(Date.now()+(corrupt?(Math.random()-.5)*1e12:0));q('clock').querySelector('strong').textContent=d.toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Seoul'});q('clock').querySelector('small').textContent=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(d).replaceAll('-','.')}
function build(list,count,running){q(list).innerHTML=Array.from({length:count},(_,i)=>'<div class="card"><div class="row"><span>'+String(i%9+1).padStart(2,'0')+':'+(running?'24:30':String(i*7%60).padStart(2,'0')+':00')+'</span><b>'+((i+1)*(running?250000:100000)).toLocaleString('ko-KR')+' M</b></div><div class="track"><i style="width:'+(running?70-i*14:100)+'%"></i></div></div>').join('')}
function reset(){
clear();stage='access';corrupt=false;balance=1206221549;funds();root.classList.remove('quake','silence');q('bg').classList.remove('visible');
['money','clock','access','accept','offers','running'].forEach(id=>q(id).hidden=false);
['story','symbol','sub','error','preTrack'].forEach(id=>q(id).hidden=true);
q('money').classList.remove('erase');q('clock').classList.remove('erase','corrupt');
q('accessTitle').textContent='마이온 시즌1';q('remaining').textContent='';q('fill').style.width='0';
q('income').textContent='+'+rate.toLocaleString('ko-KR')+' M';q('income').style.color='#87f0a3';q('funds').style.color='';
build('offerList',10,false);build('runningList',4,true);root.querySelectorAll('details').forEach(d=>d.open=false);
window.scrollTo(0,0);clock();every(250,clock);every(60000,()=>{if(['access','preparing','retiring','quake'].includes(stage)){balance+=rate;funds()}});
}
function retire(){stage='retiring';q('access').hidden=true;q('bg').classList.add('visible');
function next(){const g=!q('offers').hidden?'offers':!q('running').hidden?'running':null;
if(!g){collapse();return}
const list=q(g==='offers'?'offerList':'runningList'),card=list.firstElementChild;
if(!card){q(g).hidden=true;next();return}
after(8750,()=>card.classList.add('erase'));after(10000,()=>{card.remove();if(!list.children.length)q(g).hidden=true;next()})}next()}
function collapse(){stage='quake';window.scrollTo(0,0);root.classList.add('quake');q('symbol').hidden=false;symbol(0);
after(5000,()=>{stage='collapse';q('income').textContent='—';q('income').style.color='#ff8e8e';q('error').hidden=false;
after(3000,()=>{let i=0;function lose(){i++;balance=Math.max(0,balance-Math.ceil(balance/(17-i)));funds();q('funds').style.color='#ff8e8e';if(i===3){corrupt=true;q('clock').classList.add('corrupt')}if(i<16){after(3200,lose);return}
root.classList.remove('quake');q('symbol').hidden=true;after(1800,()=>{q('money').classList.add('erase');q('clock').classList.add('erase');after(1100,()=>{q('money').hidden=true;q('clock').hidden=true;stage='silence';root.classList.add('silence');window.scrollTo(0,0);after(10000,showStory)})})}lose()})})}
function showStory(){stage='story';root.classList.remove('silence');q('story').hidden=false;q('sub').hidden=false;q('symbol').hidden=false;symbol(0);let shape=0;every(10000,()=>{shape=(shape+1)%3;symbol(shape)});window.scrollTo(0,0)}
q('accept').onclick=()=>{if(stage!=='access')return;stage='preparing';q('accept').hidden=true;q('accessTitle').textContent='마이온 시즌1 준비중';q('preTrack').hidden=false;let start=performance.now();function tick(){let elapsed=Math.min(86400,Math.floor((performance.now()-start)*3.6));q('remaining').textContent=fmt(86400-elapsed);q('fill').style.width=(elapsed/864)+'%';if(elapsed>=86400){retire();return}after(100,tick)}tick()};
q('reset').onclick=reset;reset();
})();
