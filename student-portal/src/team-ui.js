import {escape as esc} from './data.js'
import {key,roomCode,passProblem,passRequired,roomCap,roomProblem,sponsored,teamConfig} from './team-policy.js'
import './team.css'

const button=(action,text,style='btn')=>`<button data-action="${action}" class="${style}">${text}</button>`
const mode=e=>sponsored(e)?'Leader pass':passRequired(e)?'Personal passes':'No pass required'
const instructions=e=>sponsored(e)?
 'Only the leader needs a sports pass. Each accepted player gets an event-only entry code after finalization.':
 passRequired(e)?'Everyone needs their own eligible pass. Members request a place using the leader’s room code.':
 'No pass is needed. Invite members and finalize the roster to register.'
const sizeText=e=>e.minTeamMembers===e.maxTeamMembers?String(e.maxTeamMembers):e.minTeamMembers+'–'+e.maxTeamMembers
export function buyPrompt(problem,pass){
 return `<p class="roomWarn">${esc(problem)}</p>`+button('p2',!pass?'Choose a pass →':pass.status==='pending'?'Check pass status →':'View passes & upgrades →','btn red')
}
export function teamChoices(e,i,pass){
 if(teamConfig(e))return '<p>'+teamConfig(e)+'</p>'
 const issue=passProblem(e,pass,'create')
 return `<div class="teamChoices"><small>${sizeText(e)} participants · ${mode(e)}</small>
 <p>${instructions(e)}</p>
 ${!issue?button('create'+i,'Create team room →','btn red'):buyPrompt(issue,pass)}
 ${!issue||sponsored(e)?button('join'+i,'Join with room code'):''}
 ${sponsored(e)&&!issue?button('direct'+i,'Register full roster','btn outline'):''}
 </div>`
}

const years=['First year','Second year','Third year','Fourth year','Fifth year','Sixth year']
const field=(name,label,value='',max=80)=>`<label>${label}<input name="${name}" required maxlength="${max}" value="${esc(value)}"></label>`
function person(title,prefix,profile={}){
 return `<fieldset class="participant"><legend>${title}</legend><div class="personFields">
 ${field(prefix+'Name','Full name',profile.name)}
 ${field(prefix+'Department','Department',profile.department,90)}
 ${field(prefix+'RegisterNumber','Register number',profile.registerNumber,40)}
 <label>Year of study<select required name="${prefix}Year"><option value="">Select year</option>
 ${years.map(y=>`<option ${profile.year===y?'selected':''}>${y}</option>`).join('')}</select></label>
 </div></fieldset>`
}

