const base=import.meta.env?.PUBLIC_FREE_PREVIEW==='true'?'/api':(import.meta.env?.PUBLIC_API_BASE_URL||'/api').replace(/\/+$/,'')
export const endpoint=path=>base+path
export async function api(path,body,method=body?'POST':'GET'){
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),15000)
 try{
  const response=await fetch(endpoint(path),{
   method,credentials:'include',cache:'no-store',signal:controller.signal,
   headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},
   body:body?JSON.stringify(body):undefined
  })
  if(!response.ok){
   const data=await response.json().catch(()=>null)
   throw Object.assign(Error('Request failed'),{status:response.status,code:data?.code})
  }
  if(response.status===204)return null
  return await response.json()
 }finally{clearTimeout(timeout)}
}
export function checkoutUrl(value){
 const url=new URL(value,location.origin)
 const allowed=(import.meta.env?.PUBLIC_CHECKOUT_ORIGINS||'').split(',').map(s=>s.trim())
 if(url.origin!==location.origin&&!(url.protocol==='https:'&&allowed.includes(url.origin)))throw Error('Unknown checkout')
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password||!value)throw Error('Invalid checkout')
 return url.href
}
