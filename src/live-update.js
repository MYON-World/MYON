// Prepare a new deployment without navigating or removing the visible app.
// All code and styles must come from the same MYON deployment.
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const validRevision=value=>/^[a-f0-9]{40}$/i.test(value)
export function sameAssetUrl(value,base,extension){
 const url=new URL(value,base),root=new URL('assets/',base)
 if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname)||!url.pathname.endsWith(extension))throw Error('Invalid deployment asset')
 return url.href
}
function fresh(url){
 const target=new URL(url);target.searchParams.set('_myon',Date.now().toString());return target.href
}
async function fetchText(url){
 const response=await fetch(fresh(url),{cache:'no-store',signal:AbortSignal.timeout(10000)})
 if(!response.ok)throw Error('Deployment unavailable')
 return response.text()
}
function loadStyle(url){
 const existing=[...document.querySelectorAll('link[rel="stylesheet"]')].find(link=>link.href===url)
 if(existing)return Promise.resolve({link:existing,added:false})
 return new Promise((resolve,reject)=>{
  const link=document.createElement('link')
  link.rel='stylesheet';link.href=url
  const timer=setTimeout(()=>{link.remove();reject(Error('Stylesheet timeout'))},10000)
  link.onload=()=>{clearTimeout(timer);resolve({link,added:true})}
  link.onerror=()=>{clearTimeout(timer);link.remove();reject(Error('Stylesheet failed'))}
  document.head.append(link)
 })
}
async function waitReady(host,page,signedIn){
 const deadline=Date.now()+15000
 while(Date.now()<deadline){
  const shell=host.querySelector('[data-myon-ready="true"]')
  if(shell&&shell.dataset.myonSignedIn===signedIn&&(page!=='game'||shell.querySelector('[data-game-ready="true"]')))return
  await sleep(100)
 }
 throw Error('New screen not ready')
}
export async function applyLiveUpdate({baseUrl,revision,getPage,getGameView}){
 const runtime=window.__myonRuntime,old=runtime?.current
 if(!old||old.revision!==revision)return false
 let staged=null,newApp=null,styles=[]
 try{
  const base=new URL(baseUrl),latest=(await fetchText(new URL('revision.txt',base))).trim()
  if(!validRevision(latest)||latest===revision)return false
  const html=new DOMParser().parseFromString(await fetchText(new URL('index.html',base)),'text/html')
  const script=html.querySelector('script[type="module"][src]')?.getAttribute('src')
  if(!script)throw Error('Missing entry')
  const entry=sameAssetUrl(script,base,'.js')
  const css=[...html.querySelectorAll('link[rel="stylesheet"][href]')].map(link=>sameAssetUrl(link.getAttribute('href'),base,'.css'))
  await import(/* @vite-ignore */ entry)
  const factory=runtime.builds.get(latest)
  if(!factory)throw Error('Revision not available yet')
  for(const href of css)styles.push(await loadStyle(href))
  const page=getPage()
  if(page==='schedule'||document.hidden||runtime.current!==old||old.host.querySelector('[data-game-busy="true"]'))throw Error('Update deferred')
  const scrollTop=(old.host.querySelector('.game-scroll')||old.host.querySelector('.rion-content'))?.scrollTop||0
  staged=document.createElement('div')
  staged.style.cssText='position:fixed;inset:0;visibility:hidden;pointer-events:none;overflow:hidden'
  staged.inert=true
  document.body.append(staged)
  // No user actions can race the final screen handover.
  old.host.inert=true
  newApp=factory(staged,{staged:true,initialPage:page,initialGameView:page==='game'?getGameView?.():null})
  await waitReady(staged,page,old.host.querySelector('[data-myon-signed-in]')?.dataset.myonSignedIn||'false')
  if(getPage()!==page||document.hidden||runtime.current!==old)throw Error('Update deferred')
  // Reveal prepared DOM and remove the old app in a single task; no blank frame.
  old.host.removeAttribute('id')
  staged.id='app';staged.style.cssText='';staged.inert=false
  runtime.current={app:newApp,host:staged,revision:latest}
  const newScroll=staged.querySelector('.game-scroll')||staged.querySelector('.rion-content')
  if(newScroll)newScroll.scrollTop=scrollTop
  old.app.unmount();old.host.remove()
  for(const link of [...document.querySelectorAll('link[rel="stylesheet"]')]){
   if(link.href.startsWith(new URL('assets/',base).href)&&!css.includes(link.href))link.remove()
  }
  runtime.builds.delete(revision)
  return true
 }catch{
  if(runtime.current===old){
   newApp?.unmount();staged?.remove();old.host.inert=false
   for(const style of styles)if(style.added)style.link.remove()
  }
  return false
 }
}
