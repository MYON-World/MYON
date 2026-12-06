'use strict';
function showSaveError(message){saveError.textContent=message;saveError.hidden=!message}
function saveSession(){
  if(window.MYON_DEV_MODE)return true;
  if(!state||saveBlocked)return false;
  try{localStorage.setItem(SAVE_KEY,JSON.stringify({...state,rule:SAVE_RULE,revision:BUILD_REVISION}));showSaveError('');return true}
  catch(error){showSaveError('저장할 수 없습니다. 브라우저 저장 공간을 확인해 주세요.');return false}
}
function readSession(){
  if(window.MYON_DEV_MODE)return null;
  try{
    const raw=localStorage.getItem(SAVE_KEY);
    if(raw===null)return null;
    const saved=migrateFixedSlots(migrateSave(JSON.parse(raw)));
    if(!validState(saved))throw Error('Invalid save');
    return saved;
  }catch(error){saveBlocked=true;showSaveError('저장 데이터를 읽을 수 없습니다. 덮어쓰지 않고 보존합니다.');return null}
}
