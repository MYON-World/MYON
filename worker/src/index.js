const ORIGIN = 'https://myon-world.github.io';
const decode = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')), c=>c.charCodeAt(0));
const parse = s => JSON.parse(new TextDecoder().decode(decode(s)));
const hash = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))), b=>b.toString(16).padStart(2,'0')).join('');
async function verify(token, clientId) {
  if (!clientId || typeof token !== 'string' || token.length > 12000) throw Error('invalid');
  const parts=token.split('.');
  if(parts.length!==3) throw Error('invalid');
  const [h,p,s]=parts, header=parse(h), claims=parse(p);
  if(header.alg!=='RS256'||!header.kid) throw Error('invalid');
  const response=await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if(!response.ok) throw Error('keys');
  const jwk=(await response.json()).keys.find(k=>k.kid===header.kid);
  if(!jwk) throw Error('key');
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),new TextEncoder().encode(h+'.'+p))) throw Error('signature');
  const now=Math.floor(Date.now()/1000);
  if(!['accounts.google.com','https://accounts.google.com'].includes(claims.iss)||claims.aud!==clientId||!Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+60||!claims.sub||claims.email_verified!==true||typeof claims.email!=='string') throw Error('claims');
  return claims;
}
export default {
 async fetch(request,env) {
  const path=new URL(request.url).pathname;
  const headers={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization','Cache-Control':'no-store','Vary':'Origin'};
  const json=(body,status=200)=>Response.json(body,{status,headers});
  if(request.method==='OPTIONS') return new Response(null,{status:204,headers});
  if(request.method==='GET'&&path==='/api/time') return json({serverTime:Date.now()});
  if(request.method==='GET'&&(path==='/'||path==='/api/health')){
    try{const row=await env.DB.prepare("SELECT value FROM myon_metadata WHERE key = 'schema_version'").first();const ok=row?.value==='1';return json({service:'myon-api',ok},ok?200:503)}catch{return json({service:'myon-api',ok:false},503)}
  }
  if(request.headers.get('Origin')!==ORIGIN) return json({error:'Forbidden'},403);
  try{
   if(path==='/api/auth/google'&&request.method==='POST'){
    let claims;try{claims=await verify((await request.json()).credential,env.GOOGLE_CLIENT_ID)}catch{return json({error:'Google 인증 실패'},401)}
    const now=Date.now(), token=crypto.randomUUID()+crypto.randomUUID();
    await env.DB.batch([
     env.DB.prepare('INSERT INTO myon_users (google_sub,email,name,created_at) VALUES (?,?,?,?) ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email,name=excluded.name').bind(claims.sub,claims.email,String(claims.name||''),now),
     env.DB.prepare('DELETE FROM myon_sessions WHERE expires_at <= ?').bind(now),
     env.DB.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').bind(await hash(token),claims.sub,now+86400000)
    ]);
    return json({token,user:{name:claims.name||'',email:claims.email}});
   }
   const token=request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9-]{72})$/)?.[1];
   if(!token)return json({error:'Unauthorized'},401);
   const digest=await hash(token);
   if(path==='/api/auth/logout'&&request.method==='POST'){await env.DB.prepare('DELETE FROM myon_sessions WHERE token_hash=?').bind(digest).run();return json({ok:true})}
   if(path==='/api/auth/me'&&request.method==='GET'){
    const user=await env.DB.prepare('SELECT u.name,u.email FROM myon_sessions s JOIN myon_users u ON u.google_sub=s.google_sub WHERE s.token_hash=? AND s.expires_at>?').bind(digest,Date.now()).first();
    return user?json({user}):json({error:'Unauthorized'},401);
   }
   return json({error:'Not found'},404);
  }catch{return json({error:'Server error'},500)}
 }
};
