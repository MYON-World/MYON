// 샘플 확인용 네임스페이스만 조회한다. 기존 저장 데이터에 쓰거나 새 DB를 생성하지 않는다.
const DB_NAME = 'myon-world-v1'
const STORE_NAME = 'saves'
const SAVE_KEY = 'current'

export async function loadWorldState() {
  if (!('indexedDB' in window)) {
    return { kind: 'unavailable', reason: 'IndexedDB를 사용할 수 없습니다.' }
  }
  try {
    if (typeof indexedDB.databases !== 'function') {
      return { kind: 'unavailable', reason: '저장소 목록 조회를 지원하지 않는 브라우저입니다.' }
    }
    const databases = await indexedDB.databases()
    if (!databases.some(database => database.name === DB_NAME)) {
      return { kind: 'empty' }
    }
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME)
      request.onupgradeneeded = () => request.transaction?.abort()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error || new Error('저장소 연결 실패'))
      request.onblocked = () => reject(new Error('저장소 접근이 차단되었습니다.'))
    })
    try {
      if (!db.objectStoreNames.contains(STORE_NAME)) return { kind: 'empty' }
      const value = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly')
        const request = tx.objectStore(STORE_NAME).get(SAVE_KEY)
        request.onsuccess = () => resolve(request.result ?? null)
        request.onerror = () => reject(request.error || new Error('저장 데이터 조회 실패'))
      })
      return value ? { kind: 'saved', value } : { kind: 'empty' }
    } finally {
      db.close()
    }
  } catch (error) {
    return { kind: 'unavailable', reason: error instanceof Error ? error.message : '저장소를 확인하지 못했습니다.' }
  }
}
