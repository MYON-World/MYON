import { publicGameMissions, acceptGameMission, accountGameProgress, importLegacyGameCounts, startCapacityUpgrade, publicBankMissions, publicAdminMissions, publicPropertyMissions } from './game-missions.js'
import {readCharacter,readCharacterWithResidence,createCharacter,readNameChange,changeCharacterName} from './game-character.js'
import {validStartRegionCodes} from './game-region-codes.js'
import {readGameLocation,startGameMovement,visitGameFacility} from './game-location.js'
import {changeGameBankWork} from './game-bank-work.js'
import {startDeviceUpgrade} from './game-device-upgrades.js'
import {changeGameAdminWork} from './game-admin-work.js'
import {changeGamePropertyWork} from './game-property-work.js'
import {getGameBank,openGameBank} from './game-bank.js'
import {readAdminSeason,acknowledgeAdminSeason} from './game-admin-season.js'
import {administrationStaff} from './game-admin-staff.js'
import {propertyStaff} from './game-property-staff.js'
import {readPropertyLease,signPropertyLease,settlePropertyRents} from './game-property-lease.js'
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
async function verifyAccessToken(token, clientId) {
  if (!clientId || typeof token !== 'string' || token.length > 4096) throw Error('invalid');
  const infoResponse = await fetch('https://oauth2.googleapis.com/tokeninfo?access_token='+encodeURIComponent(token));
  if (!infoResponse.ok) throw Error('token');
  const info = await infoResponse.json();
  if ((info.aud || info.audience || info.issued_to) !== clientId || Number(info.expires_in) <= 0 || !Number.isFinite(Number(info.expires_in))) throw Error('audience');
  const response = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {headers:{Authorization:'Bearer '+token}});
  if (!response.ok) throw Error('userinfo');
  const claims = await response.json();
  if (!claims.sub || claims.email_verified !== true || typeof claims.email !== 'string' || (info.sub && info.sub !== claims.sub)) throw Error('claims');
  return claims;
}
export default {
 async scheduled(event,env,ctx) { ctx.waitUntil(env.DB.prepare('DELETE FROM schedule_sync WHERE expires_at <= ?').bind(Date.now()).run()); ctx.waitUntil(settlePropertyRents(env.DB,Date.now())); },
 async fetch(request,env) {
  const path=new URL(request.url).pathname;
  const headers={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization, X-MYON-Device','Cache-Control':'no-store','Vary':'Origin'};
  const json=(body,status=200)=>Response.json(body,{status,headers});
  if(request.method==='OPTIONS') return new Response(null,{status:204,headers});
  if(request.method==='GET'&&path==='/api/time') return json({serverTime:Date.now()});
  if(request.method==='GET'&&(path==='/'||path==='/api/health')){
    try{const row=await env.DB.prepare("SELECT value FROM myon_metadata WHERE key = 'schema_version'").first();const ok=row?.value==='1';return json({service:'myon-api',ok},ok?200:503)}catch{return json({service:'myon-api',ok:false},503)}
  }
  if(request.headers.get('Origin')!==ORIGIN) return json({error:'Forbidden'},403);
  try{
   if(path==='/api/game-missions'&&request.method==='GET'){
    const regionCode=new URL(request.url).searchParams.get('regionCode')||''
    if(regionCode&&!validStartRegionCodes.has(regionCode))return json({error:'잘못된 지역입니다.'},400)
    return await publicGameMissions(env.DB,json,Date.now(),regionCode)
   }
   if(path==='/api/auth/google'&&request.method==='POST'){
    let claims;try{const body=await request.json();claims=body.access_token ? await verifyAccessToken(body.access_token,env.GOOGLE_CLIENT_ID) : await verify(body.credential,env.GOOGLE_CLIENT_ID)}catch{return json({error:'Google 인증 실패'},401)}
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
   const deviceId=request.headers.get('X-MYON-Device')||'legacy';
   if(deviceId!=='legacy'&&!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(deviceId))return json({error:'잘못된 기기 식별자입니다.'},400);
   if(path==='/api/auth/logout'&&request.method==='POST'){await env.DB.prepare('DELETE FROM myon_sessions WHERE token_hash=?').bind(digest).run();return json({ok:true})}
   if(path==='/api/auth/me'&&request.method==='GET'){
    const user=await env.DB.prepare('SELECT u.name,u.email FROM myon_sessions s JOIN myon_users u ON u.google_sub=s.google_sub WHERE s.token_hash=? AND s.expires_at>?').bind(digest,Date.now()).first();
    return user?json({user}):json({error:'Unauthorized'},401);
   }
   if(path==='/api/game-character-name'&&['GET','POST'].includes(request.method)){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    if(request.method==='GET')return readNameChange(env.DB,session.google_sub,json,Date.now(),deviceId)
    let body;try{body=await request.json()}catch{return json({error:'잘못된 변경 요청입니다.'},400)}
    return changeCharacterName(env.DB,session.google_sub,body,json,Date.now(),deviceId)
   }
   if(path==='/api/game-character'&&['GET','POST'].includes(request.method)){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    if(request.method==='GET')return json({character:await readCharacterWithResidence(env.DB,session.google_sub)})
    let body;try{body=await request.json()}catch{return json({error:'잘못된 캐릭터 등록 요청입니다.'},400)}
    return await createCharacter(env.DB,session.google_sub,body,json)
   }
   if(path==='/api/game-location'&&['GET','POST'].includes(request.method)){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    if(request.method==='GET')return readGameLocation(env.DB,session.google_sub,json,Date.now(),deviceId)
    let body;try{body=await request.json()}catch{return json({error:'잘못된 이동 요청입니다.'},400)}
    if(body?.action==='visit')return visitGameFacility(env.DB,session.google_sub,body,json,Date.now(),deviceId)
    return startGameMovement(env.DB,session.google_sub,body,json,Date.now(),deviceId)
   }
   if(path==='/api/game-property-lease'&&['GET','POST'].includes(request.method)){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    if(request.method==='GET')return readPropertyLease(env.DB,session.google_sub,json,Date.now())
    let body;try{body=await request.json()}catch{return json({error:'잘못된 계약 요청입니다.'},400)}
    return signPropertyLease(env.DB,session.google_sub,body,json,Date.now(),deviceId)
   }
   if(path==='/api/game-property-staff'&&request.method==='GET'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    const character=await readCharacter(env.DB,session.google_sub)
    if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.'},409)
    const arrived=await env.DB.prepare("SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='property') OR (target_id='property' AND arrives_at_ms<=?))").bind(session.google_sub,deviceId,character.startRegionCode,Date.now()).first()
    if(!arrived)return json({error:'부동산에 도착한 뒤 이용해 주세요.'},409)
    const roster=await propertyStaff(env.DB,character.startRegionCode)
    return json({staff:roster[0],roster})
   }
   if(path==='/api/game-admin-staff'&&request.method==='GET'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    const character=await readCharacter(env.DB,session.google_sub)
    if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.'},409)
    const arrived=await env.DB.prepare("SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='administration') OR (target_id='administration' AND arrives_at_ms<=?))").bind(session.google_sub,deviceId,character.startRegionCode,Date.now()).first()
    if(!arrived)return json({error:'행정센터에 도착한 뒤 이용해 주세요.'},409)
    return json({staff:await administrationStaff(env.DB,character.startRegionCode)})
   }
   if(path==='/api/game-admin-season'&&['GET','POST'].includes(request.method)){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    if(request.method==='GET')return readAdminSeason(env.DB,session.google_sub,json)
    let body;try{body=await request.json()}catch{return json({error:'잘못된 요청입니다.'},400)}
    return acknowledgeAdminSeason(env.DB,session.google_sub,body,json,Date.now())
   }
   if(path==='/api/game-admin-work'&&request.method==='POST'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    let body;try{body=await request.json()}catch{return json({error:'잘못된 업무 공간 요청입니다.'},400)}
    return changeGameAdminWork(env.DB,session.google_sub,body,json,Date.now(),deviceId)
   }
   if(path==='/api/game-admin-missions'&&request.method==='GET'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    const character=await readCharacter(env.DB,session.google_sub)
    if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
    const arrived=await env.DB.prepare("SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='administration') OR (target_id='administration' AND arrives_at_ms<=?))").bind(session.google_sub,deviceId,character.startRegionCode,Date.now()).first()
    if(!arrived)return json({error:'행정센터에 도착한 뒤 이용해 주세요.',code:'ADMIN_ARRIVAL_REQUIRED'},409)
    return publicAdminMissions(env.DB,json,Date.now(),character.startRegionCode)
   }
   if(path==='/api/game-property-work'&&request.method==='POST'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    let body;try{body=await request.json()}catch{return json({error:'잘못된 업무 공간 요청입니다.'},400)}
    return changeGamePropertyWork(env.DB,session.google_sub,body,json,Date.now(),deviceId)
   }
   if(path==='/api/game-property-missions'&&request.method==='GET'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    const character=await readCharacter(env.DB,session.google_sub)
    if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
    const arrived=await env.DB.prepare("SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='property') OR (target_id='property' AND arrives_at_ms<=?))").bind(session.google_sub,deviceId,character.startRegionCode,Date.now()).first()
    if(!arrived)return json({error:'부동산에 도착한 뒤 이용해 주세요.',code:'ADMIN_ARRIVAL_REQUIRED'},409)
    return publicPropertyMissions(env.DB,json,Date.now(),character.startRegionCode)
   }
   if(path==='/api/game-bank-work'&&request.method==='POST'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    let body;try{body=await request.json()}catch{return json({error:'잘못된 요청입니다.'},400)}
    return changeGameBankWork(env.DB,session.google_sub,body,json,Date.now(),deviceId)
   }
   if(path==='/api/game-bank-missions'&&request.method==='GET'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    const character=await readCharacter(env.DB,session.google_sub)
    if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
    const now=Date.now()
    const arrived=await env.DB.prepare("SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='bank') OR (target_id='bank' AND arrives_at_ms<=?))").bind(session.google_sub,deviceId,character.startRegionCode,now).first()
    if(!arrived)return json({error:'은행에 도착한 뒤 이용해 주세요.',code:'BANK_ARRIVAL_REQUIRED'},409)
    return publicBankMissions(env.DB,json,now,character.startRegionCode)
   }
   if(path==='/api/game-bank'&&['GET','POST'].includes(request.method)){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    if(request.method==='GET')return getGameBank(env.DB,session.google_sub,json,Date.now())
    return openGameBank(env.DB,session.google_sub,json,Date.now(),deviceId)
   }
   if(path==='/api/game-state'&&['GET','POST'].includes(request.method)){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    if(request.method==='POST'){
     let body;try{body=await request.json()}catch{return json({error:'Invalid legacy counts'},400)}
     return await importLegacyGameCounts(env.DB,session.google_sub,body,json)
    }
    return await accountGameProgress(env.DB,session.google_sub,json,Date.now(),deviceId)
   }
   if(path==='/api/game-upgrades/start'&&request.method==='POST'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    if(!(await readCharacter(env.DB,session.google_sub))?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
    let body;try{body=await request.json()}catch{return json({error:'잘못된 업그레이드 요청입니다.'},400)}
    return await startCapacityUpgrade(env.DB,session.google_sub,body,json)
   }
   if(path==='/api/game-device-upgrades/start'&&request.method==='POST'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first()
    if(!session)return json({error:'Unauthorized'},401)
    if(!(await readCharacter(env.DB,session.google_sub))?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
    let body;try{body=await request.json()}catch{return json({error:'잘못된 업그레이드 요청입니다.'},400)}
    return await startDeviceUpgrade(env.DB,session.google_sub,body,json)
   }
   if(path==='/api/game-missions/accept'&&request.method==='POST'){
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Date.now()).first();
    if(!session)return json({error:'Unauthorized'},401);
    const character=await readCharacter(env.DB,session.google_sub)
    if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
    let body;try{body=await request.json()}catch{return json({error:'잘못된 임무 요청입니다.'},400)}
    return await acceptGameMission(env.DB,session.google_sub,body,json,Date.now(),character.startRegionCode,deviceId);
   }
   if(path==='/api/schedule-sync'){
    const now=Date.now();
    const session=await env.DB.prepare('SELECT google_sub FROM myon_sessions WHERE token_hash=? AND expires_at>?').bind(digest,now).first();
    if(!session)return json({error:'Unauthorized'},401);
    const sub=session.google_sub;
    const device=new URL(request.url).searchParams.get('device');
    if(!device || !/^[a-f0-9-]{36}$/.test(device))return json({error:'Invalid device'},400);
    await env.DB.prepare('DELETE FROM schedule_sync WHERE google_sub=? AND expires_at<=?').bind(sub,now).run();
    if(request.method==='GET'){
     const row=await env.DB.prepare('SELECT transfer_id,sender,expires_at FROM schedule_sync WHERE google_sub=? AND expires_at>?').bind(sub,now).first();
     return json({state:!row?'idle':row.sender===device?'sent':'receive',expiresAt:row?.expires_at||0});
    }
    if(request.method==='POST'){
     const body=await request.json();
     if(body.action==='send'){
      if(typeof body.payload!=='string'||new TextEncoder().encode(body.payload).length>1000000)return json({error:'일정 데이터는 1MB 이하여야 합니다.'},413);
      const data=JSON.parse(body.payload);
      if(data.format!=='myon-personal-schedules'||data.version!==1||!Array.isArray(data.records))return json({error:'Invalid payload'},400);
      const id=crypto.randomUUID();
      const result=await env.DB.prepare('INSERT INTO schedule_sync VALUES (?,?,?,?,?) ON CONFLICT(google_sub) DO NOTHING').bind(sub,id,device,body.payload,now+3600000).run();
      return result.meta.changes?json({state:'sent',expiresAt:now+3600000}):json({error:'이미 전송 대기 중인 일정이 있습니다.'},409);
     }
     if(body.action==='receive'){
      const row=await env.DB.prepare('SELECT transfer_id,payload FROM schedule_sync WHERE google_sub=? AND sender<>? AND expires_at>?').bind(sub,device,now).first();
      return row?json({id:row.transfer_id,payload:row.payload}):json({error:'받을 일정이 없습니다.'},404);
     }
     if(body.action==='ack'){
      await env.DB.prepare('DELETE FROM schedule_sync WHERE google_sub=? AND transfer_id=? AND sender<>?').bind(sub,body.id,device).run();
      return json({ok:true});
     }
    }
   }
   return json({error:'Not found'},404);
  }catch{return json({error:'Server error'},500)}
 }
};
