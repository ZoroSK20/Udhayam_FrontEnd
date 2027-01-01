import source from './local-events.json' with {type:'json'}
import {escape} from './data.js'

const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
// Resolve from the demo module at runtime so Vite doesn't emit a production asset per event.
const demoBase=import.meta.url
export function programme(){
 return source.events.map((e,i)=>{
  const day=e.day===1?'one':'two'
  const [hours,minutes]=e.time.split(':').map(Number)
  const minute=hours*60+minutes
  const start=((e.day-1)*1440+minute)*60000
  const logoUrl=new URL(`./event-logos/${e.logo}.svg`,demoBase).href
  const limits=teamLimits(e)
  return {...e,demo:true,team:Boolean(limits),open:true,fee:0,
   paymentMode:e.category==='Sports'?'LEADER':'INDIVIDUAL',
   minTeamMembers:limits?.min,maxTeamMembers:limits?.max,
   eventPasses:e.name==='Bio Hunt'?['black','red']:['white','black','red'],
   logoUrl,start,end:start+30*60000,id:String(i),day,date:'Demo · Day '+day,minute,venue:e.department,
   time:clock(minute)+' – '+clock(minute+30),
   rules:e.category==='Sports'?[...e.rules,...source.tournamentRules]:e.rules}
 })
}

export function teamLimits(event){
 if(event.format==='Individual')return null
 const [first,second]=event.format.match(/\d+/g).map(Number)
 if(event.category==='Sports'){
  // Cricket requires eight players plus two substitutes. Other sports list caps.
  return {min:event.format.includes('Up to')?2:first,max:first}
 }
 return {min:first,max:second??first}
}

export function registration(e,modal,dialog,confirm){
 if(e.team)throw Error('Team events must use a room or sports roster')
 modal(e.name,`<form autocomplete="off" class="localForm">
 <small>${escape(e.department)} · ${escape(e.format)}</small>
 <div class="facts">${e.date} · ${e.time} IST</div>
 <label>Participant name<input required name="name" maxlength="48" placeholder="Enter a display name"></label>
 <details class="formRules"><summary>View rules</summary><ul>${e.rules.map(rule=>'<li>'+escape(rule)+'</li>').join('')}</ul></details>
 <label class="acceptRules"><input type="checkbox" required>I agree to the event rules.</label>
 <p>Demo only. Your entry clears when you exit or reload.</p>
 <button class="btn red">Confirm registration →</button></form>`,e)
 const form=dialog.querySelector('form')
 const name=form.elements.namedItem('name')
 name.oninput=()=>name.setCustomValidity(name.value.trim()?'':'Enter a name.')
 form.onsubmit=ev=>{
  ev.preventDefault()
  name.oninput()
  if(form.reportValidity())confirm(name.value.trim())
 }
 dialog.scrollTop=0
 name.focus({preventScroll:true})
}
