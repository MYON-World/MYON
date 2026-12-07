// 구축 시즌 전용 저장 공간. 과거 MYON 저장소에는 접근하지 않는다.
export const SAVE_SCHEMA_VERSION = 1
const DB_NAME = 'myon-build-season-v1'
const DB_VERSION = 1
const STORE_NAME = 'saves'
const SAVE_KEY = 'current'

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('저장소를 열지 못했습니다.'))
    request.onblocked = () => reject(new Error('다른 탭에서 저장소를 사용 중입니다. 해당 탭을 닫고 다시 확인해 주세요.'))
  })
}

function validateSave(save) {
  if (!save || typeof save !== 'object' || Array.isArray(save) || !Number.isInteger(save.schemaVersion)) {
    throw new Error('저장 데이터 형식을 인식할 수 없습니다. 기존 데이터는 변경하지 않았습니다.')
  }
  if (save.schemaVersion !== SAVE_SCHEMA_VERSION) {
    throw new Error('지원되지 않는 세이브 버전입니다. 기존 데이터는 변경하지 않았습니다.')
  }
  if (!save.state || typeof save.state !== 'object' || Array.isArray(save.state)) {
    throw new Error('세이브 내용 확인에 실패했습니다. 기존 데이터는 변경하지 않았습니다.')
  }
}

// 현재는 세이브 껍데기 v1만 정의되어 있으므로, 기존 v1은 검증만 한다.
// 향후 버전 변환 규칙이 확정되기 전까지 알 수 없는 데이터는 자동 변환하지 않는다.
export async function prepareWorldSave() {
  if (!('indexedDB' in window)) {
    throw new Error('브라우저 저장소를 사용할 수 없어 게임을 시작할 수 없습니다.')
  }

  const db = await openDatabase()
  try {
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      throw new Error('세이브 저장 공간을 확인할 수 없습니다.')
    }
    return await new Promise((resolve, reject) => {
      let result
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.oncomplete = () => resolve(result)
      tx.onerror = () => reject(tx.error || new Error('세이브 저장 작업에 실패했습니다.'))
      tx.onabort = () => reject(tx.error || new Error('세이브 확인이 중단됐습니다.'))
      const store = tx.objectStore(STORE_NAME)
      const request = store.get(SAVE_KEY)
      request.onsuccess = () => {
        const existing = request.result
        if (existing === undefined) {
          const now = new Date().toISOString()
          // 게임 규칙을 정의하지 않은 상태이므로 진행 데이터는 빈 객체로 시작한다.
          store.add({ schemaVersion: SAVE_SCHEMA_VERSION, createdAt: now, updatedAt: now, state: {} }, SAVE_KEY)
          result = { status: 'created', schemaVersion: SAVE_SCHEMA_VERSION }
          return
        }
        try {
          validateSave(existing)
          result = { status: 'current', schemaVersion: SAVE_SCHEMA_VERSION }
        } catch (error) {
          reject(error)
          tx.abort()
        }
      }
    })
  } finally {
    db.close()
  }
}
