import './schedule.css'
import {escape,summary,countLabel} from './data.js'

const pageSize=8
const tickLabel=n=>String(Math.floor(n)).padStart(2,'0')+(Number.isInteger(n)?':00':':30')
const emptyCalendar=`<svg class="emptyCalendar" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <rect x="7" y="12" width="44" height="40" rx="7" fill="#290c13"/>
 <path d="M7 24h44M18 7v10M40 7v10"/>
 <path stroke="#ffefe0" d="M17 33h3m7 0h3m-13 9h3m7 0h3"/>
 <circle cx="47" cy="46" r="13" stroke="#ffbe75" fill="#290c13"/>
 <path pathLength="1" stroke="#ffbe75" d="M47 39v7l5 3"/>
</svg>`
const signal=`<svg class="signal" viewBox="0 0 90 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path pathLength="1" d="M2 3H88M2 12H39M2 21H68"/></svg>`

function timeline(rows,day){
 const first=Math.floor(day[0].minute/60)
 const last=Math.max(first+1,Math.ceil(day.at(-1).minute/60))
 const step=0.5
 const ticks=Array.from({length:Math.floor((last-first)/step)+1},(_,i)=>first+i*step)
 if(ticks.at(-1)!==last)ticks.push(last)
 const pos=hour=>5+90*(hour-first)/(last-first)
 return `<div class="timeline timed" style="--axis:${ticks.length*62}px">
 <div class="hours" aria-hidden="true">${ticks.map(n=>`<span style="left:${pos(n)}%">${tickLabel(n)}</span>`).join('')}</div>
 <div class="tracks">
 <svg class="ruler" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 1000 100">
 ${ticks.map((n,i)=>`<path d="M${pos(n)*10} 0v100" vector-effect="non-scaling-stroke" style="--index:${i}"/>`).join('')}
 </svg>
 ${rows.map(({index,name,minute,time,venue},i)=>{
  const position=pos(minute/60)
  return `<div class="slot ${position>70?'late':''}" style="--index:${i};--tick:${position}%">
  <button data-action="registered${index}" class="block" title="${escape(name)} · ${time} IST · ${escape(venue)}">
  <strong>${escape(name)}</strong><span class="place">${time} · ${escape(venue)}</span></button></div>`
 }).join('')}</div></div>`
}

