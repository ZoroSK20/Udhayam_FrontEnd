import {escape} from './data.js'
import './explore.css'

const drawings=[
 `<rect x="24" y="31" width="112" height="79" rx="7" fill="#b51e24"/><path fill="#17151d" d="M32 40h96v61H32z"/><path fill="white" d="M24 108h112l14 14v6H10v-6z"/><path d="M12 122h136M68 115h24"/><path stroke="#fff6dd" stroke-width="6" d="M60 56L44 70l16 13m40-27 16 14-16 13"/><path fill="#ffde34" d="M83 45L65 73h13l-6 23 23-32H82l11-19z"/>`,
 `<path fill="#fa5533" d="M23 36h36a16 16 0 1 1 26 0h30v28a16 16 0 1 1 0 24v35H85a16 16 0 1 0-26 0H23V91a16 16 0 1 0 0-28z"/><path fill="#fff6df" d="M61 62q0-21 20-21 20 0 20 17c0 17-15 14-15 25H72c0-17 14-16 14-24 0-7-11-7-11 3z"/><circle cx="79" cy="95" r="7" fill="white"/>`,
 `<path d="M40 125C67 165 138 92 122 136" fill="none"/><path fill="#212032" d="M72 60L26 120l15 13 66-47z"/><circle cx="101" cy="54" r="36" fill="#fff8df"/><path d="M72 34l49 48M78 28l49 48M89 21l45 44M68 46l39 41M83 78l40-48M77 67l35-42M98 83l31-39" stroke-width="2"/><path fill="#ec2839" d="M68 30l58 55 6-7-58-55z"/><path stroke="white" d="M64 91L44 115"/><path d="M20 46V20l26-5v22" fill="none"/><ellipse cx="14" cy="46" rx="7" ry="5"/><ellipse cx="40" cy="37" rx="7" ry="5"/>`,
 `<circle cx="80" cy="77" r="57" fill="#ff7528"/><path d="M24 77h112M80 20v114M39 39q49 38 0 76M121 39q-49 38 0 76" fill="none"/><path d="M31 66q4-21 25-31" stroke="white" fill="none" stroke-width="6"/>`
]
function art(i){
 return `<svg class="art" aria-hidden="true" viewBox="0 0 160 150" stroke="#131015" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
 <path stroke-width="2" fill="${['#ffd636','#ffcb64','#ffd636','#ffce63'][i]}" d="M5 77l24-10L6 26l45 16L47 7l24 23L96 2l4 34 48-21-23 43 32-1-23 25 22 30-40-4 5 34-36-21-27 24-7-28-45 12 20-36z"/>
 <g transform="rotate(${[-9,12,-7,23][i]} 80 75)">${drawings[i]}</g></svg>`
}
const themes=['Technical','Non-Technical','Culturals','Sports']
const letters=t=>[...t].map((l,j)=>`<span style="--j:${j}">${escape(l)}</span>`).join('')
const heading=t=>`<h2 aria-label="${escape(t)}">${t.split(' ').map(w=>`<b aria-hidden="true">${letters(w)}</b>`).join(' ')}</h2>`
export function categories(events){
 const values=[...new Set(events.map(e=>e.category))]
 return [...themes.filter(t=>values.includes(t)),...values.filter(t=>!themes.includes(t))]
}
export function explore(category,events){
 const placeholder=events[0]?.department?'Search by event or department':'Search by event or venue'
 if(!category)return `<div class="festival">${heading('Explore Events')}<div class="posters">${categories(events).map((name,i)=>{
 const count=events.filter(e=>e.category===name).length
 return `<button class="poster" style="--i:${i%4}" data-action="category${i}" aria-label="Explore ${escape(name)}">
 <small>VOL. ${String(i+1).padStart(2,'0')}</small>${art(Math.max(0,themes.indexOf(name)))}<strong>${letters(name)}</strong>
 <em>${count} EVENT${count===1?'':'S'}</em><div>Explore <span>→</span></div></button>`}).join('')}</div></div>`
 return `<div class="festival listing"><button class="back" data-action="p1">← All categories</button>
 ${heading(category)}
 <input type="search" placeholder="${placeholder}" aria-label="${placeholder}">
 <section aria-live="polite"></section></div>`
}
export function updateBookingActions(root,events,statusOf,rooms=[]){
 for(const card of root.querySelectorAll('.localCard')){
  const event=events[Number(card.dataset.index)]
  const room=rooms.find(r=>String(r.eventId)===event.id)
  const {state,match}=statusOf(event)
  const control=card.querySelector('[data-action^="enrol"]')
  control.disabled=state==='conflict'
  control.textContent=state==='registered'?'View schedule':state==='conflict'?'Time conflict':room?'View team':'Register →'
  card.dataset.status=state
  card.querySelector('.bookingNote').textContent=state==='conflict'?
   'Already booked · '+match.name+' ('+match.category+')':state==='registered'?'✓ Registered':teamLabel(room)
 }
}

