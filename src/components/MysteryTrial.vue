<script setup>
import {computed,ref} from 'vue'
import {CASES,DIFFICULTIES,freshCase,mysteryAction,canSeeHint,correctAnswer} from '../mystery-cases.js'
const state=ref(freshCase())
const current=computed(()=>CASES[state.value.index])
const answer=computed(()=>current.value.suspects.find(s=>s.id===current.value.answer))
const selected=computed(()=>current.value.suspects.find(s=>s.id===state.value.selected))
function act(type,id){state.value=mysteryAction(state.value,{type,id})}
</script>
<template>
 <div class="mystery" aria-label="추리 게임 시험판">
  <header class="heading"><div><span>MYON · MYSTERY LAB</span><h1>추리 테스트</h1></div><b>TEST</b></header>
  <section class="panel brief" aria-label="사건 소개">
   <small>{{current.place}} · 사건 {{state.index+1}} / {{CASES.length}}</small><h2>{{current.title}}</h2>
   <p v-for="line in current.intro" :key="line">{{line}}</p>
  </section>
  <section v-if="!state.started" class="panel" aria-label="난이도 선택">
   <h3>난이도</h3>
   <div class="difficulty"><button v-for="d in DIFFICULTIES" :key="d.id" :aria-pressed="state.difficulty===d.id" @click="act('difficulty',d.id)"><strong>{{d.label}}</strong><small>{{d.description}}</small></button></div>
   <button class="primary" @click="act('start')">사건 조사 시작</button>
  </section>
  <template v-else-if="!state.submitted">
   <section class="panel" aria-label="용의자 증언">
    <h3>용의자 증언 <span>{{current.suspects.length}}명</span></h3>
    <article v-for="person in current.suspects" :key="person.id" class="person"><div><strong>{{person.name}}</strong><small>{{person.role}}</small></div><p>“{{person.statement}}”</p></article>
   </section>
   <section class="panel" aria-label="단서 조사">
    <h3>단서 조사 <span>{{state.revealed.length}} / {{current.clues.length}}</span></h3>
    <article v-for="clue in current.clues" :key="clue.id" class="clue"><button :aria-expanded="state.revealed.includes(clue.id)" @click="act('investigate',clue.id)"><strong>{{clue.title}}</strong><span>{{state.revealed.includes(clue.id)?'확인 완료':'조사하기 ›'}}</span></button><p v-if="state.revealed.includes(clue.id)">{{clue.text}}</p></article>
    <p v-if="canSeeHint(state)" class="hint">💡 {{current.hint}}</p>
   </section>
   <section class="panel" aria-label="추리 결과 제출">
    <h3>범인은 누구일까?</h3>
    <div class="difficulty"><button v-for="person in current.suspects" :key="person.id" :aria-pressed="state.selected===person.id" @click="act('select',person.id)">{{person.name}}</button></div>
    <button class="primary" :disabled="!state.selected" @click="act('submit')">추리 확정</button>
   </section>
  </template>
  <section v-else class="panel verdict" aria-label="사건 결과">
   <span :class="correctAnswer(state)?'correct':'wrong'">{{correctAnswer(state)?'정답 · 사건 해결!':'아쉬워요 · 사건 해설'}}</span>
   <h2>정답: {{answer.name}}</h2><small>내 선택: {{selected.name}} · 단서 {{state.revealed.length}}개 확인</small>
   <p>{{current.explanation}}</p>
   <div class="difficulty"><button @click="act('retry')">다시 도전</button><button class="primary" @click="act('next')">{{state.index===CASES.length-1?'첫 사건으로':'다음 사건'}}</button></div>
  </section>
  <p class="note">창작 사건 테스트입니다. 기존 마이온 임무·자금·저장과 연결되지 않습니다.</p>
 </div>
</template>
<style scoped>
.mystery{width:min(100%,560px);height:100%;overflow-y:auto;scrollbar-width:none;box-sizing:border-box;margin:auto;padding:18px 14px 30px;display:flex;flex-direction:column;gap:12px;color:#e2f5f4}.mystery::-webkit-scrollbar{display:none}
.heading{display:flex;align-items:center;justify-content:space-between}.heading span{font-size:10px;letter-spacing:.12em;color:#83d9d0}.heading h1{font-size:22px;margin:4px 0}.heading b{font-size:10px;background:#25404a;color:#9ce5da;padding:5px 8px;border-radius:5px}
.panel{background:#152632;border:1px solid #83d9d033;border-radius:8px;padding:12px;display:grid;gap:9px}.panel h2,.panel h3,.panel p{margin:0}.panel h2{font-size:17px}.panel h3{font-size:14px;display:flex;justify-content:space-between}.panel h3 span,.panel small{font-size:11px;font-weight:400;color:#a8bdc6}.panel p{font-size:13px;line-height:1.65;color:#d2e3e8}
.difficulty{display:grid;grid-auto-columns:1fr;grid-auto-flow:column;gap:6px}.difficulty button{display:grid;gap:5px;justify-items:center;align-content:center}.difficulty strong{font-size:12px}.difficulty small{font-size:10px}
button{font:inherit;font-size:12px;color:#d6e9ea;background:#111e2b;border:1px solid #83d9d044;border-radius:6px;min-height:40px;padding:7px 8px;cursor:pointer}button[aria-pressed=true]{background:#25404a;border-color:#83d9d0;color:#a3e7df}button:disabled{opacity:.4;cursor:default}.primary{background:#83d9d0;color:#142a32;font-weight:700}
.person,.clue{background:#111e2b;border:1px solid #83d9d022;border-radius:6px;padding:9px;display:grid;gap:6px}.person>div{display:flex;justify-content:space-between;align-items:center}.person strong{font-size:13px}.clue{padding:0}.clue button{display:flex;align-items:center;justify-content:space-between;text-align:left;border:0}.clue button span{font-size:11px;color:#83d9d0}.clue p{padding:0 9px 9px}.hint{color:#9ce5da!important;background:#223c43;padding:8px;border-radius:5px}.verdict span{font-weight:700;font-size:13px}.correct{color:#a0e9c7}.wrong{color:#edcda0}.note{font-size:11px;color:#a8bdc6;margin:0;line-height:1.5}
</style>
