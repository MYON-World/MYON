<script setup>
import { computed, ref } from 'vue'
import { VEHICLE_PRICE_WON, MANAGEMENT_UPGRADES, managementUpgradeQuote,
  fleetLimit, outsourceRate, purchaseCooldownMs, vehicleSellQuote, missionIntervalMs } from '../taxi-management.js'
import { LOTTERY_RANKS, LOTTERY_TICKET_PRICE_WON, lotterySchedule,
  canBuyLotteryTicket, pensionPaymentAt } from '../lottery.js'

const props=defineProps({ player:{type:Object,required:true},nowMs:{type:Number,required:true} })
const emit=defineEmits(['action'])
const tab=ref('vehicle')
const showAll=ref(false)
const m=computed(()=>props.player.management)
const money=n=>Number.isFinite(n)?n.toLocaleString('ko-KR')+'원':'가격 초과'
const time=ms=>{
  const s=Math.max(0,Math.ceil(ms/1000))
  if(s<60)return s+'초'
  const mins=Math.floor(s/60)
  return mins>=60?Math.floor(mins/60)+'시간 '+String(mins%60).padStart(2,'0')+'분':mins+'분 '+String(s%60).padStart(2,'0')+'초'
}
const level=id=>m.value.upgrades[id]??0
const quotes=computed(()=>MANAGEMENT_UPGRADES.map(item=>managementUpgradeQuote(m.value,item.id)).filter(Boolean))
const displayVehicles=computed(()=>showAll.value?m.value.vehicles:m.value.vehicles.slice(0,20))
const buyWait=computed(()=>Math.max(0,m.value.nextPurchaseAtMs-props.nowMs))
const ownPrice=computed(()=>Math.floor(VEHICLE_PRICE_WON*level('subsidyDecrease')/100))
const mayBuy=computed(()=>m.value.vehicles.length<fleetLimit(m.value) && buyWait.value===0)
const schedule=computed(()=>lotterySchedule(props.nowMs))
const tickets=computed(()=>m.value.lottery?.tickets??[])
const currentTicket=computed(()=>tickets.value.find(ticket=>ticket.drawAtMs===schedule.value.drawAtMs))
const latestResult=computed(()=>[...tickets.value].reverse().find(t=>t.rank!==null)??null)
const lotteryBuyAllowed=computed(()=>canBuyLotteryTicket(props.player,props.nowMs))
const formatKST=ms=>new Intl.DateTimeFormat('ko-KR',{
  timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit',weekday:'short',
  hour:'2-digit',minute:'2-digit',hourCycle:'h23'
}).format(ms)
const lotteryPrize=ticket=>LOTTERY_RANKS.find(x=>x.rank===ticket?.rank)??null
const latestPayout=computed(()=>latestResult.value ? lotteryPrize(latestResult.value):null)
const activePensions=computed(()=>tickets.value.filter(t=>t.rank!==null && t.rank<=3 &&
  t.paidInstallments<lotteryPrize(t).installments))
function selectAction(kind,id){emit('action',{kind,id})}
</script>

