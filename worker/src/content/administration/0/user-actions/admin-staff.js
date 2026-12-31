// Stable staff variants shared by each region's distinct persistent NPCs.
export const ADMIN_STAFF_VARIANTS=Object.freeze([
 Object.freeze({slot:0,gender:'female',imageKey:'admin-registration',role:'분야 등록 담당',description:'새로운 분야와 시설 이용을 안내합니다.',greeting:'어서 오세요. 새로운 분야를 이용하고 싶으신가요?',profile:'admin-registration.webp',desktop:'admin-registration-hd.webp',mobile:'admin-registration.webp'}),
 Object.freeze({slot:1,gender:'male',imageKey:'admin-civil',role:'민원 행정 담당',description:'개인 행정과 생활에 필요한 서비스를 담당합니다.',greeting:'안녕하세요. 어떤 민원 업무를 도와드릴까요?',profile:'admin-civil.webp',desktop:'admin-civil-hd.webp',mobile:'admin-civil.webp'}),
 Object.freeze({slot:2,gender:'female',imageKey:'admin-regional',role:'지역 관리 담당',description:'지역 시설과 현황 정보를 확인하고 정리합니다.',greeting:'어서 오세요. 지역 활동에 필요한 정보가 있으신가요?',profile:'admin-regional.webp',desktop:'admin-regional-hd.webp',mobile:'admin-regional.webp'}),
 Object.freeze({slot:3,gender:'male',imageKey:'admin-records',role:'기록 관리 담당',description:'행정 기록과 문서의 정보를 검토합니다.',greeting:'안녕하세요. 필요한 행정 기록이 있으시면 말씀해 주세요.',profile:'admin-records.webp',desktop:'admin-records-hd.webp',mobile:'admin-records.webp'})
])
export const adminStaffVariant=key=>ADMIN_STAFF_VARIANTS.find(variant=>variant.imageKey===key)||null
