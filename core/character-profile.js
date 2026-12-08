// 캐릭터 생성은 최초 한 번. 나이는 실제 날짜의 생성 기념일마다 1년씩 증가한다.
export const PREFERRED_JOBS = Object.freeze([
  '운송·교통', '상업·경영', '건설·기술', '행정·공공', '문화·예술', '미정',
])

export function isCharacterComplete(player) {
  return Boolean(player && typeof player.name === 'string' && player.name.trim() &&
    ['남성', '여성'].includes(player.gender) &&
    Number.isInteger(player.ageAtCreation) && player.ageAtCreation >= 1 && player.ageAtCreation <= 120 &&
    typeof player.ageStartedAt === 'string' && Number.isFinite(Date.parse(player.ageStartedAt)) &&
    PREFERRED_JOBS.includes(player.preferredJob))
}

export function getCharacterAge(player, now = new Date()) {
  if (!isCharacterComplete(player)) return null
  const started = new Date(player.ageStartedAt)
  const today = now instanceof Date ? now : new Date(now)
  if (!Number.isFinite(today.getTime())) return null
  let years = today.getUTCFullYear() - started.getUTCFullYear()
  const anniversary = new Date(started.getTime())
  anniversary.setUTCFullYear(started.getUTCFullYear() + years)
  if (anniversary > today) years -= 1
  return player.ageAtCreation + Math.max(0, years)
}
