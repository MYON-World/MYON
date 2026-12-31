// Stable visual variants: append new slots without changing existing NPC identities.
export const BANK_STAFF_VARIANTS=Object.freeze([
 Object.freeze({slot:0,gender:'female',imageKey:'bank-female',desktop:'bank-counter-hd.png',mobile:'bank-counter.webp',profile:'bank-female.webp'}),
 Object.freeze({slot:1,gender:'male',imageKey:'bank-male',desktop:'bank-male-hd.png',mobile:'bank-male.webp',profile:'bank-male.webp'}),
 Object.freeze({slot:2,gender:'female',imageKey:'bank-female-bob',desktop:'bank-female-bob-hd.png',mobile:'bank-female-bob.webp',profile:'bank-female-bob.webp'}),
 Object.freeze({slot:3,gender:'female',imageKey:'bank-female-pony',desktop:'bank-female-pony-counter-v2.webp',mobile:'bank-female-pony-counter-mobile-v2.webp',profile:'bank-female-pony-profile.webp'}),
 Object.freeze({slot:4,gender:'male',imageKey:'bank-male-glasses',desktop:'bank-male-glasses-hd.png',mobile:'bank-male-glasses.webp',profile:'bank-male-glasses.webp'}),
 Object.freeze({slot:5,gender:'male',imageKey:'bank-male-crop',desktop:'bank-male-crop-hd.png',mobile:'bank-male-crop.webp',profile:'bank-male-crop.webp'})
])
export const bankStaffVariant=key=>BANK_STAFF_VARIANTS.find(variant=>variant.imageKey===key)||null
