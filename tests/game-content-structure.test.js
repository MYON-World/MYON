import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldCategories,gameFields} from '../worker/src/game-fields.js'
import {PROPERTY_STAGE_RULES} from '../worker/src/content/property/0/user-actions/rules.js'
import {ADMINISTRATION_STAGE_ZERO} from '../worker/src/content/administration/0/user-actions/rules.js'
import {propertyBaseCategory,propertyExpansionRows} from '../worker/src/content/property/0/server-missions/catalog.js'
import {administrationRows} from '../worker/src/content/administration/0/server-missions/catalog.js'
test('administration and property level zero actions are independent from server mission data',()=>{
 assert.equal(PROPERTY_STAGE_RULES.starterHousing.stage,0)
 assert.equal(PROPERTY_STAGE_RULES.starterHousing.areaM2,16)
 assert.equal(ADMINISTRATION_STAGE_ZERO.stage,0)
 assert.deepEqual(gameFields.filter(x=>x.categoryId==='property').map(x=>x.id),['housing-management','interior','apartment-management','brokerage','leasing','industrial-property','commercial-property','property-valuation','land-management'])
 assert.deepEqual(gameFields.filter(x=>x.categoryId==='administration').map(x=>x.id),administrationRows.map(row=>row[4]))
 assert.equal(propertyBaseCategory[0],'property')
 assert.equal(propertyExpansionRows.length,4)
 assert.equal(gameFields.filter(x=>x.categoryId==='property').reduce((n,f)=>n+f.missions.length,0),17)
 assert.equal(gameFields.filter(x=>x.categoryId==='administration').reduce((n,f)=>n+f.missions.length,0),10)
 assert.equal(fieldCategories.length,23)
})
