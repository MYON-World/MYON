// Initial stage-zero preview prices. Override by stable leaf field ID as each field is designed.
// These are quoted game rewards, not a balance or a payment.
export const DEFAULT_STAGE_ZERO_HOURLY_REWARD=1000
export const stageZeroHourlyRewards=Object.freeze({})
export function stageZeroReward(fieldId,durationMs){
 if(!Number.isFinite(durationMs)||durationMs<=0)return 0
 const rate=Object.hasOwn(stageZeroHourlyRewards,fieldId)?stageZeroHourlyRewards[fieldId]:DEFAULT_STAGE_ZERO_HOURLY_REWARD
 return Math.round(rate*durationMs/3600000)
}
