// A game character is separate from the real Google account identity.
export async function readCharacter(db,sub){
 return await db.prepare('SELECT name,gender FROM game_characters WHERE google_sub=?').bind(sub).first()||null
}
export async function createCharacter(db,sub,body,json){
 const name=typeof body?.name==='string'?body.name.normalize('NFC').trim():''
 const gender=body?.gender
 if(!name||Array.from(name).length>24||/[\p{Cc}\p{Cf}]/u.test(name)||!['male','female'].includes(gender))
  return json({error:'캐릭터 이름과 성별을 확인해 주세요.',code:'INVALID_CHARACTER'},400)
 await db.prepare('INSERT INTO game_characters (google_sub,name,gender) VALUES (?,?,?) ON CONFLICT(google_sub) DO NOTHING').bind(sub,name,gender).run()
 const character=await readCharacter(db,sub)
 return character?.name===name&&character?.gender===gender
  ?json({character}):json({error:'이미 등록된 캐릭터가 있습니다.',code:'CHARACTER_EXISTS'},409)
}
