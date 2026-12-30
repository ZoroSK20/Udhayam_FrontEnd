import {stage,profileForm,googleIcon} from './registration.js'
import {mountSchedule} from './schedule.js'
import {eventLogo,explore,mountListing,updateBookingActions,info,categories,price} from './explore.js'
import {api,endpoint,checkoutUrl} from './api.js'
import {bookingStatus,addBooking} from './booking.js'
import {escape,idOf,required,catalog,confirmed,summary} from './data.js'
import {icon,artwork,passName} from './artwork.js'
import QRCode from 'qrcode'

const main=document.querySelector('main'), dialog=document.querySelector('dialog')
const pages=['Dashboard','Explore events','My pass','My teams','Registrations','Schedule','Notifications','Certificates','Profile','Log out']
const button=(a,t,c='btn')=>`<button class="${c}" data-action="${a}">${t}</button>`
const card=(label,title,body)=>`<div class="tile"><small>${escape(label)}</small><h3>${escape(title)}</h3>${body}</div>`
const browse=()=>button('p1','Explore events →','btn red')
function modal(title,body,event){
 const heading='<h3>'+escape(title)+'</h3>'
 dialog.querySelector('article').innerHTML=(event?.logoUrl?'<div class="eventHeading">'+eventLogo(event)+heading+'</div>':heading)+body
 if(!dialog.open)dialog.showModal()
}
const canDemo=import.meta.env.DEV && ['localhost','127.0.0.1','[::1]'].includes(location.hostname)
let preview=false
let student=null,events=[],rows=[],pending=new Set(),passes=[]
let page=0,category=null,revision=0,saving=false
const teamFor=e=>student?.teams?.find(team=>String(team.eventId)===e.id)
const statusOf=e=>bookingStatus(rows,e)
const hasEvent=e=>statusOf(e).state==='registered'
function conflictMessage(row){
 return '<p role="status">Time conflict with '+escape(row.name)+' · '+escape(row.category)+' · '+escape(row.department||row.venue)+' ('+escape(row.date)+' · '+escape(row.time)+' IST). Choose another time.</p>'+button('schedule'+rows.indexOf(row),'View schedule')
}

function login(message=''){
 revision++
 document.querySelector('.registrationNotice')?.remove()
 preview=false
 student=null
 category=null
 events=[]
 rows=[]
 passes=[]
 pending.clear()
 dialog.close()
 dialog.querySelector('article').replaceChildren()
 stage(main,0,`<section class="login"><div class="inner">
 <h1>Login <span>/</span> Register</h1><p>Sign in to register for events, access your pass and view your schedule.</p>
 ${button('google',googleIcon+'Continue with Google')}
 ${canDemo?button('demo','<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 8v8l6-4z" fill="currentColor" stroke-linejoin="round"/></svg>Try demo','btn red demoButton'):''}
 ${button('p1','Browse events →','link guestLink')}
 <div role="status" class="loginStatus">${escape(message)}</div>
 </div><div class="stub"><div class="bar"></div><div>ADMIT ONE<br/>UDY – 2027</div></div></section>`)
}

