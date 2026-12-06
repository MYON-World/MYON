const art=import.meta.env.BASE_URL+'assets/myon-damaged.jpg';
let mounted=false;
export function applyStoryTheme(saved){
 const enabled=(saved?.rion?.levels?.ui??-1)>=1;
 document.body.classList.toggle('ui1',enabled);
 if(enabled)document.body.style.setProperty('--myon-planet-image',`url("${art}")`);
 if(enabled&&!mounted){mounted=true;mountBackground()}
}
function mountBackground(){
const canvas=document.createElement('canvas');canvas.className='myon-effects';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas);
// A separate full-screen image shader preserves the original art and animates its surface.
const surface=document.createElement('canvas');surface.id='planet-motion';document.body.prepend(surface);
surface.hidden=true;
const gl=surface.getContext('webgl',{alpha:false,antialias:false});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let program,tex,ready=false;
if(gl){try{
const shader=(type,src)=>{let a=gl.createShader(type);gl.shaderSource(a,src);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a};
program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,`attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`));
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision mediump float;
uniform sampler2D art;uniform vec2 size;uniform float time;
void main(){vec2 uv=gl_FragCoord.xy/size;uv.y=1.-uv.y;float ratio=size.x/size.y;float ar=1672./941.;vec2 fit=vec2(min(1.,ratio/ar),min(1.,ar/ratio));uv=(uv-.5)*fit+.5;
vec3 c=texture2D(art,clamp(uv,0.,1.)).rgb;
float hot=max(0.,c.r-c.b*1.3)*smoothstep(.15,.65,c.r);float wave=.5+.5*sin(time*.65+uv.x*27.-uv.y*15.);c+=vec3(1.,.22,.025)*hot*(.06+.23*pow(wave,3.));
float flare=exp(-length((uv-vec2(.79,.24))*vec2(9.,12.))*3.)*(.35+.08*sin(time*.35));c+=vec3(.4,.55,.8)*flare;
float vign=1.-.35*length((gl_FragCoord.xy/size-.5)*1.25);gl_FragColor=vec4(c*vign*.86,1.);}`));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);let loc=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);let im=new Image();im.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);ready=true;surface.hidden=false};im.src=art;
}catch(e){console.warn(e);surface.hidden=true}}
const ctx=canvas.getContext('2d');if(!ctx)return;let w,h,dpr,particles=[];const rand=(a,b)=>a+Math.random()*(b-a);let last=0;
function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);surface.width=Math.min(1600,w*dpr);surface.height=surface.width*h/w;particles=Array.from({length:38},()=>({x:rand(0,1),y:rand(0,1),z:rand(.15,1),vx:rand(-.004,.004),vy:rand(-.005,.002),spin:rand(-.25,.25),angle:rand(0,6.28),r:rand(.6,2.5)}))}resize();addEventListener('resize',resize);
function draw(ms){requestAnimationFrame(draw);if(document.hidden||!document.body.classList.contains('ui1'))return;const t=reduced?0:ms/1000,dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(ready){gl.viewport(0,0,surface.width,surface.height);gl.uniform2f(gl.getUniformLocation(program,'size'),surface.width,surface.height);gl.uniform1f(gl.getUniformLocation(program,'time'),t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}ctx.clearRect(0,0,w,h);if(reduced)return;
const scale=Math.max(w/1672,h/941),ox=(w-1672*scale)/2,oy=(h-941*scale)/2;
for(let i=0;i<5;i++){const sites=[[.54,.27],[.64,.42],[.7,.56],[.76,.7],[.42,.8]],x=ox+sites[i][0]*1672*scale,y=oy+sites[i][1]*941*scale,phase=((t+i*2.9)%14)/14,pulse=Math.exp(-phase*15);let rad=(18+phase*130)*scale;const g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,`rgba(255,200,120,${pulse*.33})`);g.addColorStop(.18,`rgba(255,75,15,${pulse*.23})`);g.addColorStop(1,'rgba(255,40,0,0)');ctx.fillStyle=g;ctx.fillRect(x-rad,y-rad,rad*2,rad*2);if(phase<.35){ctx.strokeStyle=`rgba(255,125,60,${(1-phase/.35)*.15})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y,(8+phase*150)*scale,(5+phase*90)*scale,-.35,0,6.283);ctx.stroke()}}
for(const p of particles){p.x+=p.vx*dt*p.z;p.y+=p.vy*dt*p.z;p.angle+=p.spin*dt;if(p.x<-.03)p.x=1.03;if(p.x>1.03)p.x=-.03;if(p.y<-.03)p.y=1.03;if(p.y>1.03)p.y=-.03;let x=p.x*w,y=p.y*h,r=p.r*p.z;ctx.save();ctx.translate(x,y);ctx.rotate(p.angle);ctx.fillStyle=`rgba(255,${Math.floor(110+p.z*90)},75,${.18+p.z*.55})`;ctx.beginPath();ctx.moveTo(-r,-r*.35);ctx.lineTo(r*.8,-r);ctx.lineTo(r,r*.6);ctx.lineTo(-r*.5,r);ctx.closePath();ctx.fill();ctx.restore()}
// A small orbiting light on a tilted elliptical path.
let a=t*.045;let x=w*.5+Math.cos(a)*w*.42,y=h*.54+Math.sin(a)*h*.19;ctx.fillStyle='rgba(160,220,255,.7)';ctx.shadowBlur=12;ctx.shadowColor='#91def4';ctx.beginPath();ctx.arc(x,y,2.2,0,6.283);ctx.fill();ctx.shadowBlur=0;
}requestAnimationFrame(draw);
}

export function playPrologue(){const panel=document.createElement('section');panel.className='myon-prologue';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','거대한 서막');const img=document.createElement('img');img.src=art;img.alt='망가진 마이온';const p=document.createElement('p');const button=document.createElement('button');button.className='story-button';button.textContent='계속';panel.append(img,p,button);document.body.append(panel);const lines=['우리가 새로운 시작이라 믿었던 순간.','그것은 모든 것이 무너진 이후였다.','망가진 마이온'];let i=0;p.textContent=lines[i];let timer;function next(){clearTimeout(timer);if(++i>=lines.length){panel.remove();return}p.textContent=lines[i];timer=setTimeout(next,3500)}button.onclick=next;timer=setTimeout(next,3500)}
