import test from 'node:test'
import assert from 'node:assert/strict'
import { createManagementPlayer, advanceManagement } from '../src/taxi-management.js'
import { LOTTERY_RANKS, LOTTERY_TICKET_PRICE_WON, lotterySchedule,
  lotteryRankForSeed, pensionPaymentAt, canBuyLotteryTicket,
  buyLotteryTicket, advanceLottery } from '../src/lottery.js'

const t = iso => Date.parse(iso)
const PREV_DRAW = t('2026-12-10T11:00:00Z') // Thu 20:00 KST
const BUY_START = t('2026-12-10T12:00:00Z') // Thu 21:00 KST
const CLOSE = t('2026-12-17T10:00:00Z') // Thu 19:00 KST
const DRAW = t('2026-12-17T11:00:00Z') // Thu 20:00 KST
const NEXT_START = t('2026-12-17T12:00:00Z') // Thu 21:00 KST
const createFunded = funds => {
  const player = createManagementPlayer(BUY_START,()=>0)
  return {...player,management:{...player.management,funds}}
}
const makeSeed = seed => () => seed / 0x100000000

test('fixed Korean Thursdays: sales 21:00 to next Thu 19:00, draw 20:00',()=>{
  assert.equal(lotterySchedule(PREV_DRAW).canBuyNow,false)
  assert.equal(lotterySchedule(BUY_START-1).canBuyNow,false)
  assert.equal(lotterySchedule(BUY_START).canBuyNow,true)
  assert.equal(lotterySchedule(CLOSE-1).canBuyNow,true)
  assert.equal(lotterySchedule(CLOSE).canBuyNow,false)
  assert.equal(lotterySchedule(DRAW-1).canBuyNow,false)
  assert.equal(lotterySchedule(DRAW).canBuyNow,false)
  assert.equal(lotterySchedule(NEXT_START-1).canBuyNow,false)
  assert.equal(lotterySchedule(NEXT_START).canBuyNow,true)
  assert.equal(lotterySchedule(BUY_START).drawAtMs,DRAW)
  assert.equal(lotterySchedule(NEXT_START).drawAtMs,DRAW+7*24*3600000)
  assert.equal(lotterySchedule(BUY_START).salesCloseAtMs,CLOSE)
})

test('exactly one 1,000-won no-number ticket per draw and no overdraft',()=>{
  assert.equal(LOTTERY_TICKET_PRICE_WON,1000)
  assert.equal(LOTTERY_RANKS.reduce((a,v)=>a+v.probability,0),100)
  const initial=createFunded(10_000)
  assert.equal(canBuyLotteryTicket(initial,BUY_START),true)
  const purchased=buyLotteryTicket(initial,BUY_START,()=>0)
  assert.equal(purchased.management.funds,9000)
  assert.equal(purchased.management.lottery.tickets.length,1)
  assert.equal(purchased.management.lottery.tickets[0].rank,null)
  assert.equal(purchased.management.lottery.tickets[0].drawAtMs,DRAW)
  assert.equal(buyLotteryTicket(purchased,BUY_START+1000,()=>0),purchased)
  assert.equal(buyLotteryTicket(initial,BUY_START-1,()=>0),initial)
  assert.equal(buyLotteryTicket(initial,CLOSE,()=>0),initial)
  assert.equal(buyLotteryTicket(createFunded(999),BUY_START,()=>0).management.lottery.tickets.length,0)
})

test('all seven ranks have monotonically increasing chances and exactly 100% total',()=>{
  assert.deepEqual(LOTTERY_RANKS.map(x=>[x.rank,x.probability,x.amountWon,x.installments]),[
    [1,1,500000,12],[2,3,200000,6],[3,6,100000,3],
    [4,10,50000,1],[5,15,30000,1],[6,25,10000,1],[7,40,5000,1]
  ])
  const tally=[0,0,0,0,0,0,0]
  for(let seed=0;seed<10000;seed++)tally[lotteryRankForSeed(seed).rank-1]++
  assert.deepEqual(tally,[100,300,600,1000,1500,2500,4000])
})

