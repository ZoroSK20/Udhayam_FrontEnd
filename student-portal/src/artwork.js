export function icon(i){
 const paths=[
 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 'M12 2a10 10 0 1 0 .01 0M16 8l-2 6-6 2 2-6z',
 'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2',
 'M9 4a4 4 0 1 0 .01 0M2 20v-2q0-4 7-4t7 4v2M16 4q7 4 0 8m2 3q4 1 4 5',
 'M5 3h14v18H5zM8 9l3 3 5-5M9 16h6',
 'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2',
 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
 'M12 2a7 7 0 1 0 .1 0M8 15l-1 7 5-3 5 3-1-7',
 'M12 3a4 4 0 1 0 .01 0M4 21q0-7 8-7t8 7z',
 'M11 3H4v18h7M9 12h13l-5-5m5 5-5 5']
 return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path pathLength="1" d="${paths[i]}"/></svg>`
}
// Keep the existing API colour keys, and also accept the PDF's printed tier names.
const designs=new Map([
 ['red',{name:'Heroic Pass',file:'heroic'}],
 ['black',{name:'Gold Pass',file:'gold'}],
 ['white',{name:'Silver Pass',file:'silver'}]
])
export const passTiers=[...designs.keys()]
export function passTier(value){
 const key=typeof value==='string'?value.trim().toLowerCase():''
 const tier=passTiers.find(t=>t===key||designs.get(t).file===key)
 if(!tier)throw Error('Unknown pass tier')
 return tier
}
export const passName=tier=>designs.get(passTier(tier)).name

// Only the authenticated account can supply an admission code. Offers are artwork only.
export function accountPass(pass){
 if(pass==null)return null
 const tier=passTier(pass.tier)
 if(pass.status!==undefined&&!['active','pending'].includes(pass.status))return null
 const issued=pass.status!=='pending'&&typeof pass.qrPayload==='string'&&pass.qrPayload.trim().length>0
 return {tier,qrPayload:issued?pass.qrPayload:null,upgradePending:pass.upgradePending===true}
}

export function artwork(tier,src,issued=false){
 const {file,name}=designs.get(passTier(tier))
 return `<span class="admission ${file}">
 <img width="560" height="192" decoding="async" src="${src.replaceAll('&','&amp;').replaceAll('"','&quot;')}" alt="Udhayam 2027 · ${name}">
 <span class="qrSlot">${issued?'<canvas class="ticketQR" role="img" aria-label="Pass QR code"></canvas>':''}</span>
 </span>`
}