export function teamForm(e,action,profile,modal,dialog,onSave,code=''){
 const join=action==='join',direct=action==='direct',sports=sponsored(e)
 const count=direct||(!join&&sports)
 const title=join?'Request to join':direct?'Register full roster':'Create team room'
 const division=e.category==='Sports'&&!join&&e.format?.startsWith('Men & Women')?
  '<label>Division<select name="division"><option>Men</option><option>Women</option></select></label>':''
 modal(title,`<form class="localForm teamRegistration" autocomplete="off">
 <small>${esc(e.name)} · ${esc(e.department||e.category)} · ${mode(e)}</small>
 <div class="facts">${e.date} · ${e.time} IST · ${sizeText(e)} participants</div>
 <div class="personFields">
 ${join?field('code','Room code',code,64):field('name','Team name','',60)}
 ${field('college','College name',profile.college,120)}
 ${sports&&!join?field('petTeacher','PET teacher name'):''}
 ${count?`<label>Team size including leader<input type="number" inputmode="numeric" name="size" min="${e.minTeamMembers}" max="${e.maxTeamMembers}" value="${e.minTeamMembers}" required></label>`:''}
 ${division}</div>
 ${count&&!direct?'<p>This is the room limit. Choose enough places for your whole team.</p>':''}
 ${e.fee&&direct?'<p>Team fee · ₹'+(e.fee/100).toFixed(2)+'</p>':''}
 <div class="roster">${person(join?'Your details':'Team leader',join?'member':'leader',profile)}</div>
 ${e.rules?.length?`<details class="formRules"><summary>View rules</summary><ul>${e.rules.map(rule=>'<li>'+esc(rule)+'</li>').join('')}</ul></details>`:'<p>'+esc(e.description)+'</p>'}
 ${e.demo&&sports?'<p>Invitation only · ₹600 per team per game. No payment in this demo.</p>':''}
 ${direct?'<p>Submitting registers the full roster. Check each register number before continuing.</p>':''}
 <label class="acceptRules"><input type="checkbox" required>I agree to the event rules.</label>
 <p class="roomWarn" role="alert"></p>
 <button class="btn red">${join?'Send request':direct?'Confirm registration':'Create room'} →</button></form>`)
 const form=dialog.querySelector('form'),roster=form.querySelector('.roster')
 const size=form.elements.namedItem('size')
 function validate(){
  if(direct&&size.validity.valid){
   const n=Number(size.value)
   while(roster.children.length<n){
    const i=roster.children.length
    roster.insertAdjacentHTML('beforeend',person('Team member '+i,'member'+i))
   }
   Array.from(roster.children).forEach((el,i)=>{el.hidden=el.disabled=i>=n})
  }
  const seen=new Set()
  for(const input of form.querySelectorAll('input[name]:enabled')){
   const value=input.value.trim()
   let error=input.value&&!value?'Complete this field.':''
   if(input.name==='code'&&!roomCode(value))error='Enter a valid room code.'
   if(input.name.endsWith('RegisterNumber')){
    if(seen.has(key(value)))error='This register number is already on the team.'
    seen.add(key(value))
   }
   input.setCustomValidity(error)
  }
 }
 validate()
 form.oninput=validate
 form.onsubmit=async ev=>{
  ev.preventDefault()
  validate()
  if(!form.reportValidity())return
  const data=new FormData(form)
  const read=k=>data.get(k)?.trim()
  const people=Array.from(roster.querySelectorAll('fieldset:enabled'),section=>{
   const [name,department,registerNumber,year]=Array.from(section.elements,input=>input.value.trim())
   return {name,department,registerNumber,year}
  })
  const fields={college:read('college'),rulesAccepted:true}
  if(join)Object.assign(fields,{code:read('code').toUpperCase(),participant:people[0]})
  else{
   fields.name=read('name')
   if(count)Object.assign(fields,{teamMemberCount:Number(size.value),petTeacher:read('petTeacher')})
   if(read('division'))fields.division=read('division')
   if(direct)fields.people=people
   else fields.leader=people[0]
  }
  await onSave(fields,form)
 }
 dialog.scrollTop=0
 form.querySelector('input').focus({preventScroll:true})
}

export function inviteLink(e,code){
 const url=new URL(location.pathname,location.origin)
 url.searchParams.set('event',e.id)
 url.searchParams.set('join',code)
 return url.href
}

