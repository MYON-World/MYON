// 이 명단은 버전별로 고정한다. 조합: 성 + 이름 앞 + 이름 뒤, 총 세 글자.
export const NPC_NAME_BANKS = Object.freeze({
  1: Object.freeze({
    surnames: Object.freeze(['김','이','박','최','정','강','조','윤','장','임','한','오','서','신','권','황','안','송','전','홍']),
    givenFirst: Object.freeze(['서','지','하','수','민','도','시','예','유','현','준','태','은','채','재','승','다','정','연','성']),
    givenLast: Object.freeze(['윤','우','연','아','빈','현','준','원','호','진','율','영','민','희','린','서','혁','은','주','성']),
  }),
})
export const NPC_NAME_VERSION = 1
