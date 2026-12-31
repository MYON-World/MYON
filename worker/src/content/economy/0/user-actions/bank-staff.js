// Stable visual variants: append new slots without changing existing NPC identities.
export const BANK_STAFF_VARIANTS=Object.freeze([
 Object.freeze({slot:0,gender:'female',imageKey:'bank-female',desktop:'bank-counter-hd.png',mobile:'bank-counter.webp'}),
 Object.freeze({slot:1,gender:'male',imageKey:'bank-male',desktop:'bank-male-hd.png',mobile:'bank-male.webp'}),
 Object.freeze({slot:2,gender:'female',imageKey:'bank-female-bob',desktop:'bank-female-bob-hd.png',mobile:'bank-female-bob.webp'}),
 Object.freeze({slot:3,gender:'female',imageKey:'bank-female-pony',desktop:'bank-female-pony-hd.png',mobile:'bank-female-pony.webp'})
])
export const bankStaffVariant=key=>BANK_STAFF_VARIANTS.find(variant=>variant.imageKey===key)||null
