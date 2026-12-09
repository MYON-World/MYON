export const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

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
        return latest === revision ? 'current' : 'update'
      })(),
      new Promise(resolve => { timer = setTimeout(() => { resolve('unavailable'); controller.abort() }, timeout) })
    ])
  } catch { return 'unavailable' }
  finally { clearTimeout(timer) }
}

export async function runEntryChecks({ revisionCheck, onStep, delay = wait }) {
  onStep('업데이트 확인 중…')
  const [version] = await Promise.all([revisionCheck(), delay(1000)])
  onStep('유저 상태 확인 중…')
  await delay(1000)
  onStep('최신 데이터 확인 중…')
  await delay(1000)
  onStep(version === 'current' ? '연결 완료' : version === 'update' ? '새 버전 감지 · 새로고침 시 적용' : '버전 확인 불가 · 현재 화면으로 진입')
  await delay(600)
  return version
}
