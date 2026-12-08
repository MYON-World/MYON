// 구축 시즌 전용 IndexedDB. GitHub에는 게임 원본만, 유저 진행은 각 브라우저에 보존한다.
import { createInitialWorldState, hydrateWorldState, reduceWorldState } from './world-model.js'

export const SAVE_SCHEMA_VERSION = 1
// 이 데이터베이스는 첫 출근을 처음부터 다시 시작하는 전용 저장소다.
// 이전 myon-build-season-v1의 current와 reon-first-day-v2는 삭제하거나 읽지 않는다.
// 새 게임 시작 뒤에는 현재 저장소 안에서만 정상적으로 이어서 저장한다.
export const SAVE_DB_NAME = 'myon-reon-first-day-fresh-v3'
const DB_NAME = SAVE_DB_NAME
const DB_VERSION = 1
const STORE_NAME = 'saves'
export const SAVE_SLOT_KEY = 'current'
const SAVE_KEY = SAVE_SLOT_KEY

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

function checkedSave(save) {
  if (!save || typeof save !== 'object' || Array.isArray(save) ||
      save.schemaVersion !== SAVE_SCHEMA_VERSION ||
      !save.state || typeof save.state !== 'object' || Array.isArray(save.state)) {
    throw new Error('세이브 형식이나 버전이 맞지 않습니다. 기존 데이터는 변경하지 않았습니다.')
  }
  return save
}

// IndexedDB의 단일 readwrite 트랜잭션에서 읽기·수정을 수행해 동시 작업 덮어쓰기를 줄인다.
// 완료 이벤트를 받은 뒤에만 성공을 알리며, 검증 실패 시 트랜잭션 전체를 취소한다.
async function transact(modify, createIfMissing = false) {
  if (!('indexedDB' in window)) throw new Error('브라우저 저장소를 사용할 수 없습니다.')
  const db = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      let result
      let failure = null
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.oncomplete = () => resolve(result)
      tx.onerror = () => reject(failure || tx.error || new Error('저장 작업에 실패했습니다.'))
      tx.onabort = () => reject(failure || tx.error || new Error('저장 작업이 취소됐습니다.'))
      const store = tx.objectStore(STORE_NAME)
      const request = store.get(SAVE_KEY)
      request.onerror = () => { failure = request.error || new Error('저장 데이터 읽기 실패') }
      request.onsuccess = () => {
        try {
          const existing = request.result
          if (existing === undefined && !createIfMissing) {
            throw new Error('저장 데이터가 없습니다. 시작 화면에서 먼저 준비해 주세요.')
          }
          const now = new Date().toISOString()
          const save = existing === undefined
            ? { schemaVersion: SAVE_SCHEMA_VERSION, createdAt: now, updatedAt: now, state: createInitialWorldState() }
            : checkedSave(existing)
          const nextState = modify(save.state)
          const changed = existing === undefined || JSON.stringify(save.state) !== JSON.stringify(nextState)
          const updated = changed ? { ...save, state: nextState, updatedAt: now } : save
          if (changed) store.put(updated, SAVE_KEY)
          result = { status: existing === undefined ? 'created' : changed ? 'initialized' : 'current',
            schemaVersion: SAVE_SCHEMA_VERSION, state: structuredClone(updated.state) }
        } catch (error) {
          failure = error
          tx.abort()
        }
      }
    })
  } finally {
    db.close()
  }
}

export function prepareWorldSave() {
  // 기존 버전의 빈 state 객체는 초기 기본 필드만 보완하고 다른 데이터는 보존한다.
  return transact(state => hydrateWorldState(state), true)
}

export function dispatchWorldAction(action) {
  // 실제 화면에서 발생한 이벤트만 저장한다. 샘플 데이터는 여기로 들어오지 않는다.
  return transact(state => reduceWorldState(state, action))
}