function personRow(p,e,role,actions=''){
 const covered=sponsored(e)&&role!=='Leader'
 const verified=covered||!passRequired(e)||p.passVerified===true
 const label=covered?'Leader covers entry':!passRequired(e)?'No pass needed':verified?'✓ Pass verified':
   p.passVerified===false?'Pass required':'Verification pending'
 return `<li><div class="personInfo"><b>${esc(p.name)}</b> <span>${role}</span>
 <div>${[p.department,p.year,p.registerNumber].filter(Boolean).map(esc).join(' · ')}</div></div>
 <span class="${verified?'verifiedSeat':'roomWarn'}">${label}</span>${actions}</li>`
}
function roomCard(r,i,e,blocked,preview){
 const leader=r.role==='leader',done=r.status==='completed',waiting=r.role==='pending'
 const open=r.status==='open',managed=open&&leader
 const members=r.members??[],requests=r.requests??[]
 if(!e||teamConfig(e)||!r.status||e.deleted)
  return `<article class="roomCard"><small>${esc(e?.name||r.eventName)}</small><h3>${esc(r.name)}</h3>
  <p>Room details unavailable. Refresh or contact the organizer.</p></article>`
 const cap=roomCap(e,r),n=members.length,full=n>=cap
 const issue=blocked||roomProblem(e,r,'finalize')
 const status=waiting?'Request pending':done?'Registered':open?leader?'Team leader':'Member':'Closed'
 const sharing=managed&&!full&&r.code?`<div class="inviteBar">
  <div><small>Room code</small><strong>${esc(r.code)}</strong></div>
  ${button('copycode'+i,'Copy code','mini')}
  ${import.meta.env.DEV&&preview?'<span>Demo · Use this code in this tab</span>':button('copyinvite'+i,'Copy invite link','mini')+
   `<a class="mini" rel="noopener noreferrer" target="_blank" href="https://wa.me/?text=${encodeURIComponent('Join '+r.name+' for '+e.name+' at Udhayam 2K27. '+inviteLink(e,r.code))}">WhatsApp ↗</a>`}
 </div>`:''
 const actions=managed&&requests.length?`<h4>Pending requests · ${requests.length}</h4>
 <ul>${requests.map((p,j)=>{
  const unavailable=blocked||full||(!sponsored(e)&&passRequired(e)&&p.passVerified!==true)
  return personRow(p,e,'Request',`<div class="requestTools" data-request="${j}"><button class="mini approve" data-action="accept${i}" ${unavailable?'disabled':''}>Accept</button>
   ${button('reject'+i,'Reject','mini')}</div>`)
 }).join('')}</ul>`:''
 return `<article class="roomCard" data-room="${i}">
 <div class="roomHead"><div><small>${esc(e.department||e.category)} / ${esc(e.name)}</small>
 <h3>${esc(r.name)}</h3><b>${status}</b> · ${mode(e)}<p>${e.date} · ${e.time} IST</p></div>
 ${Number.isSafeInteger(cap)&&cap>0?`<div class="seatMeter" aria-label="${n} of ${cap} places filled">
 <svg viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="38"/><circle cx="44" cy="44" r="38" pathLength="100" stroke-dasharray="${Math.min(100,100*n/cap)} 100"/></svg>
 <div>${n} / ${cap}<small>Members</small></div></div>`:''}</div>
 ${sharing}
 ${waiting?'<p>Your request is with the team leader. You will appear on the schedule after finalization.</p>':
 `<h4>Roster · ${esc(r.college||'Team')} ${r.division?' / '+esc(r.division):''}</h4>
 <ul>${members.map((p,j)=>personRow(p,e,j?'Member':'Leader')).join('')}</ul>${actions}`}
 ${managed?`<p class="${issue?'roomWarn':''}">${esc(issue||'Ready to finalize. Registration locks the roster.')}</p>`:
  open&&!waiting?'<p>Waiting for the leader to finalize this team.</p>':''}
 ${managed&&blocked?.includes('pass')?button('p2','Review my pass →','link'):''}
 <div class="roomActions">
 ${managed?`<button class="btn red" data-action="finalize${i}" ${issue?'disabled':''}>Finalize team →</button>`:''}
 ${done&&!waiting?(sponsored(e)?button('entry'+i,'Team entry pass','btn red'):passRequired(e)?button('p2','My pass','btn red'):'')+
 button('teamschedule'+i,'View schedule','mini'):''}
 ${leader&&(done||open)?button('delete'+i,'Delete team','removeRoom'):''}
 </div></article>`
}

export function board(teams,events,blocked,demo){
 const byId=new Map(events.map(e=>[e.id,e]))
 const invites=demo?.invitations??[]
 const requests=teams.reduce((sum,r)=>sum+(r.requests?.length||0),0)
 const summary=teams.length+' team'+(teams.length===1?'':'s')+(requests?' · '+requests+' pending':'')
 return `<div class="roomsToolbar"><b aria-live="polite">${summary}</b>${button('refresh','↻ Refresh','link')}</div>
 ${import.meta.env.DEV&&demo?`<div class="demoUsers"><label>Demo student<select id="demoUser">
 ${demo.users.map(u=>`<option value="${u.id}" ${u===demo.current?'selected':''}>${esc(u.name)} · ${u.tier==='white'?'Silver':u.tier==='black'?'Gold':u.tier==='red'?'Heroic':'No pass'}</option>`).join('')}</select></label>
 <span>Create a room, then switch students here to request a place. Student 3 starts without a pass.</span>
 ${invites.map((r,j)=>button('invited'+j,'Join '+esc(r.name)+' · '+esc(r.event.name),'mini')).join('')}</div>`:''}
 <div class="roomList">${teams.map((r,i)=>{
  const e=byId.get(String(r.eventId))
  return roomCard(r,i,e,e?blocked(e):'',Boolean(demo))
 }).join('')||`<div class="emptyRooms"><h3>No teams yet</h3><p>Choose a team event to create a room or enter a room code.</p></div>`}</div>
 ${button('p1','Explore events →','explore teamExplore')}`
}
