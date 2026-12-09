export const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const UPDATE_ATTEMPT = 'myon-update-attempt'
const UPDATE_NONCE = 'myon-update-nonce'
export const MAX_UPDATE_ATTEMPTS = 3

export function revisionRequestUrl(baseUrl, nonce = Date.now()) {
  const url = new URL(baseUrl)
  url.searchParams.set('_myon', String(nonce))
  return url.href
}
export function updateAttempts(href) {
  const count = Number(new URL(href).searchParams.get(UPDATE_ATTEMPT))
  return Number.isSafeInteger(count) && count > 0 ? count : 0
}
export function cleanUpdateUrl(href) {
  const url = new URL(href)
  url.searchParams.delete(UPDATE_ATTEMPT)
  url.searchParams.delete(UPDATE_NONCE)
  return url.href
}
export function nextUpdateUrl(href, nonce = Date.now()) {
  const count = updateAttempts(href)
  if (count >= MAX_UPDATE_ATTEMPTS) return null
  const url = new URL(href)
  url.searchParams.set(UPDATE_ATTEMPT, String(count + 1))
  url.searchParams.set(UPDATE_NONCE, String(nonce))
  return url.href
}
export function entryDecision(version, href) {
  if (version === 'current') return 'enter'
  if (version === 'update') return updateAttempts(href) < MAX_UPDATE_ATTEMPTS ? 'reload' : 'blocked'
  return updateAttempts(href) > 0 ? 'blocked' : 'enter'
}

export async function checkRevision({ fetcher, url, revision, timeout = 2500 }) {
  if (!revision) return 'unavailable'
  const controller = new AbortController()
  let timer
  try {
    return await Promise.race([
      (async () => {
        const response = await fetcher(url, { cache: 'no-store', signal: controller.signal })
        if (!response.ok) return 'unavailable'
        const latest = (await response.text()).trim()
        if (!/^[a-f0-9]{40}$/i.test(latest)) return 'unavailable'
        return latest.toLowerCase() === revision.toLowerCase() ? 'current' : 'update'
      })(),
      new Promise(resolve => { timer = setTimeout(() => { resolve('unavailable'); controller.abort() }, timeout) })
    ])
  } catch { return 'unavailable' }
  finally { clearTimeout(timer) }
}

export async function runEntryChecks({ revisionCheck, onStep, delay = wait, requireVerified = false }) {
  onStep('업데이트 확인 중…')
  const [version] = await Promise.all([revisionCheck(), delay(1000)])
  if (version === 'update') {
    onStep('새 버전 감지 · 자동 업데이트 중…')
    await delay(600)
    return version
  }
  if (version === 'unavailable' && requireVerified) return version
  onStep('유저 상태 확인 중…')
  await delay(1000)
  onStep('최신 데이터 확인 중…')
  await delay(1000)
  onStep(version === 'current' ? '연결 완료' : '버전 확인 불가 · 현재 화면으로 진입')
  await delay(600)
  return version
}
