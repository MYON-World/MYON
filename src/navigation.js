// 화면 전환의 유일한 기준. 지역 데이터·이동 시간은 후속 단계에서 확장합니다.
export const initialNavigation = Object.freeze({ page: 'entry', region: 'start' })

export function navigate(current, action) {
  if (action === 'start-game' && current.page === 'entry') {
    return { page: 'game', region: 'start' }
  }
  if (action === 'visit-development' && current.page === 'game' && current.region === 'start') {
    return { page: 'game', region: 'development' }
  }
  if (action === 'visit-traffic' && current.page === 'game' && current.region === 'start') {
    return { page: 'game', region: 'traffic' }
  }
  if (action === 'return-start' && current.page === 'game' && ['development', 'traffic'].includes(current.region)) {
    return { page: 'game', region: 'start' }
  }
  if (action === 'exit-game' && current.page === 'game') {
    return { ...initialNavigation }
  }
  return current
}
