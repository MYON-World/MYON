// Keep one ID per browser installation; reopening the game resumes the same device's clocks.
const key='myon-game-device-id'
const valid=value=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value||'')
function getGameDeviceId(){
 try{let id=localStorage.getItem(key);if(!valid(id)){id=crypto.randomUUID();localStorage.setItem(key,id)}return id}
 catch{try{let id=sessionStorage.getItem(key);if(!valid(id)){id=crypto.randomUUID();sessionStorage.setItem(key,id)}return id}catch{return globalThis.crypto?.randomUUID?.()||'legacy'}}
}
export const gameDeviceId=getGameDeviceId()