export function eventLogo(event){
 if(!event?.logoUrl)return ''
 return `<img class="eventLogo" src="${escape(event.logoUrl)}" alt="" width="164" height="154" draggable="false">`
}

function localCards(items){
 return items.map(({e,i},n)=>`
  <article class="poster localCard" style="--i:${n%2}" data-index="${i}">
   <small>${escape(e.department)}</small>
   ${eventLogo(e)}
   <strong>${escape(e.name)}</strong>
   <em>${escape(e.format)}</em>
   <span class="demoTime">Day ${e.day} · ${e.time} IST</span>
   <span class="bookingNote" id="note-${i}"></span>
   <section class="localActions"><button data-action="event${i}">View rules</button>
    <button data-action="enrol${i}" aria-describedby="note-${i}">Register →</button></section>
  </article>`).join('')
}

function teamLabel(room){
 if(!room)return ''
 return room.role==='pending'?'Join requested':room.status==='completed'?'Team finalized':'Team forming'
}
export function mountListing(root,category,events,statusOf,pending,rooms=[]){
 const pageSize=12
 const search=root.querySelector('input[type=search]')
 const results=root.querySelector('section')
 const items=events.map((e,i)=>({e,i})).filter(({e})=>e.category===category).sort((a,b)=>a.e.start-b.e.start)
 function render(page=0){
  const query=search.value.trim().toLowerCase()
  const matches=items.filter(({e})=>(e.name+' '+(e.department||'')+' '+e.venue).toLowerCase().includes(query))
  const offset=page*pageSize
  const visible=matches.slice(offset,offset+pageSize)
  const local=Boolean(visible[0]?.e.rules)
  const cards=local?localCards(visible):visible.map(({e,i})=>{
   const {state}=statusOf(e)
   const label=state==='registered'?'Registered ✓':pending.has(e.id)?'Pending':state==='conflict'?'Time conflict':teamLabel(rooms.find(r=>String(r.eventId)===e.id))||availability(e)
   return `<button class="poster" style="--i:${i%2}" data-action="event${i}">
    <small>${e.team?'Team':'Individual'} · ${label}</small>
    ${art(Math.max(0,themes.indexOf(category)))}<strong>${escape(e.name)}</strong>
    <em>${e.date} · ${e.time} IST · ${escape(e.venue)}</em>
    <div>View details ${e.fee?'· '+price(e.fee):''} <span>→</span></div></button>`
  }).join('')
  results.innerHTML=visible.length?`<div class="posters">${cards}</div>
   ${matches.length>pageSize?`<div class="pager"><button ${page===0?'disabled':''}>← Previous</button>
   <span>${offset+1}–${offset+visible.length} of ${matches.length}</span>
   <button ${offset+visible.length===matches.length?'disabled':''}>Next →</button></div>`:''}`:'<p>No matching events.</p>'
  if(local)updateBookingActions(results,events,statusOf,rooms)
  results.querySelectorAll('.pager button').forEach((btn,i)=>btn.onclick=()=>{
   render(page+(i?1:-1))
   search.scrollIntoView({block:'start'})
   results.querySelector('.poster')?.focus({preventScroll:true})
  })
 }
 search.oninput=()=>render()
 render()
}
export function availability(e){
 if(!e.open||e.start<=Date.now())return 'Registration closed'
 return e.remaining===0?'Full':e.remaining==null?'Open':e.remaining+' spots left'
}
export const price=paise=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0}).format(paise/100)
export function info(e){
 return `<small>${escape(e.category)} · ${e.team?'Team':'Individual'}</small><p>${escape(e.description)}</p>
 <div class="facts">${e.date} · ${e.time} IST · ${escape(e.venue)}<br>${availability(e)}${e.fee?' · '+price(e.fee):''}</div>`
}
