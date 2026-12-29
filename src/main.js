import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

// Every deployed entry registers its factory. Importing a newer entry does not
// mount over the visible app; the currently running build stages the new one.
const revision=import.meta.env.VITE_BUILD_REVISION||'development'
const runtime=window.__myonRuntime||(window.__myonRuntime={builds:new Map(),current:null})
runtime.builds.set(revision,(host,props={})=>{
 const app=createApp(App,props)
 app.mount(host)
 return app
})
if(!runtime.current){
 const host=document.getElementById('app')
 const app=runtime.builds.get(revision)(host)
 runtime.current={host,app,revision}
}
