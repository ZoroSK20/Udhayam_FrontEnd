import source from './local-events.json' with {type:'json'}
import {escape} from './data.js'

const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
export function programme(){
 return source.events.map((e,i)=>{
  const day=e.day===1?'one':'two'
  const [hours,minutes]=e.time.split(':').map(Number)
  const minute=hours*60+minutes
  const start=((e.day-1)*1440+minute)*60000
  const logoUrl=new URL(`./event-logos/${e.logo}.svg`,import.meta.url).href
  return {...e,logoUrl,start,end:start+30*60000,id:String(i),day,date:'Demo · Day '+day,minute,venue:e.department,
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

const years=['First year','Second year','Third year','Fourth year','Fifth year','Sixth year']
const personLabel=index=>index===0?'Team leader':'Team member '+index

function personSection(index){
 const prefix=index===0?'leader':'member'+index
 return `<fieldset class="participant">
 <legend>${personLabel(index)}</legend>
 <div class="personFields">
  <label>Full name<input name="${prefix}Name" placeholder="Enter full name" required maxlength="80"></label>
  <label>Department<input name="${prefix}Department" placeholder="Enter department" required maxlength="90"></label>
  <label>Register number<input name="${prefix}RegisterNumber" placeholder="Enter register number" required maxlength="40" autocapitalize="characters" spellcheck="false"></label>
  <label>Year of study<select name="${prefix}Year" required><option value="">Select year</option>${years.map(y=>`<option>${y}</option>`).join('')}</select></label>
 </div></fieldset>`
}

function teamFields({min,max}){
 const sizes=Array.from({length:max-min+1},(_,i)=>min+i)
 return `<label>Team size, including leader
 <select name="size" ${min===max?'disabled':''}>${sizes.map(n=>`<option value="${n}">${n} participants</option>`).join('')}</select></label>
 <div class="roster">${Array.from({length:min},(_,i)=>personSection(i)).join('')}</div>
 <label>College name<input required name="college" maxlength="120" placeholder="Enter college name"></label>`
}

export function registration(e,modal,dialog,confirm){
 const sport=e.category==='Sports'
 const limits=teamLimits(e)
 const division=sport&&e.format.startsWith('Men & Women')?'<label>Division<select name="division"><option>Men</option><option>Women</option></select></label>':''
 const fields=limits?teamFields(limits):'<label>Participant name<input required name="name" maxlength="48" placeholder="Enter a display name"></label>'
 modal(e.name,`<form autocomplete="off" class="localForm${limits?' teamRegistration':''}">
 <small>${escape(e.department)} · ${escape(e.format)}</small>
 <div class="facts">${e.date} · ${e.time} IST</div>
 ${division}${fields}
 ${sport?'<p>Invitation only · ₹600 per team per game. No payment in this demo.</p>':''}
 <details class="formRules"><summary>View rules</summary><ul>${e.rules.map(rule=>'<li>'+escape(rule)+'</li>').join('')}</ul></details>
 <label class="acceptRules"><input type="checkbox" required>I agree to the event rules.</label>
 <p>Demo only. Your entry clears when you exit or reload.</p>
 <button class="btn red">Confirm registration →</button></form>`,e)
 const form=dialog.querySelector('form')
 const size=form.elements.namedItem('size')
 const roster=form.querySelector('.roster')
 function validate(){
  const seen=new Set()
  for(const input of form.querySelectorAll('input[name]:enabled')){
   const value=input.value.trim()
   let error=input.value&&!value?'Please complete this field.':''
   if(value&&input.name.endsWith('RegisterNumber')){
    const number=value.replace(/\s/g,'').toUpperCase()
    if(seen.has(number))error='This register number is already on the team.'
    seen.add(number)
   }
   input.setCustomValidity(error)
  }
 }
 if(limits)size.onchange=()=>{
  const count=Number(size.value)
  while(roster.children.length<count)roster.insertAdjacentHTML('beforeend',personSection(roster.children.length))
  Array.from(roster.children).forEach((section,i)=>{
   section.hidden=section.disabled=i>=count
  })
  validate()
 }
 form.oninput=validate
 form.onsubmit=event=>{
  event.preventDefault()
  validate()
  if(!form.reportValidity())return
  const data=new FormData(form)
  if(!limits)return confirm(data.get('name').trim())
  const people=Array.from(roster.querySelectorAll('fieldset:enabled'),section=>{
   const [name,department,registerNumber,year]=Array.from(section.elements,input=>input.value.trim())
   return {name,department,registerNumber,year}
  })
  const team={college:data.get('college').trim(),division:data.get('division'),people}
  confirm([people[0].name+'’s team',team.division,people.length+' participants'].filter(Boolean).join(' · '),team)
 }
 dialog.scrollTop=0
 form.querySelector('input[name]').focus({preventScroll:true})
}
