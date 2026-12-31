// Existing bank missions; preserve catalog order, IDs, titles and durations.
export const bankRows = [
  ["economy","경제","financial-services","금융 서비스","bank-operations","은행 업무 지원","일반 계좌 업무 자료 검토",60,"거래 자료 대사",240],
]

 // Fixed internal duties: one per persistent bank employee slot. The final four
 // are facility-only, so existing public board templates and IDs remain intact.
export const BANK_DUTIES=Object.freeze([
 {slot:0,title:'일반 계좌 업무 자료 검토',minutes:60,intro:'계좌 업무 자료를 검토하고 누락된 정보가 있는지 확인해 주세요.'},
 {slot:1,title:'거래 자료 대사',minutes:240,intro:'거래 기록과 정산 자료가 일치하는지 확인해 주세요.'},
 {slot:2,title:'고객 신청서 정리',minutes:45,intro:'접수된 신청서를 종류별로 정리하고 확인이 필요한 서류를 따로 표시해 주세요.'},
 {slot:3,title:'예적금 상품 안내 자료 정리',minutes:90,intro:'예금과 적금 상품 안내 자료를 확인하고 최신 자료로 정리해 주세요.'},
 {slot:4,title:'전표 및 증빙 자료 확인',minutes:120,intro:'전표와 증빙 자료를 비교해 일치하지 않는 항목을 확인해 주세요.'},
 {slot:5,title:'문서 스캔 및 전산 등록',minutes:30,intro:'정리된 업무 서류를 스캔해 해당 기록에 등록해 주세요.'}
])
export const bankDutyForTitle=title=>BANK_DUTIES.find(duty=>duty.title===title)||null
