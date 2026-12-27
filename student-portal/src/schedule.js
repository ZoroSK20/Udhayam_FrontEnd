import './schedule.css'

const hour=n=>(Math.floor(n)%12||12)+(Number.isInteger(n)?'':':'+String(Math.round(n%1*60)).padStart(2,'0'))+(n<12?' AM':' PM')
const pageSize=8
const colors=['#1498da','#ed502e','#5640ed','#ffa719','#de1c33','#893ed2','#e69b00','#009883']
const ticks=Array.from({length:10},(_,i)=>9+i)
const signal=`<svg class="signal" viewBox="0 0 90 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path pathLength="1" d="M2 3H88M2 12H39M2 21H68"/></svg>`

function timeline(rows){
 return `<div class="timeline">
 <div class="hours" aria-hidden="true">${ticks.map(n=>`<span>${hour(n)}</span>`).join('')}</div>
 <div class="tracks">
 <svg class="ruler" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 1000 100">
 ${ticks.map((_,i)=>`<path d="M${50+i*100} 0v100" vector-effect="non-scaling-stroke" style="--index:${i}"/>`).join('')}
 </svg>
 ${rows.map(({id,name,start,venue},i)=>`<div class="slot ${start>16?'late':''}" style="--accent:${colors[id%colors.length]};--index:${i};--tick:${Math.min(98,(start-9)*10+5)}%">
 <button data-action="event${id}" class="block">
 <strong>${name}</strong><span class="place">${hour(start)} · ${venue}</span></button></div>`).join('')}</div></div>`
}

export function mountSchedule(root,registered,events,initialDay,studentID){
 const rows=registered.map(id=>{
  const [name,,time,venue]=events[id]
  return {id,name,day:events[id][5],start:Number(time.split(':')[0])+Number(time.split(':')[1])/60,venue}
 }).sort((a,b)=>a.day-b.day||a.start-b.start)
 root.classList.add('program')
 root.innerHTML=`<div class="programHead"><h2>My schedule</h2>
 ${rows.length?'<button class="download"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5"/></svg>Download PDF</button>':''}</div>
 <p class="demoSummary">Demo · ${rows.length} registered events across ${new Set(rows.map(row=>row.day)).size} days</p>
 <div class="daySwitch" role="group" aria-label="Schedule day">
  <button type="button">Day One</button><button type="button">Day Two</button>
 </div>
 <div class="dayContent" aria-live="polite"></div>`
 const tabs=root.querySelectorAll('.daySwitch button')
 function select(day){
  const today=rows.filter(row=>row.day===day)
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(day===20+i)))
  root.querySelector('.dayContent').innerHTML=`
   <div class="dateLine">${signal}${day} Feb 2027<span>${today.length} registered ${today.length===1?'event':'events'}</span></div>
   ${today.length>pageSize?'<input type="search" aria-label="Find registered events" placeholder="Search events or venues">':''}
   ${today.length?'<div class="results"></div>':'<div class="tile"><h3>No registrations for this day</h3><p>Register for an event to see its start time and venue here.</p><button data-action="p1" class="btn red">Explore events →</button></div>'}`
  if(!today.length)return
  const results=root.querySelector('.results')
  const search=root.querySelector('input[type=search]')
  function render(page=0){
   const query=search?.value.trim().toLowerCase()||''
   const matches=today.filter(row=>(row.name+' '+row.venue).toLowerCase().includes(query))
   const first=page*pageSize
   const visible=matches.slice(first,first+pageSize)
   results.innerHTML=(visible.length?timeline(visible):'<p>No matching registrations.</p>')+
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
 tabs.forEach((tab,i)=>tab.onclick=()=>select(20+i))
 select(initialDay??rows[0]?.day??20)
 const download=root.querySelector('.download')
 if(download)download.onclick=async()=>{
  download.disabled=true
  try{await exportSchedule(rows,studentID)}
  catch(error){console.error(error);download.textContent='Retry PDF download'}
  finally{download.disabled=false}
 }
}

async function exportSchedule(rows,studentID){
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib')
 const doc=await PDFDocument.create()
 const font=await doc.embedFont(StandardFonts.HelveticaBold)
 for(let offset=0;offset<rows.length;offset+=pageSize){
 const page=doc.addPage([595,842])
 const gold=rgb(1,.88,.4),paper=rgb(1,.96,.85)
 function line(text,x,y,size,color=paper){page.drawText(text,{font,x,y,size,color})}
 page.drawRectangle({width:595,height:842,color:rgb(.08,.05,.06)})
 line('UDHAYAM   /   MY SCHEDULE',40,765,26,gold)
 line('20-21 FEB 2027    /    KIT, COIMBATORE',40,725,13)
 line(studentID+'    /    DEMO    /    '+rows.length+' EVENTS ACROSS 2 DAYS',40,701,11)
 rows.slice(offset,offset+pageSize).forEach(({name,start,venue,day},i)=>{
  const y=650-i*76
  page.drawRectangle({x:40,y:y-16,width:515,height:58,color:rgb(.18,.09,.11)})
  line(day+' FEB',56,y+12,13,gold)
  line(hour(start),56,y-5,12,paper)
  line(name,156,y+12,17)
  line(venue,156,y-5,11)
 })
 }
 const url=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}))
 const link=document.createElement('a')
 link.href=url
 link.download='udhayam-my-schedule.pdf'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