function validateStudent(s){
 idOf(s.id)
 if(typeof s.profileComplete!=='boolean')throw Error('Missing profile status')
 if(s.profileComplete)required(s.name)
 if(s.pass){
  if(!passName(s.pass.tier))throw Error('Unknown pass')
  required(s.pass.qrPayload)
 }
 return s
}
async function session(signIn=false){
 login()
 const request=revision
 const status=main.querySelector('.loginStatus')
 if(signIn)status.textContent='Connecting to sign-in…'
 try{
  const user=validateStudent(await api('/me'))
  if(request!==revision)return
  student=user
  if(user.profileComplete)await show(0,undefined,null,user)
  else profile(false)
 }catch(error){
  if(request!==revision)return
  if(error.status===401){
   if(signIn)location.assign(endpoint('/auth/google'))
  }else if(signIn)status.textContent='Sign-in is unavailable. Please try again later.'
 }
}
function profile(editing){
 revision++
 profileForm(main,student,fields=>submit(async()=>{
  const updated=validateStudent(await api('/me',editing?fields:{...fields,termsAccepted:true},'PUT'))
  if(!updated.profileComplete)throw Error('Incomplete profile')
  student=updated
  await show(editing?8:0)
 }),editing)
}
function frame(content){
 document.body.className='inside'+(page===1?' browsing':'')
 document.title=pages[page]+' | Udhayam ’27'
 document.querySelector('.menu').setAttribute('aria-expanded','false')
 const selected=page===3?4:page
 const nav=student||preview?pages.map((p,i)=>{
  if(i===3)return ''
  if(canDemo&&preview&&i===9)return button('back',icon(i)+'Exit demo','')
  return button('p'+i,icon(i)+p,i===selected?'active':'')
 }).join(''):
  button('back',icon(9)+'Login / Register')+button('p1',icon(1)+'Explore events','active')
 const account=student?button('p8',escape(student.name)+' · '+escape(student.id),'account'):canDemo&&preview?button('back','Exit demo','account'):''
 main.innerHTML=`<nav>${nav}</nav><div class="workspace"><div class="row"><h2>${pages[selected]}</h2>${account}</div>${content}</div>`
 main.querySelector('nav .active')?.setAttribute('aria-current','page')
}
function passList(items){
 return items.map(p=>{
  if(!passName(p.tier)||!Number.isSafeInteger(p.pricePaise)||p.pricePaise<0)throw Error('Invalid pass')
  return {...p,id:idOf(p.id),name:required(p.name)}
 })
}
async function show(next,day,selectedCategory=null,initialAccount=null){
 const request=++revision
 page=next
 category=selectedCategory
 const user=student
 if(!user&&!preview&&next!==1)return login()
 dialog.close()
 frame('<p role="status">Loading '+pages[next].toLowerCase()+'…</p>')
 window.scrollTo(0,0)
 try{
  // Guests can see the portal layout without requesting private account data.
  if(canDemo&&preview){
   if(import.meta.env.DEV&&next===1&&!events.length){
    const {programme}=await import('./local-registration.js')
    if(request!==revision)return false
    events=programme()
   }
   render(day)
   return true
  }
  const needsEvents=next<=5&&next!==2
  const [account,list,registrations,offers]=await Promise.all([
   initialAccount??(user?api('/me'):null),
   needsEvents?api('/events'):[],
   user&&needsEvents?api('/me/registrations'):[],
   next===2?api('/passes'):[]
  ])
  if(request!==revision)return false
  if(user){
   if(idOf(validateStudent(account).id)!==idOf(user.id))return login('Account changed. Sign in again.')
   student=account
   if(!student.profileComplete)return profile(false)
  }
  events=catalog(list)
  rows=confirmed(registrations,events)
  pending=new Set(registrations.filter(r=>r.status==='pending').map(r=>idOf(r.eventId)))
  passes=passList(offers)
  render(day)
  return true
 }catch(error){
  if(request!==revision)return false
  if(error.status===401&&user)return login('Your session expired. Sign in again.')
  frame(card(pages[page],'Unable to load '+pages[page].toLowerCase(),
    (error.status===404?'<p>The service is currently unavailable. Please try again later.</p>':'<p>Check your connection and try again.</p>')+button('refresh','Try again','btn red')+(!user?button('back','Back to sign-in'):'')))
  return false
 }
}
function render(day){
 if(page===5){
  frame('')
  return mountSchedule(main.querySelector('.workspace'),rows,day,student?.id)
 }
 if(page===1){
  if(!categories(events).includes(category))category=null
  const content=events.length?explore(category,events):
   card('Explore events','No events published yet','<p>Check back when the programme is announced.</p>')
  frame(`<div class="row eventTools">${student?'':button('back',preview?'Exit demo':'← Sign in','link')}${button('refresh','Refresh','link')}</div><div class="explorer">${content}</div>`)
  if(category)mountListing(main.querySelector('.listing'),category,events,statusOf,pending)
  const target=main.querySelector('.festival h2')
  if(target){target.tabIndex=-1;target.focus({preventScroll:true})}
  return
 }
 const tabs=[3,4].includes(page)?'<div class="regTabs">'+[4,3].map(j=>button('p'+j,icon(j)+(j===4?'My events':'My teams'),page===j?'current':'')).join('')+'</div>':''
 const classes=['home','','passPage','grid teams']
 frame(tabs+'<div class="'+(classes[page]||'grid')+'">'+content()+'</div>')
 if(page===0||page===2)drawCode(main)
}
function content(){
 const s=student
 if(canDemo&&preview){
  if(page===3&&rows.some(e=>e.format!=='Individual'))return rows.map((e,i)=>e.format==='Individual'?'':card(e.name,e.entry,button('registered'+i,'Team details')+button('schedule'+i,'View schedule'))).join('')+browse()
  if(page===2)return '<h3>Pass designs</h3><div class="grid">'+['white','red','black'].map(tier=>'<div class="tile">'+artwork(tier)+'<h3>'+passName(tier)+'</h3></div>').join('')+'</div>'
  if(page===8)return card('Profile','Guest preview','<p>Sign in to view your student profile.</p>'+button('back','Back to sign-in'))
 }
 switch(page){
 case 0:return overview()
 case 2:return passGallery()
 case 3:return (s?.teams?.map(team=>{
  const i=events.findIndex(e=>e.id===String(team.eventId))
  return card(events[i]?.name||team.eventName||'Team',team.name,
   (team.code?'<p>Invite code · <strong>'+escape(team.code)+'</strong></p>':'')+
   (i<0?'':button('event'+i,hasEvent(events[i])?'Registered ✓':'View registration')))
 }).join('')||card('My teams','No teams yet','<p>Choose a team event to create or join a team.</p>'))+button('p1','Explore events →','explore teamExplore')
 case 4:{
  const confirmedCards=rows.map((e,i)=>card(e.category,e.name,`${eventLogo(e)}<p>${e.date} · ${e.time} IST<br>${escape(e.venue)}</p>`+button('registered'+i,'Registration details'))).join('')
  const awaiting=events.filter(e=>pending.has(e.id)&&!hasEvent(e)).map(e=>card('Pending confirmation',e.name,
   '<p>This event will appear in your schedule once confirmed.</p>'+button('refresh','Check status'))).join('')
  return confirmedCards+awaiting||card('My events','No confirmed registrations',browse())
 }
 case 6:return s?.notifications?.map(n=>card('Update',n.title,'<p>'+escape(n.message)+'</p>')).join('')||card('Updates','No notifications yet','')
 case 7:return s?.certificates?.map((c,i)=>card('Certificate',c.name,button('certificate'+i,'Open certificate'))).join('')||card('Certificates','No certificates yet','<p>Eligible certificates will appear here after results.</p>'+browse())
 case 8:return card(s.id,s.name,escape(s.college)+button('edit','Edit profile')+button('history','Payment history')+button('help','Help & support'))
 }
}
function overview(){
 const schedule=rows.slice(0,5).map((e,i)=>button('registered'+i,`${eventLogo(e)}<strong>${e.time} IST</strong><span>${escape(e.name)}<em>${e.date} · ${escape(e.category)} · ${escape(e.venue)}</em></span>↗`,'eventRow')).join('')
 return `<div class="hero"><small>UDHAYAM &nbsp; / &nbsp; KIT, COIMBATORE</small>
 <h2>Welcome, <span>${student?escape(student.name.split(' ')[0]):'Guest'}!</span></h2>${button('p1','Explore events &nbsp; →','explore')}</div>
 ${activeTicket()}
 ${pending.size?button('p4','Awaiting confirmation · '+pending.size+' &nbsp; View status →','link pending') : ''}
 <div class="stats">${[[4,rows.length],[3,preview?rows.filter(e=>e.format!=='Individual').length:student?.teams?.length||0],[7,student?.certificates?.length||0]].map(([i,count])=>button('p'+i,icon(i)+pages[i]+'<b>'+count+'</b>','stat')).join('')}</div>
 <div class="panels"><div class="agenda"><div class="row"><div><h3>My schedule</h3><p class="scheduleSummary">${summary(rows)}</p></div>${button('p5','View all →','link')}</div>
 ${schedule||'<p>Register for an event to add it to your schedule.</p>'}</div></div>`
}
function drawCode(container){
 const canvas=container.querySelector('canvas')
 if(canvas&&student.pass)QRCode.toCanvas(canvas,student.pass.qrPayload,{scale:8}).catch(()=>canvas.replaceWith('QR unavailable'))
}
function activeTicket(expanded=false){
 if(canDemo&&preview)return card('My pass','Pass designs',button('p2','View passes →','btn red'))
 const pass=student.pass
 if(!pass)return expanded?'':card('My pass','No active pass',button('p2','Choose a pass →','btn red'))
 const tier=pass.tier
 return `<div class="wallet tier-${tier}">
 ${button('zoom',artwork(tier,true)+'<span class="zoomHint">Enlarge QR</span>','enlarge')}
 <div class="passcopy"><small>MY PASS</small><h3>${passName(tier)}</h3><div>${escape(student.id)}</div>
 ${button(expanded?'zoom':'p2',expanded?'Enlarge QR':'Open pass →','btn red')}</div></div>`
}
function passGallery(){
 const options=passes.map((p,i)=>{
  const active=p.tier===student.pass?.tier
  const name=passName(p.tier)
  let action
  if(active)action='<strong>Active pass</strong>'
  else if(p.available===true)action=button('buy'+i,'Select pass →','btn red')
  else action='<strong>Unavailable</strong>'
  return `<div class="tile">${artwork(p.tier)}
  <h3>${name} · ${price(p.pricePaise)}</h3>
  ${p.description?'<p>'+escape(p.description)+'</p>':''}${action}</div>`
 }).join('')
 return activeTicket(true)+'<h3>Pass options</h3><div class="grid">'+(options||'<p>No passes currently on sale.</p>')+'</div>'
}

