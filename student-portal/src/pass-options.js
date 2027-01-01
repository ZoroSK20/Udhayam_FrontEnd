import {idOf,required} from './data.js'
import {passTier} from './artwork.js'

// Admission order is independent of artwork order and temporary discounts.
const levels=['white','black','red']
const validPrice=value=>Number.isSafeInteger(value)&&value>=0

export function passList(items){
 const ids=new Set()
 return items.map(item=>{
  const id=idOf(item.id)
  if(ids.has(id)||!validPrice(item.pricePaise))throw Error('Invalid pass offer')
  ids.add(id)
  return {...item,id,tier:passTier(item.tier),name:required(item.name)}
 })
}

export function canUpgrade(pass){
 return Boolean(pass?.qrPayload)&&!pass.upgradePending&&pass.tier!==levels.at(-1)
}

export function upgradeOptions(tier,offers){
 const current=levels.indexOf(passTier(tier))
 return offers.filter(offer=>offer.available===true&&levels.indexOf(offer.tier)>current&&
  (offer.upgradePricePaise===undefined||validPrice(offer.upgradePricePaise)))
  .sort((a,b)=>levels.indexOf(a.tier)-levels.indexOf(b.tier))
}

// Revalidate what was reviewed before opening checkout. The server owns all charges.
export function sameOffer(reviewed,latest,upgrade){
 return latest?.available===true&&latest.id===reviewed.id&&latest.tier===reviewed.tier&&
  latest.pricePaise===reviewed.pricePaise&&(!upgrade||latest.upgradePricePaise===reviewed.upgradePricePaise)
}
