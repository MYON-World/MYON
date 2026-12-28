import { reconcileSchedules, splitSchedules, makeRepeatRule, standalone, mutateRepeatRule } from './holiday-countdown.mjs'

import { mergeScheduleBackup } from './schedule-backup.mjs'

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

 // Read, advance recurring occurrences and delete expired rows atomically.
export async function maintainSchedules(nowMs, mutation = null) {
  const db = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      const store = tx.objectStore(STORE)
      let rows
      let originalRows
      let failure
      tx.onabort = () => reject(failure || tx.error || new Error('일정 저장에 실패했습니다.'))
      tx.onerror = () => reject(failure || tx.error || new Error('일정 저장에 실패했습니다.'))
      tx.oncomplete = () => resolve({...splitSchedules(rows),previousSchedules:splitSchedules(originalRows).schedules})
      const request = store.getAll()
      request.onsuccess = () => {
        try {
          const original = request.result
          originalRows = original
          let current = reconcileSchedules(original, nowMs)
          if (mutation?.type === 'replace-sync') {
            current = mutation.records
          } else if (mutation?.type === 'import-backup') {
            current = mergeScheduleBackup(current, mutation.records)
          } else if (mutation?.type === 'edit-repeat' || mutation?.type === 'stop-repeat') {
            current = mutateRepeatRule(current, mutation, nowMs)
          } else if (mutation) {
            const old = current.find(x => x.id === mutation.id)
            if (mutation.expected && (!old || old.date !== mutation.expected.date || old.time !== mutation.expected.time || Boolean(old.archived) !== Boolean(mutation.expected.archived))) throw Error('일정이 이미 변경되었습니다. 다시 선택해 주세요.')
            if (mutation.type === 'save') {
              const item = mutation.item
              const value = !mutation.expected && item.repeat && item.repeat !== 'none' ? makeRepeatRule(item) : standalone(item)
              current = [...current.filter(x => x.id !== mutation.id && x.id !== value.id), value]
            }
            if (mutation.type === 'delete') current = current.filter(x => x.id !== mutation.id)
          }
          rows = reconcileSchedules(current, nowMs)
          const desired = new Map(rows.map(x => [x.id, x]))
          const previous = new Map(original.map(x => [x.id, x]))
          for (const row of original) if (!desired.has(row.id)) store.delete(row.id)
          for (const row of rows) if (JSON.stringify(previous.get(row.id)) !== JSON.stringify(row)) store.put(row)
        } catch (e) { failure = e; tx.abort() }
      }
    })
  } finally { db.close() }
}