function rosterDetails(team){
 if(!team)return ''
 const members=team.people.map((person,i)=>`<li>
  <strong>${i?'Member '+i:'Team leader'} · ${escape(person.name)}</strong>
  <br>${escape(person.department)} · ${escape(person.registerNumber)} · ${escape(person.year)}
 </li>`).join('')
 return `<h4>${escape(team.college)}</h4><ul>${members}</ul>`
}

function detail(e){
 const {state,match}=statusOf(e)
 const clash=state==='conflict'?match:null
 if(canDemo&&preview){
  const index=rows.findIndex(row=>row.id===e.id)
  modal(e.name,`<section class="eventRules"><small>${escape(e.department)} · ${escape(e.category)}</small>
   <div class="facts">${escape(e.format)}<br>${e.date} · ${e.time} IST</div>
   ${index>=0?'<p>Registered · '+escape(rows[index].entry)+'</p>'+rosterDetails(rows[index].roster):clash?conflictMessage(clash):button('enrol'+e.id,'Register →','btn red')}<h4>Rules &amp; regulations</h4>
   <ul>${e.rules.map(rule=>'<li>'+escape(rule)+'</li>').join('')}</ul>
   ${button('close','Close')}</section>`,e)
  dialog.scrollTop=0
  return
 }
 const i=events.indexOf(e)
 const team=teamFor(e)
 let actions
 if(hasEvent(e))actions='<p>Registration confirmed</p>'+button('schedule'+rows.indexOf(e),'View in schedule →','btn red')
 else if(pending.has(e.id))actions='<p>Confirmation pending. Refresh to check your registration before paying again.</p>'+button('refresh','Check status')
 else if(clash)actions=conflictMessage(clash)
 else if(!e.open||e.remaining===0||e.start<=Date.now())actions=''
 else if(!student)actions=button('google','Sign in to register','btn red')
 else if(e.requiresPass)actions='<p>An eligible pass is required.</p>'+button('p2','Choose a pass →','btn red')
 else if(e.team&&!team)actions=button('create'+i,'Create a team','btn red')+button('join'+i,'Join a team')
 else actions=(team?'<p>Team · '+escape(team.name)+'</p>':'')+button('register'+i,e.fee?'Pay '+price(e.fee)+' & register':team?'Confirm team registration':'Confirm registration','btn red')
 modal(e.name,info(e)+actions)
}

