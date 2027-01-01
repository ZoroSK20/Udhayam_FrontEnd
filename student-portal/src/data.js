export const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const zone='Asia/Kolkata'
const format=options=>new Intl.DateTimeFormat('en-GB',{timeZone:zone,...options})
const dateFormat=format({day:'numeric',month:'short',year:'numeric'})
const timeFormat=format({hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const dayKey=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})
export function required(value){
 if(typeof value!=='string'||!value.trim())throw Error('Missing text')
 return value.trim()
}
export function idOf(value){
 if(Number.isSafeInteger(value))return String(value)
 return required(value)
}
function timestamp(value){
 const match=required(value).match(/^(\d{4}-\d\d-\d\d)T([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/i)
 const ms=Date.parse(value)
 if(!match||!Number.isFinite(ms)||new Date(match[1]).toISOString().slice(0,10)!==match[1])throw Error('Invalid timestamp')
 return ms
}
export function normalizeEvent(raw){
 const start=timestamp(raw.startsAt)
 const end=raw.endsAt==null?null:timestamp(raw.endsAt)
 if(end!==null&&end<=start)throw Error('Invalid end time')
 const day=dayKey.format(start)
 const clock=timeFormat.format(start)
 const [h,m]=clock.split(':').map(Number)
 const finish=end===null?'':' – '+(dayKey.format(end)===day?'':dateFormat.format(end)+' ')+timeFormat.format(end)
 const seats=raw.remaining
 const fee=raw.feePaise??0
 if(seats!=null&&(!Number.isSafeInteger(seats)||seats<0))throw Error('Invalid capacity')
 if(!Number.isSafeInteger(fee)||fee<0)throw Error('Invalid fee')
 return {id:idOf(raw.id),name:required(raw.name),category:required(raw.category),venue:required(raw.venue),
  description:String(raw.description??''),team:raw.team===true,open:raw.registrationOpen===true,
  department:String(raw.department??''),format:String(raw.format??''),
  paymentMode:String(raw.paymentMode??'INDIVIDUAL').toUpperCase(),
  minTeamMembers:raw.minTeamMembers,maxTeamMembers:raw.maxTeamMembers,
  eventPasses:(raw.eventPasses??[]).map(p=>idOf(p?.passId??p?.id??p)),
  deleted:raw.deleted===true||Boolean(raw.deletedAt),requiresPass:raw.requiresPass===true,remaining:seats,fee,start,end,day,date:dateFormat.format(start),
  minute:h*60+m,time:clock+finish}
}
export function catalog(data){
 const list=data.map(normalizeEvent).sort((a,b)=>a.start-b.start||a.name.localeCompare(b.name))
 if(new Set(list.map(e=>e.id)).size!==list.length)throw Error('Duplicate ID')
 return list
}
export function confirmed(data,events){
 const byId=new Map(events.map(e=>[e.id,e]))
 const rows=new Map()
 if(!Array.isArray(data))throw Error("Invalid registrations")
 for(const item of data){
  if(required(item.status)!=='confirmed')continue
  const id=idOf(item.eventId)
  const event=byId.get(id)??normalizeEvent(item.event)
  if(event.id!==id)throw Error('Registration mismatch')
  rows.set(id,event)
 }
 return [...rows.values()].sort((a,b)=>a.start-b.start||a.name.localeCompare(b.name))
}
export const countLabel=rows=>rows.length+' registered event'+(rows.length===1?'':'s')
export const summary=rows=>{
 const days=new Set(rows.map(e=>e.day)).size
 return countLabel(rows)+(days>1?' across '+days+' days':'')
}

// Endpoints are exclusive so the next event can start at the previous finish.
export function overlaps(a,b){
 return a.start < (b.end ?? b.start+1) && b.start < (a.end ?? a.start+1)
}
