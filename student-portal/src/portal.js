import {stage,profileForm,googleIcon} from './registration.js'
import {mountSchedule} from './schedule.js'
import {eventLogo,explore,mountListing,updateBookingActions,info,categories,price} from './explore.js'
import {api,endpoint,checkoutUrl} from './api.js'
import {bookingStatus,addBooking} from './booking.js'
import {escape,idOf,required,catalog,confirmed,summary} from './data.js'
import {icon,artwork as renderPass,passTier,passName,passTiers,accountPass} from './artwork.js'
import {passList,canUpgrade,upgradeOptions,sameOffer} from './pass-options.js'
import './pass-options.css'
import QRCode from 'qrcode'
import {board,teamForm,teamChoices,buyPrompt,inviteLink} from './team-ui.js'
import {teamOf,sponsored,roomCode,teamConfig,bookingProblem,passProblem,eligibleEntries,reasons,activePass,issuedByLeader} from './team-policy.js'
import {sendTeamAction} from './team-client.js'

const main=document.querySelector('main'), dialog=document.querySelector('dialog')
const passArt=document.getElementById('passArt').content
function artwork(tier,issued=false){
 const image=passArt.getElementById('design-'+passTier(tier))
 return renderPass(tier,image.getAttribute('src'),issued)
}
const wideHeader=window.matchMedia('(min-width: 1081px)')
function mountHeader(){
 const brand=document.getElementById('brandArt')
 if(brand)brand.replaceWith(brand.content)
 const year=document.getElementById('yearArt')
 if(year&&wideHeader.matches)year.replaceWith(year.content)
}
wideHeader.addEventListener('change',()=>{
 if(document.body.classList.contains('inside'))mountHeader()
})
const pages=['Dashboard','Explore events','My pass','My teams','Registrations','Schedule','Notifications','Certificates','Profile','Log out']
const button=(a,t,c='btn')=>`<button class="${c}" data-action="${a}">${t}</button>`
const card=(label,title,body)=>`<div class="tile"><small>${escape(label)}</small><h3>${escape(title)}</h3>${body}</div>`
const browse=()=>button('p1','Explore events →','btn red')
function modal(title,body,event){
 const heading='<h3>'+escape(title)+'</h3>'
 dialog.querySelector('article').innerHTML=(event?.logoUrl?'<div class="eventHeading">'+eventLogo(event)+heading+'</div>':heading)+body
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
const freePreview=import.meta.env.PUBLIC_FREE_PREVIEW==='true'
const canDemo=!freePreview&&import.meta.env.DEV && ['localhost','127.0.0.1','[::1]'].includes(location.hostname)
let preview=false,demoTier='white',demo=null
let student=null,events=[],rows=[],pending=new Set(),passes=[]
let page=0,category=null,revision=0,saving=false
const myTeams=()=>demo?.teams??student?.teams??[]
const teamFor=e=>teamOf(myTeams(),e)
const credential=()=>demo?.pass??student?.credential
const blocked=e=>bookingProblem(e,statusOf(e),pending)
const invite=readInvite()
const statusOf=e=>bookingStatus(rows,e)
const hasEvent=e=>statusOf(e).state==='registered'
function conflictMessage(row){
 return '<p role="status">Time conflict with '+escape(row.name)+' · '+escape(row.category)+' · '+escape(row.department||row.venue)+' ('+escape(row.date)+' · '+escape(row.time)+' IST). Choose another time.</p>'+button('schedule'+rows.indexOf(row),'View schedule')
}

function login(message='',initial=false){
 if(freePreview&&!initial)return session(false,message)
 revision++
 document.querySelector('.registrationNotice')?.remove()
 preview=false
 demo=null
 demoTier='white'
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
 ${freePreview?'<div id="googleLogin"></div>':button('google',googleIcon+'Continue with Google')}
 ${canDemo?button('demo','<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 8v8l6-4z" fill="currentColor" stroke-linejoin="round"/></svg>Try demo','btn red demoButton'):''}
 ${freePreview?'<p>Preview only · Passes are free and cannot be used for festival entry.</p>':button('p1','Browse events →','link guestLink')}
 ${invite?.code?'<p>Team invite received. Sign in to review your invitation.</p>':''}
 <div role="status" class="loginStatus">${escape(message)}</div>
 </div><div class="stub"><div class="bar"></div><div>ADMIT ONE<br/>UDY – 2027</div></div></section>`)
}

function validateStudent(s){
 idOf(s.id)
 if(typeof s.profileComplete!=='boolean')throw Error('Missing profile status')
 if(s.profileComplete)required(s.name)
 const personal=s.pass&&!issuedByLeader(s.pass)&&
  (s.pass?.status==='pending'||activePass({...s.pass,status:s.pass?.status??'active'}))
 return {...s,credential:s.pass,pass:personal?accountPass(s.pass):null}
}
async function session(signIn=false,message=""){
 login(message,true)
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
  if(freePreview){
   if(error.status!==401){status.textContent='Service unavailable. Please refresh and try again.';return}
   try{
    const {mountGoogle}=await import('./preview-login.js')
    if(request===revision)await mountGoogle(status,msg=>session(false,msg))
   }catch{status.textContent='Refresh to retry Google sign-in.'}
   return
  }
  if(error.status===401){
   if(signIn){
    saveInvite()
    location.assign(endpoint('/auth/google'))
   }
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
 mountHeader()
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
async function show(next,day,selectedCategory=null,initialAccount=null){
 const request=++revision
 page=next
 category=selectedCategory
 const user=student
 if(!user&&!preview&&(freePreview||next!==1))return login()
 dialog.close()
 frame('<p role="status">Loading '+pages[next].toLowerCase()+'…</p>')
 window.scrollTo(0,0)
 try{
  // Guests can see the portal layout without requesting private account data.
  if(canDemo&&preview){
   if(import.meta.env.DEV&&!events.length){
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
   const current=validateStudent(account)
   if(idOf(current.id)!==idOf(user.id))return login('Account changed. Sign in again.')
   student=current
   if(!student.profileComplete)return profile(false)
  }
  events=catalog(list)
  rows=confirmed(registrations,events)
  pending=new Set(registrations.filter(r=>r.status==='pending').map(r=>idOf(r.eventId)))
  passes=passList(offers)
  render(day)
  if(student&&page===0&&invite?.code)openInvite()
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
  if(category)mountListing(main.querySelector('.listing'),category,events,statusOf,pending,myTeams())
  const target=main.querySelector('.festival h2')
  if(target){target.tabIndex=-1;target.focus({preventScroll:true})}
  return
 }
 const tabs=[3,4].includes(page)?'<div class="regTabs">'+[4,3].map(j=>button('p'+j,icon(j)+(j===4?'My events':'My teams'),page===j?'current':'')).join('')+'</div>':''
 const classes=['home','','passPage','teams']
 frame(tabs+'<div class="'+(classes[page]||'grid')+'">'+content()+'</div>')
 if(page===0||page===2)drawCode(main)
}
function content(){
 const s=student??demo?.current
 if(canDemo&&preview){
  if(page===8)return card('Profile','Guest preview','<p>Sign in to view your student profile.</p>'+button('back','Back to sign-in'))
 }
 switch(page){
 case 0:return overview()
 case 2:return passGallery()
 case 3:return board(myTeams(),events,e=>blocked(e)||passProblem(e,credential(),'create'),demo)
 case 4:{
  const confirmedCards=rows.map((e,i)=>card(e.category,e.name,`${eventLogo(e)}<p>${e.date} · ${e.time} IST<br>${escape(e.venue)}</p>`+button('registered'+i,'Registration details'))).join('')
  const awaiting=events.filter(e=>pending.has(e.id)&&!hasEvent(e)).map(e=>card('Pending confirmation',e.name,
   '<p>This event will appear in your schedule once confirmed.</p>'+button('refresh','Check status'))).join('')
  return confirmedCards+awaiting||card('My events','No confirmed registrations',browse())
 }
 case 6:return s?.notifications?.map(n=>card('Update',n.title,'<p>'+escape(n.message)+'</p>')).join('')||card('Updates','No notifications yet','')
 case 7:return s?.certificates?.map((c,i)=>card('Certificate',c.name,button('certificate'+i,'Open certificate'))).join('')||card('Certificates','No certificates yet','<p>Eligible certificates will appear here after results.</p>'+browse())
 case 8:return card(s.id,s.name,escape(s.college)+button('edit','Edit profile')+(freePreview?'':button('history','Payment history'))+button('help','Help & support'))
 }
}
function overview(){
 const schedule=rows.slice(0,5).map((e,i)=>button('registered'+i,`${eventLogo(e)}<strong>${e.time} IST</strong><span>${escape(e.name)}<em>${e.date} · ${escape(e.category)} · ${escape(e.venue)}</em></span>↗`,'eventRow')).join('')
 return `<div class="hero"><small>UDHAYAM &nbsp; / &nbsp; KIT, COIMBATORE</small>
 <h2>Welcome, <span>${student?escape(student.name.split(' ')[0]):demo?.current.id==='1'?'Guest':escape(demo?.current.name)}!</span></h2>${button('p1','Explore events &nbsp; →','explore')}</div>
 ${activeTicket()}
 ${pending.size?button('p4','Awaiting confirmation · '+pending.size+' &nbsp; View status →','link pending') : ''}
 <div class="stats">${[[4,rows.length],[3,myTeams().length],[7,student?.certificates?.length||0]].map(([i,count])=>button('p'+i,icon(i)+pages[i]+'<b>'+count+'</b>','stat')).join('')}</div>
 <div class="panels"><div class="agenda"><div class="row"><div><h3>My schedule</h3><p class="scheduleSummary">${summary(rows)}</p></div>${button('p5','View all →','link')}</div>
 ${schedule||'<p>Register for an event to add it to your schedule.</p>'}</div></div>`
}
async function drawCode(container){
 const canvas=container.querySelector('.ticketQR')
 const pass=student?.pass
 if(!canvas||!pass?.qrPayload)return
 try{
  await QRCode.toCanvas(canvas,pass.qrPayload,{scale:8,margin:4,errorCorrectionLevel:'M'})
 }catch{
  if(!canvas.isConnected||student?.pass!==pass)return
  // Keep an unusable code out of the ticket and offer a fresh account fetch.
  pass.qrPayload=null
  if(dialog.open)dialog.close()
  render()
  main.querySelector('.qrStatus').textContent='QR unavailable'
 }
}
function upgrades(){
 if(import.meta.env.DEV&&canDemo&&preview){
  // Illustrative local prices, in paise. Demo passes have no admission credentials.
  const prices={white:19900,black:39900,red:59900}
  return upgradeOptions(demoTier,passTiers.map(tier=>({
   tier,available:true,upgradePricePaise:prices[tier]-prices[demoTier]
  })))
 }
 const current=student?.pass
 return canUpgrade(current)?upgradeOptions(current.tier,passes):[]
}
function designButton(tier){
 return button('preview'+passTiers.indexOf(tier),artwork(tier)+'<span class="zoomHint">View design</span>','enlarge')
}
function activeTicket(expanded=false){
 const pass=student?.pass
 if(import.meta.env.DEV&&preview&&!demoTier)return card('My pass','No demo pass',button('demopass','Get demo Silver Pass','btn red'))
 if(!preview&&!pass)return expanded?'':card('My pass','No active pass',button('p2','Choose a pass →','btn red'))
 const tier=preview?demoTier:pass.tier
 let ticket=artwork(tier),action
 if(preview){
  ticket=designButton(tier)
  action=expanded?button('preview'+passTiers.indexOf(tier),'View design ↗','btn red'):button('p2',upgrades().length?'Upgrade pass ↗':'View passes →','btn red')
 }else if(pass.qrPayload){
  ticket=button('zoom',artwork(tier,true)+'<span class="zoomHint">Enlarge QR</span>','enlarge')
  action=button(expanded?'zoom':'p2',expanded?'Enlarge QR':'Open pass →','btn red')
 }else{
  action='<span class="qrStatus" role="status">QR pending</span>'+button('refresh','Refresh pass','btn red')
 }
 return `<div class="wallet tier-${tier}">
 ${ticket}
 <div class="passcopy"><small>${preview?'Demo pass':'My pass'}</small><h3>${passName(tier)}</h3>
 ${preview?'':'<div>'+escape(student.id)+'</div>'}
 ${action}
 ${!expanded&&canUpgrade(pass)?button('upgrades','Upgrade pass ↗','upgradeLink'):''}
 ${pass?.upgradePending?'<span class="qrStatus" role="status">Upgrade pending</span>':''}</div></div>`
}
function upgradePrice(offer){
 if(freePreview)return 'Free'
 return offer.upgradePricePaise===undefined?'Price at checkout':price(offer.upgradePricePaise)
}
function upgradeGallery(){
 const tier=preview?demoTier:student.pass.tier
 const options=upgrades()
 const cards=options.map((offer,i)=>`<article class="tile upgradeCard">
  ${preview?designButton(offer.tier):artwork(offer.tier)}
  <div class="upgradeDetails">
   <h3>${passName(offer.tier)}</h3>
   ${offer.description?'<p>'+escape(offer.description)+'</p>':''}
   <div class="upgradeCost"><span>${canDemo&&preview?'Demo upgrade':freePreview?'Upgrade':'Upgrade price'}</span><b>${upgradePrice(offer)}</b></div>
   ${button('upgrade'+i,'Upgrade pass <span aria-hidden="true">↗</span><span class="zoomHint"> to '+passName(offer.tier)+'</span>','btn red')}
  </div>
 </article>`).join('')
 let section=''
 if(cards){
  section='<section class="upgradeSection"><h3 tabindex="-1">Upgrade options</h3><div class="grid">'+cards+'</div></section>'
 }else if(student?.pass?.upgradePending){
  section='<p class="passInfo">Your upgrade is awaiting confirmation. Your current pass stays active. '+button('refresh','Check status','link')+'</p>'
 }else if(preview||student.pass.qrPayload){
  section='<p class="passInfo">'+(tier==='red'?'You have the highest pass tier.':'No higher passes are available right now. '+button('refresh','Refresh','link'))+'</p>'
 }
 if(import.meta.env.DEV&&preview){
  const previous=passTiers.filter(t=>t!==tier&&!options.some(p=>p.tier===t))
  if(previous.length)section+='<h3>Other designs</h3><div class="grid">'+previous.map(t=>
   '<div class="tile">'+designButton(t)+'<h3>'+passName(t)+'</h3>'+button('preview'+passTiers.indexOf(t),'View design ↗','link')+'</div>').join('')+'</div>'
  section='<div class="demoPassNote"><span>Demo prices only · No payment or admission QR</span>'+
   (tier!=='white'?button('resetpass','Reset demo pass','link'):'')+'</div>'+section
 }
 return activeTicket(true)+section
}
function passGallery(){
 if(import.meta.env.DEV&&preview&&!demoTier)return activeTicket(true)
 if(preview||student.pass)return upgradeGallery()
 const options=passes.map((p,i)=>{
  const action=p.available===true?button('buy'+i,'Select pass →','btn red'):'<strong>Unavailable</strong>'
  return `<div class="tile">${artwork(p.tier)}
  <h3>${passName(p.tier)} · ${freePreview?'Free':price(p.pricePaise)}</h3>
  ${p.description?'<p>'+escape(p.description)+'</p>':''}${action}</div>`
 }).join('')
 return '<h3>Pass options</h3><div class="grid">'+(options||'<p>No passes currently on sale.</p>')+'</div>'
}
function reviewUpgrade(i){
 const target=upgrades()[i]
 if(!target||page!==2)return
 const demo=canDemo&&preview
 const current=demo?demoTier:student.pass.tier
 modal('Review upgrade',`<div class="upgradeReview">
  ${artwork(target.tier)}
  <div class="tierChange"><span>${passName(current)}</span><span aria-hidden="true">→</span><b>${passName(target.tier)}</b></div>
  <div class="upgradeCost"><span>${demo?'Demo upgrade':freePreview?'Upgrade':'Upgrade price'}</span><b>${upgradePrice(target)}</b></div>
  <p>${freePreview?'Your new pass replaces the current QR. Preview passes cannot be used for admission.':demo?'This changes your demo pass only. No payment will be taken.':'Your current QR stays valid until the upgrade is confirmed. Open My pass afterwards for your new QR.'}</p>
  <div class="reviewActions">${button('close','Cancel','cancelUpgrade')}${button('confirmupgrade'+i,freePreview?'Activate upgrade →':demo?'Confirm demo upgrade':'Continue to checkout →','btn red')}</div>
 </div>`)
}
function confirmUpgrade(i){
 if(page!==2)return
 const target=upgrades()[i]
 if(!target)return
 if(import.meta.env.DEV&&canDemo&&preview){
  demo.current.tier=demoTier=target.tier
  render()
  window.scrollTo(0,0)
  return notifySuccess('Demo upgraded to '+passName(demoTier))
 }
 return submit(()=>passCheckout(target,true))
}

async function passCheckout(offer,upgrade){
 const [account,items]=await Promise.all([api('/me'),api('/passes')])
 const current=validateStudent(account)
 if(idOf(current.id)!==idOf(student.id))return login('Account changed. Sign in again.')
 const list=passList(items)
 const eligible=upgrade?canUpgrade(current.pass)&&current.pass.tier===student.pass?.tier:!current.pass
 const latest=eligible&&(upgrade?upgradeOptions(current.pass.tier,list):list).find(p=>p.id===offer.id)
 if(!current.profileComplete||!eligible||!sameOffer(offer,latest,upgrade)){
  if(await show(2))modal('Pass options changed','<p>Review the available passes before continuing.</p>'+button('close','View passes'))
  return
 }
 if(freePreview){
  await api('/passes/activate',{passId:latest.id,fromTier:current.pass?.tier??null})
  if(await show(2)&&student.pass?.tier===latest.tier)notifySuccess(passName(latest.tier)+' activated')
  return
 }
 if(upgrade)return checkout({passId:latest.id,fromTier:current.pass.tier},'/checkout/upgrade')
 return checkout({passId:latest.id})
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
  const next=teamFor(e)?button('p3','View my team →','btn red'):e.team?teamChoices(e,events.indexOf(e),credential()):
   passProblem(e,credential(),'register')?buyPrompt(passProblem(e,credential(),'register'),credential()):button('enrol'+e.id,'Register →','btn red')
  modal(e.name,`<section class="eventRules"><small>${escape(e.department)} · ${escape(e.category)}</small>
   <div class="facts">${escape(e.format)}<br>${e.date} · ${e.time} IST</div>
   ${index>=0?'<p>Registered · '+escape(rows[index].entry)+'</p>'+rosterDetails(rows[index].roster)+(e.team?button('p3','View my team →','btn red'):''):clash?conflictMessage(clash):next}<h4>Rules &amp; regulations</h4>
   <ul>${e.rules.map(rule=>'<li>'+escape(rule)+'</li>').join('')}</ul>
   ${button('close','Close')}</section>`,e)
  dialog.scrollTop=0
  return
 }
 const i=events.indexOf(e)
 const team=teamFor(e)
 let actions
 if(hasEvent(e))actions='<p>Registration confirmed</p>'+button('schedule'+rows.findIndex(row=>row.id===e.id),'View in schedule →','btn red')+(team?button('p3','My team'):'')
 else if(pending.has(e.id))actions='<p>Confirmation pending. Refresh before paying again.</p>'+button('refresh','Check status')
 else if(team)actions=button('p3','View my team →','btn red')
 else if(clash)actions=conflictMessage(clash)
 else if(blocked(e))actions='<p>'+escape(blocked(e))+'</p>'
 else if(!student)actions=button('google','Sign in to register','btn red')
 else if(e.team)actions=teamChoices(e,i,credential())
 else if(passProblem(e,credential(),'register'))actions=buyPrompt(passProblem(e,credential(),'register'),credential())
 else actions=button('register'+i,e.fee?'Pay '+price(e.fee)+' & register':'Confirm registration','btn red')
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
  const text=Object.hasOwn(reasons,error.code)?reasons[error.code]:error.status===403?'This action is not allowed. Check your pass and team status.':error.status===409?'Availability or registration status has changed.':
   error.status===422?'Check your details and try again.':
   'We could not confirm the result. Check your status before trying again.'
  modal('Request not confirmed','<p role="alert">'+text+'</p>'+button(document.body.classList.contains('inside')?'refresh':'close',document.body.classList.contains('inside')?'Refresh status':'Return'))
 }finally{saving=false}
}
async function checkout(payload,path='/checkout'){
 if(freePreview)throw Error('Payments disabled')
 const response=await api(path,payload)
 location.assign(checkoutUrl(required(response.checkoutUrl)))
}
async function register(e){
 if(e.team||blocked(e)||passProblem(e,credential(),'register'))return detail(e)
 // Another tab can change the student's bookings after the listing opens.
 const [list,registrations]=await Promise.all([api('/events'),api('/me/registrations')])
 const latest=catalog(list)
 const current=latest.find(event=>event.id===e.id)
 const updated=confirmed(registrations,latest)
 if(!current||current.start!==e.start||current.end!==e.end||current.fee!==e.fee||
    passProblem(current,credential(),'register')||current.team||current.deleted||!current.open||current.remaining===0||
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
 if(e.fee)return checkout(payload)
 return submitRegistration(payload)
}
function registeredNotice(e){
 notifySuccess('Registered successfully · '+e.name+(e.department?' ('+e.department+')':''))
}
function notifySuccess(message){
 document.querySelector('.registrationNotice')?.remove()
 const notice=document.createElement('div')
 notice.className='registrationNotice'
 notice.setAttribute('role','status')
 notice.textContent='✓ '+message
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
function readInvite(){
 const url=new URL(location.href)
 let code=url.searchParams.get('join'),eventId=url.searchParams.get('event')
 if(code){
  url.searchParams.delete('join')
  url.searchParams.delete('event')
  history.replaceState(null,'',url)
 }
 try{
  const cached=JSON.parse(sessionStorage.getItem('teamInvite'))
  sessionStorage.removeItem('teamInvite')
  if(!code&&cached?.until>Date.now())({code,eventId}=cached)
 }catch{/* Storage can be unavailable in private browsing. */}
 return code&&roomCode(code)&&eventId?{code,eventId}:null
}
function saveInvite(){
 if(invite?.code){
  try{sessionStorage.setItem('teamInvite',JSON.stringify({...invite,until:Date.now()+15*60000}))}catch{}
 }
}
function openInvite(){
 const e=events.find(event=>event.id===invite.eventId),code=invite.code
 invite.code=null
 if(!e?.team)return modal('Invite unavailable','<p>We could not find this team event. Check the link with your leader.</p>'+browse())
 startTeam(e,'join',code)
}
function startTeam(e,action,code=''){
 if(!e?.team||(!student&&!demo))return
 if(teamFor(e))return show(3)
 if(blocked(e)||teamConfig(e)||passProblem(e,credential(),action)||action==='direct'&&!sponsored(e))return detail(e)
 teamForm(e,action,student??demo.current,modal,dialog,(fields,form)=>teamMutation(action,e,fields,form),code)
}
const teamNotices={
 create:'Room created. Share the code with your team.',join:'Request sent. Waiting for the leader.',
 accept:'Member accepted',reject:'Request declined',delete:'Team deleted. Personal passes are unchanged.'
}
function teamUpdated(action,fields,e){
 const room=teamFor(e)
 if(action==='delete')return !room
 if(action==='create')return room?.role==='leader'
 if(action==='join')return room?.role==='pending'||room?.role==='member'
 if(!room||String(room.id)!==fields.roomId)return false
 if(action==='accept')return room.members?.some(m=>String(m.id)===fields.expectedMemberId)
 return !room.requests?.some(p=>String(p.requestId)===fields.requestId)
}
async function teamMutation(action,e,fields,form){
 if(saving)return
 saving=true
 const submitButton=form?.querySelector('button[type=submit],button.btn.red')
 if(submitButton)submitButton.disabled=true
 else modal('Please wait','<p role="status">Updating team…</p>')
 const failure=message=>{
  if(form?.isConnected&&dialog.open){
   const alert=form.querySelector('[role=alert]')
   alert.textContent=message
   alert.scrollIntoView({block:'nearest'})
  }else modal('Team update unavailable','<p role="alert">'+escape(message)+'</p>'+button('refresh','Refresh status'))
 }
 try{
  let result
  if(demo)demo.act(action,e,fields)
  else result=await sendTeamAction(action,e,student,fields)
  if(result?.problem)return failure(result.problem)
  if(result?.checkoutUrl){
   if(freePreview)throw Error('Payments disabled')
   location.assign(checkoutUrl(required(result.checkoutUrl)))
   return
  }
  if(demo)rows=demo.current.rows
  if(!await show(3))return
  const current=events.find(item=>item.id===e.id)
  if(current&&hasEvent(current)&&['direct','finalize'].includes(action))registeredNotice(current)
  else if(teamNotices[action]&&teamUpdated(action,fields,e))notifySuccess(teamNotices[action])
  else modal('Awaiting confirmation','<p>Refresh My teams to check the latest status. Only confirmed registrations appear in your schedule.</p>'+button('refresh','Refresh status'))
 }catch(error){
  if(error.status===401)return login('Your session expired. Sign in again.')
  failure(demo?error.message:Object.hasOwn(reasons,error.code)?reasons[error.code]:
   error.status===409?'The team, capacity or schedule changed. Refresh before trying again.':
   error.status===403?'Check your pass and team permissions.':
   error.status===422?'Check the participant details and room code.':
   'We could not confirm this update. Close and refresh My teams before trying again.')
 }finally{
  saving=false
  if(submitButton)submitButton.disabled=false
 }
}
async function showEntries(room,e){
 // Only the server can issue an event-scoped pass. Never encode legacy entry JSON.
 const result=demo?demo.entries(room.id):(await api('/team-rooms/entry',{roomId:room.id,eventId:e.id})).entries
 const list=eligibleEntries(e,room,result)
 if(!list.length)return modal('Entry unavailable','<p>No active team entry pass is available. Refresh your registration or contact the organizer.</p>'+button('refresh','Refresh status'))
 modal(e.name,`<p>${freePreview?'Preview codes are not valid for admission.':demo?'Demo only. These codes are not valid for admission.':'Use the pass code or band QR at the sports gate.'}</p>`+
  list.map(p=>`<div class="roomEntry"><small>Slot ${p.slot} · ${escape(p.name)}</small><strong>${escape(p.code)}</strong>
   ${!demo&&typeof p.bandQr==='string'&&p.bandQr?'<canvas class="ticketQR" role="img" aria-label="Band QR"></canvas>':''}</div>`).join('')+button('close','Close'))
 const entries=dialog.querySelectorAll('.roomEntry')
 for(const [j,p] of list.entries()){
  const canvas=entries[j].querySelector('canvas')
  if(canvas)await QRCode.toCanvas(canvas,p.bandQr,{scale:8,margin:4}).catch(()=>canvas.remove())
 }
}
async function roomAction(action,i,index){
 if(page!==3)return
 const room=myTeams()[i]
 const e=events.find(item=>item.id===String(room?.eventId))
 if(!room||!e)return
 if(action==='teamschedule')return show(5,e.day)
 if(action==='entry'&&room.status==='completed'&&sponsored(e))return submit(()=>showEntries(room,e))
 if(room.role!=='leader')return
 if(action==='copycode'||action==='copyinvite'){
  const value=action==='copycode'?room.code:inviteLink(e,room.code)
  try{await navigator.clipboard.writeText(value);notifySuccess(action==='copycode'?'Room code copied':'Invite link copied')}
  catch{modal('Copy manually','<input readonly aria-label="Invitation" value="'+escape(value)+'">');dialog.querySelector('input').select()}
  return
 }
 if(action==='delete')return modal('Delete team?',`<p>This removes ${escape(room.name)} and its team registrations. Team entry codes will be revoked. Personal passes stay with their owners.</p>`+button('remove'+i,'Delete team','btn red')+button('close','Cancel'))
 if(action==='finalize')return modal('Finalize team?',`<p>Register all ${room.members.length} participants for ${escape(e.name)}? This locks the roster and closes pending requests.</p>
 ${e.fee?'<p>Event fee · '+price(e.fee)+'</p>':''}`+button('finish'+i,'Confirm team registration','btn red')+button('close','Cancel'))
 const fields={roomId:idOf(room.id)}
 if(action==='accept'||action==='reject'){
  const request=room.requests?.[index]
  if(request?.requestId==null)return refresh()
  fields.requestId=idOf(request.requestId)
  if(action==='accept')fields.expectedMemberId=String(request.id)
 }else if(action==='remove')action='delete'
 else if(action==='finish'){
  action='finalize'
  fields.expectedMemberIds=room.members.map(m=>String(m.id))
 }
 else return
 return teamMutation(action,e,fields)
}
if(import.meta.env.DEV)main.addEventListener('change',ev=>{
 if(!demo||ev.target.id!=='demoUser'||saving)return
 demo.switchTo(ev.target.value)
 demoTier=demo.current.tier
 rows=demo.current.rows
 document.querySelector('.registrationNotice')?.remove()
 render()
})
// Refresh only the room list, never a form, an invite, or a different account.
let checkingRooms=false
setInterval(async()=>{
 if(!student||page!==3||dialog.open||saving||checkingRooms||document.hidden||!main.querySelector('.roomList'))return
 const at=revision
 checkingRooms=true
 try{
  const fresh=validateStudent(await api('/me'))
  if(at!==revision||saving||dialog.open||document.hidden)return
  if(idOf(fresh.id)!==idOf(student.id))return login('Account changed. Sign in again.')
  if(JSON.stringify(fresh.teams)!==JSON.stringify(student.teams)||JSON.stringify(fresh.credential)!==JSON.stringify(student.credential)){
   const y=window.scrollY
   await show(3)
   if(page===3)window.scrollTo(0,y)
  }
 }catch(error){
  if(at===revision&&error.status===401&&!saving)return login('Your session expired. Sign in again.')
 }finally{checkingRooms=false}
},20000)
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
 case 'help':return modal('Need help?', '<p>Choose an event to register. For team events, create a room or enter the code from your leader. Manage requests under Registrations → My teams.</p><p>Use your own pass unless the event says the sports leader covers entry. The leader must finalize the roster before it appears in Schedule. All times are in IST.</p>')
 case 'privacy':return modal('Privacy',freePreview?'<p>This preview uses your Google account identifier and a session cookie. Your profile, passes and registrations are stored separately from official festival records. Team rosters are shared with your team. Use fictional student details.</p>':'<p>Your profile and registrations are requested from the event service when you sign in. Sign out before leaving a shared device.</p>')
 case 'terms':return modal('Registration terms',freePreview?'<p>Use fictional details only. This preview does not reserve festival places or grant admission.</p>'+button('close','Return to form'):'<p>Provide accurate details and follow the eligibility requirements for each event. Registration is subject to availability and confirmation.</p>'+button('close','Return to form'))
 case 'demo':
  if(import.meta.env.DEV&&canDemo&&!student&&!preview){
   const start=++revision
   return import('./demo-teams.js').then(({demoSession})=>{
    if(start!==revision)return
    preview=true
    demo=demoSession()
    return show(0)
   })
  }
  return
 case 'google':return session(true)
 case 'back':return student?submit(async()=>{await api('/auth/logout',{});login()}):login()
 case 'category':category=categories(events)[i];render();window.scrollTo(0,0);return
 case 'p':return i===9&&!student?login():i===9?submit(async()=>{await api('/auth/logout',{});login()}):show(i)
 case 'refresh':return refresh()
 case 'edit':return profile(true)
 case 'history':if(freePreview)return
  return modal('Payment history',student.payments?.map(p=>'<p>'+escape(p.name)+' · '+price(p.amountPaise)+' · '+escape(p.status)+'</p>').join('')||'No payments yet.')
 case 'certificate':return submit(()=>{location.assign(checkoutUrl(required(student.certificates[i].url)))})
 case 'enrol':{
  if(!import.meta.env.DEV||!canDemo||!preview||!events[i])return
  const e=events[i],request=revision
  if(hasEvent(e))return show(5,e.day)
  if(teamFor(e))return show(3)
  if(e.team||blocked(e)||passProblem(e,credential(),'register'))return detail(e)
  return import('./local-registration.js').then(({registration})=>{
   if(request!==revision)return
   registration(e,modal,dialog,(entry,roster)=>{
    if(request!==revision||!preview)return
    const result=addBooking(rows,{...e,roster},entry)
    if(result.state!=='added')return detail(e)
    demo.current.rows=rows=result.rows
    dialog.close()
    updateBookingActions(main,events,statusOf,myTeams())
    registeredNotice(e)
   })
  })
 }
 case 'event':return detail(events[i])
 case 'registered':return detail(rows[i])
 case 'schedule':return show(5,rows[i].day)
 case 'preview':
  if(canDemo&&preview&&passTiers[i])modal(passName(passTiers[i]),'<div class="passPreview">'+artwork(passTiers[i])+'</div><p>Preview only · The right-hand space is reserved for your QR code.</p>')
  return
 case 'upgrades':
  return show(2).then(()=>main.querySelector('.upgradeSection h3')?.focus())
 case 'upgrade':return reviewUpgrade(i)
 case 'confirmupgrade':return confirmUpgrade(i)
 case 'resetpass':
  if(canDemo&&preview&&page===2){demo.current.tier=demoTier='white';render();window.scrollTo(0,0)}
  return
 case 'zoom':
  if(!student?.pass?.qrPayload)return
  modal(passName(student.pass.tier),'<p>'+escape(student.name)+' · '+escape(student.id)+'</p><canvas class="ticketQR" role="img" aria-label="Pass QR code"></canvas>')
  drawCode(dialog)
  return
 case 'buy':{
  const p=passes[i]
  if(!student||student.pass||page!==2||p?.available!==true)return
  return modal(passName(p.tier),artwork(p.tier)+'<p>'+escape(p.description)+'</p>'+button('pay'+i,freePreview?'Activate pass →':p.pricePaise?'Pay '+price(p.pricePaise):'Continue to checkout','btn red'))
 }
 case 'pay':
  if(student&&!student.pass&&page===2&&passes[i]?.available===true)return submit(()=>passCheckout(passes[i],false))
  return
 case 'create':case 'join':case 'direct':return startTeam(events[i],a)
 case 'invited':{
  const r=demo?.invitations[i]
  if(r)return startTeam(r.event,'join',r.code)
  return
 }
 case 'demopass':
  if(import.meta.env.DEV&&demo&&!demoTier){demo.current.tier=demoTier='white';render();notifySuccess('Demo Silver Pass activated')}
  return
 case 'copycode':case 'copyinvite':case 'entry':case 'teamschedule':
 case 'accept':case 'reject':case 'delete':case 'finalize':case 'remove':case 'finish':
  return roomAction(a,i,ev.target.closest('[data-request]')?.dataset.request)
 case 'register':return submit(()=>register(events[i]))
 }
})
dialog.addEventListener('cancel',event=>{if(saving)event.preventDefault()})
dialog.addEventListener('close',()=>{
 if(!dialog.open&&dialog.querySelector('.ticketQR,.roomEntry,.teamRegistration'))dialog.querySelector('article').replaceChildren()
})
window.addEventListener('pageshow',event=>{if(event.persisted)session()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&dialog.querySelector('.ticketQR,.roomEntry'))dialog.close()
 if(!document.hidden&&!saving&&!dialog.open&&document.body.classList.contains('inside')&&page<=5&&
    !main.querySelector('input[type=search]')?.value&&!main.querySelector('.pager button:first-child:enabled'))refresh()
})
session()
