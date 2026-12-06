'use strict';
async function checkUpdate(force=false){
  if(window.MYON_DEV_MODE)return;
  if(startedAt===null||checking||applying||(!force&&performance.now()-lastCheck<UPDATE_INTERVAL)||!/^[a-f0-9]{40}$/.test(BUILD_REVISION))return;
  checking=true;
  lastCheck=performance.now();
  const controller=new AbortController();
  const timeout=window.setTimeout(()=>controller.abort(),8000);
  try{
    const url=new URL('revision.txt',location.href);
    url.searchParams.set('_',String(Date.now()));
    const response=await fetch(url,{cache:'no-store',signal:controller.signal});
    if(!response.ok)return;
    const revision=(await response.text()).trim();
    if(!/^[a-f0-9]{40}$/.test(revision))return;
    availableRevision=revision===BUILD_REVISION?null:revision;
    notice.hidden=!availableRevision;
  }catch(error){
    // A failed check must never interrupt local play.
  }finally{window.clearTimeout(timeout);checking=false}
}

applyButton.addEventListener('click',()=>{
  if(window.MYON_DEV_MODE||!availableRevision||applying)return;
  update();if(!saveSession())return;
  const url=new URL(location.href);
  url.searchParams.set('update',availableRevision);url.searchParams.set('_',String(Date.now()));
  try{sessionStorage.setItem(UPDATE_SCROLL_KEY,String(window.scrollY));sessionStorage.setItem(UPDATE_VIEW_KEY,currentPage);sessionStorage.setItem(UPDATE_RESUME_KEY,availableRevision)}
  catch(error){showSaveError('현재 화면을 유지할 수 없어 업데이트를 적용하지 않았습니다.');return}
  applying=true;applyButton.disabled=true;location.replace(url.href);
});