<template>
  <div class="management-page">
    <h1 class="taxi-title">택시 경영</h1>
    <section class="management-money" aria-label="경영 자금">
      <span>회사 운영 자금</span><strong>{{ money(m.funds) }}</strong>
      <small>보유 {{ m.vehicles.length.toLocaleString('ko-KR') }} / {{ fleetLimit(m).toLocaleString('ko-KR') }}대 · 차량별 자동운행</small>
    </section>

    <div class="management-tabs" role="tablist" aria-label="택시 경영 메뉴">
      <button v-for="item in [{id:'vehicle',name:'차량'},{id:'mission',name:'임무'},{id:'upgrade',name:'업글'}]"
        :key="item.id" type="button" role="tab"
        :aria-selected="tab===item.id" :class="['management-tab',{'is-active':tab===item.id}]"
        @click="tab=item.id">{{ item.name }}</button>
    </div>

    <section v-if="tab==='vehicle'" class="management-section" role="tabpanel" aria-label="차량">
      <div class="management-card">
        <div class="management-card-head"><strong>마이온 택시 · 신차</strong><span>{{ money(VEHICLE_PRICE_WON) }}</span></div>
        <p>시지원 {{ 100-level('subsidyDecrease') }}% · 본인 부담 {{ money(ownPrice) }}</p>
        <p>자동운행 · 회사 수익률 {{ Math.min(100,1+level('subsidyDecrease')) }}% (지원금 상환 중)</p>
        <p>차량 구매 대기 {{ time(buyWait) }} · 구매 간격 {{ time(purchaseCooldownMs(m)) }}</p>
        <button class="story-action management-action" type="button"
          :disabled="!mayBuy || m.funds<ownPrice" @click="selectAction('buy','new')">
          신차 구입 · {{ money(ownPrice) }}
        </button>
      </div>
      <div v-if="level('usedCarUnlock') && m.usedListing" class="management-card">
        <div class="management-card-head"><strong>중고차 매장</strong><span>{{ money(m.usedListing.priceWon) }}</span></div>
        <p>내구도 {{ m.usedListing.durability }} / {{ m.usedListing.durability }} · 시지원 없음</p>
        <button type="button" class="story-action management-action"
          :disabled="!mayBuy || m.funds<m.usedListing.priceWon"
          @click="selectAction('buy','used')">중고차 구입</button>
      </div>
      <h2 class="management-subtitle">보유 차량 · {{ m.vehicles.length.toLocaleString('ko-KR') }}대</h2>
      <p v-if="!m.vehicles.length" class="management-note">신차를 구입하면 차량별 자동운행이 시작돼.</p>
      <div v-for="car in displayVehicles" :key="car.id" class="management-card">
        <div class="management-card-head">
          <strong>마이온 택시 #{{ car.id }}</strong>
          <span>{{ car.durability>0?'자동운행':'운행 중단' }}</span>
        </div>
        <p>내구도 {{ car.durability }} / {{ car.maxDurability }} · 누적 {{ car.tripsCompleted.toLocaleString('ko-KR') }}회</p>
        <p>시지원 {{ money(car.subsidyWon) }} · 상환 {{ money(car.repaidWon) }}</p>
        <p>차량 수익 {{ money(car.earnedWon) }}</p>
        <p v-if="car.durability>0">다음 정산 {{ time(Math.max(0,car.startedAtMs+car.durationMinutes*60000-nowMs)) }}</p>
        <div class="management-actions">
          <button v-if="level('repairUnlock')" class="story-action" type="button"
            :disabled="car.maxDurability<=1 || car.durability===car.maxDurability || m.funds<Math.round(car.purchasePriceWon*.01)"
            @click="selectAction('repair',car.id)">
            수리 {{ money(Math.round(car.purchasePriceWon*.01)) }}
          </button>
          <button class="story-action" type="button"
            :disabled="vehicleSellQuote(car,m,nowMs).waitMs>0" @click="selectAction('sell',car.id)">
            {{ vehicleSellQuote(car,m,nowMs).waitMs>0?'매각 대기 '+time(vehicleSellQuote(car,m,nowMs).waitMs):'매각 '+money(vehicleSellQuote(car,m,nowMs).proceedsWon) }}
          </button>
        </div>
      </div>
      <button v-if="m.vehicles.length>20" class="story-action management-action" type="button"
        @click="showAll=!showAll">{{ showAll?'목록 접기':'나머지 차량 보기' }}</button>
    </section>

    <section v-else-if="tab==='mission'" class="management-section" role="tabpanel" aria-label="임무">
      <div class="management-card">
        <div class="management-card-head"><strong>외주업무</strong><span>외부 차량 사용</span></div>
        <p>외주 정산 {{ outsourceRate(m) }}%<span v-if="level('municipalityBonus')"> + 지자체 보상 {{ level('municipalityBonus') }}%</span></p>
        <p>새 임무 간격 {{ time(missionIntervalMs(m)) }}</p>
        <template v-if="m.missionOffer">
          <p>계약 금액 {{ money(m.missionOffer.grossWon) }} · 수행 {{ time(m.missionOffer.durationMs) }}</p>
          <p>예상 정산 {{ money(Math.floor(m.missionOffer.grossWon*(outsourceRate(m)+level('municipalityBonus'))/100)) }}</p>
          <button class="story-action management-action" type="button" @click="selectAction('accept')">외주 수락</button>
        </template>
        <template v-else>
          <p>다음 외주 등장까지 {{ time(Math.max(0,(m.nextMissionAtMs??nowMs)-nowMs)) }}</p>
          <p class="management-note">새 외주를 기다리는 중</p>
        </template>
        <p v-if="level('outsourceAuto')" class="management-note">외주 자동수락 활성화</p>
      </div>
      <div class="management-card" aria-label="연금복권 이벤트">
        <div class="management-card-head"><strong>MYON 연금복권</strong><span>100% 당첨 · 1,000원</span></div>
        <p>매주 목요일 20:00 자동 추첨 · 회차당 1장 · 번호 선택 없음</p>
        <p>판매: 목요일 21:00 ~ 다음 목요일 19:00</p>
        <p>다음 추첨 {{ formatKST(schedule.drawAtMs) }}</p>
        <p v-if="currentTicket">이번 회차 구매 완료 · 추첨 대기</p>
        <p v-else-if="!schedule.canBuyNow">지금은 판매 중단 시간</p>
        <button class="story-action management-action" type="button"
          :disabled="!lotteryBuyAllowed" @click="selectAction('lotteryBuy')">
          {{ currentTicket ? '구매 완료' : schedule.canBuyNow ? '복권 1장 구매 · '+money(LOTTERY_TICKET_PRICE_WON) : '판매 준비 중' }}
        </button>
        <p v-if="latestResult && latestPayout" role="status">
          최근 추첨 결과 · {{ formatKST(latestResult.drawAtMs) }} ·
          {{ latestResult.rank }}등 당첨
        </p>
        <p v-if="latestResult && latestPayout">
          {{ latestResult.rank<=3
            ? '월 '+money(latestPayout.amountWon)+' × '+latestPayout.installments+'개월'
            : '당첨금 '+money(latestPayout.amountWon) }}
          · 지급 {{ latestResult.paidInstallments }} / {{ latestPayout.installments }}회
        </p>
        <p v-if="activePensions.length">진행 중 연금 {{ activePensions.length }}건</p>
        <div v-for="pension in activePensions" :key="pension.drawAtMs" class="management-pension">
          <p>{{ pension.rank }}등 · 월 {{ money(lotteryPrize(pension).amountWon) }}
            · {{ pension.paidInstallments }} / {{ lotteryPrize(pension).installments }}회 지급</p>
          <p>다음 지급 {{ formatKST(pensionPaymentAt(pension.drawAtMs,pension.paidInstallments)) }}</p>
        </div>
        <details class="management-lottery-details">
          <summary>당첨 등수 및 이력</summary>
          <p v-for="rank in LOTTERY_RANKS" :key="rank.rank">
            {{ rank.rank }}등 · {{ rank.probability }}% ·
            {{ rank.rank<=3 ? '월 '+money(rank.amountWon)+' × '+rank.installments+'개월'
              : money(rank.amountWon) }}
          </p>
          <p v-for="ticket in [...tickets].reverse().slice(0,20)" :key="ticket.drawAtMs">
            {{ formatKST(ticket.drawAtMs) }} ·
            {{ ticket.rank===null?'추첨 대기':ticket.rank+'등 당첨 · '+money(ticket.paidWon)+' 지급' }}
          </p>
        </details>
      </div>
      <h2 class="management-subtitle">진행 중인 외주 · {{ m.missions.length }}건</h2>
      <p v-if="!m.missions.length" class="management-note">외주 수락 시 여기서 진행 시간을 확인할 수 있어.</p>
      <div v-for="job in m.missions" :key="job.id" class="management-card">
        <strong>외주 #{{ job.id }}</strong>
        <p>정산 금액 {{ money(job.grossWon) }} · 남은 시간 {{ time(job.dueAtMs-nowMs) }}</p>
      </div>
    </section>

    <section v-else class="management-section" role="tabpanel" aria-label="업글">
      <p v-if="m.upgradeInProgress" class="management-progress">
        {{ MANAGEMENT_UPGRADES.find(x=>x.id===m.upgradeInProgress.id)?.title }}
        · 업그레이드 중 {{ time(m.upgradeInProgress.doneAtMs-nowMs) }}
      </p>
      <template v-for="group in [{id:'mission',title:'외주 업그레이드'},{id:'vehicle',title:'차량 업그레이드'},{id:'maintenance',title:'차량 관리 업그레이드'}]" :key="group.id">
        <h2 class="management-subtitle">{{ group.title }}</h2>
        <div v-for="q in quotes.filter(item=>item.group===group.id && !item.complete)" :key="q.id" class="management-card">
          <div class="management-card-head"><strong>{{ q.title }}</strong><span>Lv.{{ q.level }}</span></div>
          <p>{{ q.effect }}</p>
          <p>비용 {{ money(q.costWon) }} · 소요 {{ time(q.durationMs) }}</p>
          <button class="story-action management-action" type="button"
            :disabled="!!m.upgradeInProgress || !Number.isFinite(q.costWon) || m.funds<q.costWon
              || (q.id==='municipalityBonus' && level('outsourceRate')<30)
              || (q.id==='repairUnlock' && !level('maintenanceUnlock'))"
            @click="selectAction('upgrade',q.id)">
            {{ q.id==='municipalityBonus' && level('outsourceRate')<30?'외주 수익률 50% 필요':q.id==='repairUnlock' && !level('maintenanceUnlock')?'차량 정비 해금 필요':'업그레이드 시작' }}
          </button>
        </div>
      </template>
    </section>
  </div>
</template>