test('draw automatically announces and settles full 7th-prize once, even after refresh',()=>{
  const bought=buyLotteryTicket(createFunded(10000),BUY_START,makeSeed(8000))
  const before=advanceManagement(bought,DRAW-1,()=>0)
  assert.equal(before.management.lottery.tickets[0].rank,null)
  const won=advanceManagement(before,DRAW,()=>0)
  assert.equal(won.management.lottery.tickets[0].rank,7)
  assert.equal(won.management.lottery.tickets[0].paidWon,5000)
  assert.equal(won.management.funds,14000)
  assert.equal(won.management.earnedTotal,5000)
  assert.equal(advanceManagement(won,DRAW,()=>0),won)
  assert.equal(advanceManagement(won,DRAW+100000,()=>0),won)
})

test('1st prize 12 monthly installments including draw month and no duplicate payout',()=>{
  const bought=buyLotteryTicket(createFunded(10000),BUY_START,makeSeed(0))
  const first=advanceLottery(bought,DRAW)
  assert.equal(first.management.lottery.tickets[0].rank,1)
  assert.equal(first.management.funds,509000)
  assert.equal(first.management.lottery.tickets[0].paidInstallments,1)
  const second=advanceLottery(first,pensionPaymentAt(DRAW,1))
  assert.equal(second.management.funds,1009000)
  assert.equal(second.management.lottery.tickets[0].paidInstallments,2)
  const last=advanceLottery(second,pensionPaymentAt(DRAW,11))
  assert.equal(last.management.lottery.tickets[0].paidInstallments,12)
  assert.equal(last.management.lottery.tickets[0].paidWon,6_000_000)
  assert.equal(last.management.funds,6_009_000)
  assert.equal(advanceLottery(last,pensionPaymentAt(DRAW,12)),last)
})

test('2nd and 3rd prize installment totals with offline catch-up',()=>{
  for(const [seed,rank,amount,count] of [[100,2,200000,6],[400,3,100000,3]]){
    const bought=buyLotteryTicket(createFunded(1000),BUY_START,makeSeed(seed))
    const after=advanceLottery(bought,pensionPaymentAt(DRAW,count+2))
    const ticket=after.management.lottery.tickets[0]
    assert.equal(ticket.rank,rank)
    assert.equal(ticket.paidInstallments,count)
    assert.equal(ticket.paidWon,amount*count)
    assert.equal(after.management.funds,amount*count)
    assert.equal(advanceLottery(after,pensionPaymentAt(DRAW,count+3)),after)
  }
})

test('month-end pension dates clamp and do not drift',()=>{
  const origin=t('2027-01-31T11:00:00Z') // Jan 31, 20:00 KST
  assert.equal(pensionPaymentAt(origin,0),origin)
  assert.equal(pensionPaymentAt(origin,1),t('2027-02-28T11:00:00Z'))
  assert.equal(pensionPaymentAt(origin,2),t('2027-03-31T11:00:00Z'))
})

test('another purchase is available after next Thu 21:00 and history stays unchanged',()=>{
  const first=buyLotteryTicket(createFunded(5000),BUY_START,makeSeed(8000))
  const drawn=advanceLottery(first,DRAW)
  const second=buyLotteryTicket(drawn,NEXT_START,makeSeed(9000))
  assert.equal(second.management.lottery.tickets.length,2)
  assert.equal(second.management.lottery.tickets[0].rank,7)
  assert.equal(second.management.lottery.tickets[1].rank,null)
  assert.equal(buyLotteryTicket(second,NEXT_START,makeSeed(100)),second)
})

test('lottery can only spend management funds; taxi money is untouched',()=>{
  const inactive={contentId:'taxi',taxiFunds:500000,management:createFunded(5000).management}
  assert.equal(buyLotteryTicket(inactive,BUY_START),inactive)
  assert.equal(canBuyLotteryTicket(inactive,BUY_START),false)
})