async function submit(operation){
 if(saving)return
 saving=true
 modal('Please wait','<p role="status">Contacting the server…</p>')
 try{
  await operation()
 }catch(error){
  if(error.status===401)return login('Your session expired. Sign in again.')
  const text=error.status===409?'Availability or registration status has changed.':
   error.status===422?'Check your details and try again.':
   'We could not confirm the result. Check your status before trying again.'
  modal('Request not confirmed','<p role="alert">'+text+'</p>'+button(document.body.classList.contains('inside')?'refresh':'close',document.body.classList.contains('inside')?'Refresh status':'Return'))
 }finally{saving=false}
}
async function checkout(payload){
 const response=await api('/checkout',payload)
 location.assign(checkoutUrl(required(response.checkoutUrl)))
}
async function register(e){
 if(statusOf(e).state!=='available')return detail(e)
 // Another tab can change the student's bookings after the listing opens.
 const [list,registrations]=await Promise.all([api('/events'),api('/me/registrations')])
 const latest=catalog(list)
 const current=latest.find(event=>event.id===e.id)
 const updated=confirmed(registrations,latest)
 if(!current||current.start!==e.start||current.end!==e.end||current.fee!==e.fee||
    current.requiresPass!==e.requiresPass||current.team!==e.team||!current.open||current.remaining===0||
    bookingStatus(updated,current).state!=='available'||registrations.some(r=>r.status==='pending'&&idOf(r.eventId)===e.id)){
  events=latest
  rows=updated
  pending=new Set(registrations.filter(r=>r.status==='pending').map(r=>idOf(r.eventId)))
  render()
  if(current)return detail(current)
  return modal('Event unavailable','<p>This event is no longer listed.</p>')
 }
 if(!e.open||e.start<=Date.now()||e.remaining===0||hasEvent(e)||pending.has(e.id))return show(page)
 const payload={eventId:e.id}
 if(e.team)payload.teamId=idOf(teamFor(e).id)
 if(e.fee)return checkout(payload)
 return submitRegistration(payload)
}
function registeredNotice(e){
 document.querySelector('.registrationNotice')?.remove()
 const notice=document.createElement('div')
 notice.className='registrationNotice'
 notice.setAttribute('role','status')
 notice.textContent='✓ Registered successfully · '+e.name+(e.department?' ('+e.department+')':'')
 document.body.append(notice)
 setTimeout(()=>notice.remove(),2800)
}
async function submitRegistration(payload){
 await api('/registrations',payload)
 if(!await show(page,undefined,category))return
 const index=rows.findIndex(row=>row.id===payload.eventId)
 if(index>=0)registeredNotice(rows[index])
 else modal('Awaiting confirmation','<p>The event will appear in your schedule once confirmed.</p>'+button('refresh','Check status'))
}
function teamForm(e,create){
 modal(e.name,'<form><label>'+(create?'Team name':'Team code')+'<input required maxlength="36" pattern=".*\\S.*"></label><button class="btn red">'+(create?'Create team':'Join team')+'</button></form>')
 dialog.querySelector('form').onsubmit=ev=>{
  ev.preventDefault()
  const value=dialog.querySelector('input').value.trim()
  submit(async()=>{
   await api('/teams',{eventId:e.id,[create?'name':'code']:value})
   if(await show(3)){
    const updated=events.find(item=>item.id===e.id)
    if(updated&&teamFor(updated))detail(updated)
   }
  })
 }
}
function refresh(){
 const day=main.querySelector('[data-day][aria-pressed="true"]')?.dataset.day
 return show(page,day,category)
}
document.addEventListener('click',ev=>{
 const action=ev.target.closest('[data-action]')?.dataset.action
 if(!action||saving)return
 document.querySelector('.registrationNotice')?.remove()
 dialog.close()
 const [,a,n]=action.match(/^([a-z]+)(\d*)$/),i=Number(n)
 switch(a){
 case 'menu':document.querySelector('.menu').setAttribute('aria-expanded',String(document.body.classList.toggle('open')));return
 case 'help':return modal('Need help?', '<p>Browse events by category. Sign in with Google to register. If a pass is required, choose one in My pass before registering.</p><p>Only confirmed events appear in My schedule. All times are in India Standard Time.</p>')
 case 'privacy':return modal('Privacy','<p>Your profile and registrations are requested from the event service when you sign in. Sign out before leaving a shared device.</p>')
 case 'terms':return modal('Registration terms','<p>Provide accurate details and follow the eligibility requirements for each event. Registration is subject to availability and confirmation.</p>'+button('close','Return to form'))
 case 'demo':
  if(canDemo&&!student){preview=true;return show(0)}
  return
 case 'google':return session(true)
 case 'back':return student?submit(async()=>{await api('/auth/logout',{});login()}):login()
 case 'category':category=categories(events)[i];render();window.scrollTo(0,0);return
 case 'p':return i===9&&!student?login():i===9?submit(async()=>{await api('/auth/logout',{});login()}):show(i)
 case 'refresh':return refresh()
 case 'edit':return profile(true)
 case 'history':return modal('Payment history',student.payments?.map(p=>'<p>'+escape(p.name)+' · '+price(p.amountPaise)+' · '+escape(p.status)+'</p>').join('')||'No payments yet.')
 case 'certificate':return submit(()=>{location.assign(checkoutUrl(required(student.certificates[i].url)))})
 case 'enrol':{
  if(!import.meta.env.DEV||!canDemo||!preview||!events[i])return
  const e=events[i],request=revision
  if(hasEvent(e))return show(5,e.day)
  if(statusOf(e).state==='conflict')return detail(e)
  return import('./local-registration.js').then(({registration})=>{
   if(request!==revision)return
   registration(e,modal,dialog,(entry,roster)=>{
    if(request!==revision||!preview)return
    const result=addBooking(rows,{...e,roster},entry)
    if(result.state!=='added')return detail(e)
    rows=result.rows
    dialog.close()
    updateBookingActions(main,events,statusOf)
    registeredNotice(e)
   })
  })
 }
 case 'event':return detail(events[i])
 case 'registered':return detail(rows[i])
 case 'schedule':return show(5,rows[i].day)
 case 'zoom':modal(passName(student.pass.tier),'<p>'+escape(student.id)+'</p><canvas aria-label="Pass QR code"></canvas>');drawCode(dialog);return
 case 'buy':{
  const p=passes[i]
  return modal(passName(p.tier),artwork(p.tier)+'<p>'+escape(p.description)+'</p>'+button('pay'+i,p.pricePaise?'Pay '+price(p.pricePaise):'Continue to checkout','btn red'))
 }
 case 'pay':return submit(()=>checkout({passId:passes[i].id}))
 case 'create':case 'join':return teamForm(events[i],a==='create')
 case 'register':return submit(()=>register(events[i]))
 }
})
dialog.addEventListener('cancel',event=>{if(saving)event.preventDefault()})
window.addEventListener('pageshow',event=>{if(event.persisted)session()})
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&!saving&&!dialog.open&&document.body.classList.contains('inside')&&page<=5&&
    !main.querySelector('input[type=search]')?.value&&!main.querySelector('.pager button:first-child:enabled'))refresh()
})
session()
