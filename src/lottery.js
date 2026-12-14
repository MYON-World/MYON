// MYON in-game weekly pension lottery. No real money or server-side draw.
// Thu 21:00 KST opens sales; next Thu 19:00 closes; Thu 20:00 draws.
const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS
const WEEK_MS = 7 * DAY_MS
const KST_OFFSET_MS = 9 * HOUR_MS
export const LOTTERY_TICKET_PRICE_WON = 1_000
export const LOTTERY_RANKS = Object.freeze([
  Object.freeze({rank:1, probability:1, amountWon:500_000, installments:12}),
  Object.freeze({rank:2, probability:3, amountWon:200_000, installments:6}),
  Object.freeze({rank:3, probability:6, amountWon:100_000, installments:3}),
  Object.freeze({rank:4, probability:10, amountWon:50_000, installments:1}),
  Object.freeze({rank:5, probability:15, amountWon:30_000, installments:1}),
  Object.freeze({rank:6, probability:25, amountWon:10_000, installments:1}),
  Object.freeze({rank:7, probability:40, amountWon:5_000, installments:1})
])
export const createLotteryState = () => ({ tickets: [] })

// Use absolute UTC timestamps and a fixed KST offset (no Korean DST).
export function lotterySchedule(nowMs = Date.now()) {
  const kstNow = nowMs + KST_OFFSET_MS
  const dayStart = Math.floor(kstNow / DAY_MS) * DAY_MS - KST_OFFSET_MS
  const dayOfWeek = new Date(kstNow).getUTCDay()
  const daysSinceThursday = (dayOfWeek - 4 + 7) % 7
  let previousDrawAtMs = dayStart - daysSinceThursday * DAY_MS + 20 * HOUR_MS
  if (previousDrawAtMs > nowMs) previousDrawAtMs -= WEEK_MS
  const drawAtMs = previousDrawAtMs + WEEK_MS
  const salesOpenAtMs = previousDrawAtMs + HOUR_MS
  const salesCloseAtMs = drawAtMs - HOUR_MS
  return {
    drawAtMs, salesOpenAtMs, salesCloseAtMs,
    canBuyNow: nowMs >= salesOpenAtMs && nowMs < salesCloseAtMs
  }
}

function seedForTicket(random) {
  // Store an unpredictable seed on purchase. The result is revealed only
  // after the draw, but never rerolled by refreshing during settlement.
  if (random === Math.random && typeof globalThis.crypto?.getRandomValues === 'function') {
    return globalThis.crypto.getRandomValues(new Uint32Array(1))[0]
  }
  const n = Number(random())
  const u = Number.isFinite(n) ? Math.max(0, Math.min(n, 0.999999999)) : 0
  return Math.floor(u * 0x100000000)
}

export function lotteryRankForSeed(seed) {
  const value = seed % 10000
  let cumulative = 0
  for (const rank of LOTTERY_RANKS) {
    cumulative += rank.probability * 100
    if (value < cumulative) return rank
  }
  return LOTTERY_RANKS[LOTTERY_RANKS.length - 1]
}

// Align payments to the same local Korean date/time as the weekly draw.
// If the target month is shorter, use its last calendar day.
export function pensionPaymentAt(drawAtMs, installmentIndex) {
  const origin = new Date(drawAtMs + KST_OFFSET_MS)
  const baseYear = origin.getUTCFullYear()
  const baseMonth = origin.getUTCMonth()
  const lastDay = new Date(Date.UTC(baseYear, baseMonth + installmentIndex + 1, 0)).getUTCDate()
  const date = Math.min(origin.getUTCDate(), lastDay)
  return Date.UTC(baseYear, baseMonth + installmentIndex, date,
    origin.getUTCHours(), origin.getUTCMinutes(), 0) - KST_OFFSET_MS
}

export function canBuyLotteryTicket(player, nowMs = Date.now()) {
  if (player?.contentId !== 'taxi-management') return false
  const m = player.management
  const schedule = lotterySchedule(nowMs)
  return schedule.canBuyNow &&
    m.funds >= LOTTERY_TICKET_PRICE_WON &&
    !(m.lottery?.tickets ?? []).some(ticket => ticket.drawAtMs === schedule.drawAtMs)
}

export function buyLotteryTicket(player, nowMs = Date.now(), random = Math.random) {
  if (!canBuyLotteryTicket(player, nowMs)) return player
  const m = player.management
  const schedule = lotterySchedule(nowMs)
  const lottery = m.lottery ?? createLotteryState()
  const ticket = {
    drawAtMs: schedule.drawAtMs, purchasedAtMs: nowMs,
    seed: seedForTicket(random), rank: null, paidInstallments: 0, paidWon: 0
  }
  return {
    ...player,
    management: { ...m, funds: m.funds - LOTTERY_TICKET_PRICE_WON,
      lottery: { ...lottery, tickets: [...lottery.tickets, ticket] } }
  }
}

export function advanceLottery(player, nowMs = Date.now()) {
  if (player?.contentId !== 'taxi-management') return player
  const m = player.management
  const tickets = m.lottery?.tickets ?? []
  if (tickets.length === 0) return player
  let totalPaid = 0
  let updated = false
  const next = tickets.map(ticket => {
    if (ticket.drawAtMs > nowMs) return ticket
    const config = ticket.rank === null
      ? lotteryRankForSeed(ticket.seed)
      : LOTTERY_RANKS.find(x => x.rank === ticket.rank)
    if (!config) return ticket
    let paidInstallments = ticket.paidInstallments
    let paidWon = ticket.paidWon
    while (paidInstallments < config.installments &&
      pensionPaymentAt(ticket.drawAtMs, paidInstallments) <= nowMs) {
      paidInstallments++
      paidWon += config.amountWon
      totalPaid += config.amountWon
    }
    if (config.rank === ticket.rank && paidInstallments === ticket.paidInstallments) return ticket
    updated = true
    return { ...ticket, rank: config.rank, paidInstallments, paidWon }
  })
  if (!updated) return player
  return {
    ...player,
    management: {
      ...m, funds: m.funds + totalPaid,
      earnedTotal: m.earnedTotal + totalPaid,
      lottery: { ...m.lottery, tickets: next }
    }
  }
}