export function mountSchedule(root,rows,initialDay,studentID){
 const guest=studentID==null
 const days=new Map()
 rows.forEach((event,index)=>{
  if(!days.has(event.day))days.set(event.day,[])
  days.get(event.day).push({...event,index})
 })
 root.classList.add('program')
 root.innerHTML=`<div class="programHead"><h2>My schedule</h2>
 <div class="row"><button class="link" data-action="refresh">Refresh</button>
 ${rows.length&&!guest?'<button class="download"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5"/></svg>Download PDF</button>':''}</div></div>
 <p class="scheduleSummary">${summary(rows)} · All times in IST (UTC+05:30)</p>
 ${rows.length&&!guest?`<div class="daySwitch" role="group" aria-label="Schedule day">
 ${[...days].map(([key,items])=>`<button data-day="${key}">${items[0].date}</button>`).join('')}
 </div><div class="dayContent" aria-live="polite"></div>`:
 `<div class="row blankTools">
 ${studentID==null?'<div class="daySwitch" role="group" aria-label="Schedule day"><button data-day="one">Day one</button><button data-day="two">Day two</button></div>':''}
 <button class="link" data-action="p1">Explore events →</button></div>
 <div class="scheduleFrame">
 <div class="timeline blankSchedule" role="region" aria-label="Half-hour schedule" tabindex="0">
 <div class="blankHours" aria-hidden="true">${Array.from({length:16},(_,i)=>`<span>${tickLabel(9+i/2)}</span>`).join('')}</div>
 <div class="blankSlots"></div></div>
 <div class="scheduleEmpty">${emptyCalendar}<strong>No events scheduled</strong><span>Your registered events will appear here.</span></div>
 </div>`}`
 if(!rows.length||guest){
  const tabs=root.querySelectorAll('[data-day]')
  function selectEmpty(day){
   tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.day===day)))
   const slots=root.querySelector('.blankSlots')
   const today=days.get(day)||[]
   root.querySelector('.scheduleEmpty').hidden=today.length>0
   if(guest)root.querySelector('.scheduleSummary').textContent='Demo times · '+countLabel(today)+' on day '+day+' · IST'
   // Each event owns a row and includes both half-hour endpoint labels.
   slots.innerHTML=Array.from({length:Math.max(pageSize,today.length)},(_,row)=>{
    const e=today[row]
    if(!e)return '<div class="scheduleLane" aria-hidden="true"></div>'
    const column=(e.minute-540)/30
    return `<div class="scheduleLane"><button class="demoSlot" style="grid-column:${column+1} / span 2;--index:${row}" data-action="registered${e.index}"
     title="${escape(e.name)} · ${escape(e.department)} · ${e.time} IST">
     <strong>${escape(e.name)}</strong><small>${escape(e.department)}</small><span class="place">${e.time}</span></button></div>`
   }).join('')
   slots.parentElement.scrollLeft=0
   const first=slots.querySelector('button')
   if(first&&first.getBoundingClientRect().right>slots.parentElement.getBoundingClientRect().right){
    slots.parentElement.scrollLeft=first.getBoundingClientRect().left-slots.getBoundingClientRect().left
   }
  }
  tabs.forEach(tab=>tab.onclick=()=>selectEmpty(tab.dataset.day))
  selectEmpty(initialDay||rows[0]?.day||'one')
  return
 }
 const tabs=root.querySelectorAll('.daySwitch button')
 function select(day){
  const today=days.get(day)
  tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(day===tab.dataset.day)))
  root.querySelector('.dayContent').innerHTML=`
   <div class="dateLine">${signal}${today[0].date}<span>${countLabel(today)}</span></div>
   ${today.length>pageSize?'<input type="search" aria-label="Find registered events" placeholder="Search events or venues">':''}
   <div class="results"></div>`
  const results=root.querySelector('.results')
  const search=root.querySelector('input[type=search]')
  function render(page=0){
   const query=search?.value.trim().toLowerCase()||''
   const matches=today.filter(row=>(row.name+' '+row.venue).toLowerCase().includes(query))
   const first=page*pageSize
   const visible=matches.slice(first,first+pageSize)
   results.innerHTML=(visible.length?timeline(visible,today):'<p>No matching registrations.</p>')+
    (matches.length>pageSize?`<div class="pager"><button ${page===0?'disabled':''}>← Previous</button>
    <span>${first+1}–${first+visible.length} of ${matches.length}</span>
    <button ${first+visible.length===matches.length?'disabled':''}>Next →</button></div>`:'')
   results.querySelectorAll('.pager button').forEach((button,i)=>button.onclick=()=>{
    render(page+(i?1:-1))
    results.scrollIntoView({block:'nearest'})
   })
  }
  if(search)search.oninput=()=>render()
  render()
 }
 tabs.forEach(tab=>tab.onclick=()=>select(tab.dataset.day))
 const now=Date.now()
 const upcoming=rows.find(row=>(row.end??row.start)>=now)
 select(days.has(initialDay)?initialDay:upcoming?.day??rows[0].day)
 root.querySelector('[aria-pressed=true]').scrollIntoView({inline:'nearest',block:'nearest'})
 const download=root.querySelector('.download')
 download.onclick=async()=>{
  download.disabled=true
  try{await exportSchedule(rows,studentID)}
  catch{download.textContent='Retry PDF download'}
  finally{download.disabled=false}
 }
}

async function exportSchedule(rows,studentID){
 const {schedulePdf}=await import('./schedule-pdf.js')
 const images=[]
 // Use browser font fallback for multilingual names and venues.
 const canvas=document.createElement('canvas')
 canvas.width=1190
 canvas.height=1684
 const ctx=canvas.getContext('2d')
 ctx.scale(2,2)
 function line(text,y,size,color='#fff5d9',x=40){
  ctx.fillStyle=color
  ctx.font='bold '+size+'px sans-serif'
  ctx.fillText(text,x,y,595-2*x)
 }
 for(let offset=0;offset<rows.length;offset+=pageSize){
  ctx.fillStyle='#140c0f'
  ctx.fillRect(0,0,595,842)
  line('UDHAYAM   /   MY SCHEDULE',65,26,'#ffe166')
  line(studentID+'    /    '+summary(rows),98,13)
  line('All times in IST (UTC+05:30)',120,12)
  rows.slice(offset,offset+pageSize).forEach(({name,time,venue,date},i)=>{
   const y=152+i*80
   ctx.fillStyle='#30181d'
   ctx.fillRect(40,y,515,72)
   line(date+'    /    '+time+' IST',y+19,12,'#ffe166',56)
   line(name,y+41,16,'#fff5d9',56)
   line(venue,y+60,12,'#fff5d9',56)
  })
  line('Page '+(1+offset/pageSize)+' of '+Math.ceil(rows.length/pageSize),812,11)
  const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.94))
  if(image?.type!=='image/jpeg')throw Error('Unable to encode schedule')
  images.push(image)
 }
 const url=URL.createObjectURL(schedulePdf(images,canvas.width,canvas.height))
 const link=document.createElement('a')
 link.href=url
 link.download='udhayam-my-schedule.pdf'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
