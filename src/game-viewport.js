// The browser's visible viewport can change when an OAuth window closes.
export function gameViewportSize(win){
 const v=win.visualViewport
 const normal=v&&Math.abs((v.scale||1)-1)<0.02&&Number.isFinite(v.height)&&v.height>0
 const height=normal?v.height:win.innerHeight
 return {height:Number.isFinite(height)&&height>0?Math.floor(height):0,top:normal&&Number.isFinite(v.offsetTop)?Math.max(0,Math.round(v.offsetTop)):0}
}
export function bindGameViewport(shell,win=window,doc=document){
 if(!shell)return {refresh(){},dispose(){}}
 let stopped=false,timers=[]
 const v=win.visualViewport
 function sync(){
  if(stopped||doc.hidden)return
  const {height,top}=gameViewportSize(win)
  if(height>0){shell.style.setProperty('--game-viewport-height',height+'px');shell.style.setProperty('--game-viewport-top',top+'px')}
 }
 function refresh(){
  if(stopped||doc.hidden)return
  timers.forEach(id=>win.clearTimeout(id))
  sync()
  // Some mobile browsers report the old geometry for a short time after focus.
  timers=[150,500].map(ms=>win.setTimeout(sync,ms))
 }
 const listeners=[[win,'resize',sync],[win,'orientationchange',refresh],[win,'focus',refresh],[win,'pageshow',refresh],[doc,'visibilitychange',refresh],[v,'resize',sync],[v,'scroll',sync]]
 for(const [target,event,listener] of listeners)target?.addEventListener(event,listener)
 refresh()
 return {refresh,dispose(){
  stopped=true;timers.forEach(id=>win.clearTimeout(id))
  for(const [target,event,listener] of listeners)target?.removeEventListener(event,listener)
  shell.style.removeProperty('--game-viewport-height');shell.style.removeProperty('--game-viewport-top')
 }}
}
