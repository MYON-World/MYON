const DB_NAME = 'myon-personal-schedules'
const STORE = 'schedules'

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(new Error('IndexedDB를 사용할 수 없습니다.')); return }
    const request = globalThis.indexedDB.open(DB_NAME, 1)
    let blocked = false
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'id' })
    }
    request.onblocked = () => { blocked = true; reject(new Error('저장소가 다른 창에서 사용 중입니다.')) }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      if (blocked) { db.close(); return }
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

async function access(mode, action) {
  const db = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      tx.onabort = () => reject(tx.error || new Error('일정 저장에 실패했습니다.'))
      tx.onerror = () => reject(tx.error || new Error('일정 저장에 실패했습니다.'))
      const request = action(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(request.result)
    })
  } finally { db.close() }
}

export const loadSchedules = () => access('readonly', store => store.getAll())
export const saveSchedule = item => access('readwrite', store => store.put(item))
export const deleteSchedule = id => access('readwrite', store => store.delete(id))
