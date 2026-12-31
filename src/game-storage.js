import {createDeviceState,applyDeviceRequest,DEVICE_SAVE_ID} from './device-game-engine.js'
import { createGameState, applyGameAction, migrateGameState } from './game-basic.js'

// Independent from the existing MYON personal schedule database.
export const GAME_DB_NAME = 'myon-personal-game'
const STORE = 'game-state'
function openGameStorage() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(new Error('게임 저장소를 사용할 수 없습니다.')); return }
    const request = globalThis.indexedDB.open(GAME_DB_NAME, 1)
    let blocked = false
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'id' })
    }
    request.onblocked = () => { blocked = true; reject(new Error('게임 저장소가 다른 창에서 사용 중입니다.')) }
    request.onerror = () => reject(request.error || new Error('게임 저장소 열기 실패'))
    request.onsuccess = () => {
      const db = request.result
      if (blocked) { db.close(); return }
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}
// Read and update the latest state in one transaction, so simultaneous tabs cannot award twice.
export async function transactGame(command = {}) {
  const db = await openGameStorage()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      const store = tx.objectStore(STORE)
      let result, failure
      tx.onerror = () => reject(failure || tx.error || new Error('게임 저장 실패'))
      tx.onabort = () => reject(failure || tx.error || new Error('게임 저장 실패'))
      tx.oncomplete = () => resolve(result)
      const read = store.get('main')
      read.onsuccess = () => {
        try {
          const previous = read.result
          if (previous && (![1,2].includes(previous.version) || !Array.isArray(previous.offers))) throw new Error('지원하지 않는 게임 저장 형식입니다.')
          const current = previous ? migrateGameState(previous) : createGameState()
          result = applyGameAction(current, command)
          if (!previous || result !== previous) store.put(result)
        } catch (error) { failure = error; tx.abort() }
      }
    })
  } finally { db.close() }
}

// Separate key in the existing device database; never overwrite legacy/cloud-era records.
export async function deviceGameApi(path,options={}){
 const db=await openGameStorage()
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE)
  let result,failure
  tx.oncomplete=()=>resolve(result)
  tx.onabort=()=>reject(failure||tx.error||new Error('기기 저장 실패'))
  tx.onerror=()=>reject(failure||tx.error||new Error('기기 저장 실패'))
  const read=store.get(DEVICE_SAVE_ID)
  read.onsuccess=()=>{
   try{
    const previous=read.result,s=previous||createDeviceState()
    if(s.version!==1)throw Error('지원하지 않는 리온 저장 형식')
    const before=previous?JSON.stringify(s):null
    result=applyDeviceRequest(s,path,options,Date.now())
    if(before!==JSON.stringify(s))store.put(s)
   }catch(e){failure=e;tx.abort()}
  }
 })}finally{db.close()}
}
