import {stage,profileForm,googleIcon} from './registration.js'
import {mountSchedule} from "./schedule.js"
import {explore,info,slots} from './explore.js'
let category=null
let preview=null
const displayed=s=>preview===null?s:{...s,pass:preview}
import QRCode from 'qrcode'
const main=document.querySelector('main'), dialog=document.querySelector('dialog')
const button=(a,t,c='btn')=>`<button class="${c}" data-action="${a}">${t}</button>`
const modal=(title,body)=>{dialog.querySelector('article').innerHTML='<h3>'+title+'</h3>'+body;dialog.showModal()}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const events=[
 ['Code Sprint','Technical','09:00','Lab 1',false,20],
 ['Circuit Clash','Technical','11:00','ECE Lab',true,21],
 ['Campus Quest','Non-Technical','13:00','Library',true,20],
 ['Frame Focus','Non-Technical','14:00','Gallery',false,21],
 ['Solo Spotlight','Culturals','15:00','Main stage',false,20],
 ['Street Dance','Culturals','16:00','Main stage',true,21],
 ['3×3 Basketball','Sports','17:00','Court A',true,20],
 ['Table Tennis','Sports','18:00','Indoor arena',false,21]]
const passes=['Black · ₹100','Red · ₹300','White · ₹500']
const pages=['Dashboard','Explore events','My pass','My teams','Registrations','Schedule','Notifications','Certificates','Profile','Log out']
const key='udy-current-demo'
let student, pending=null
function login(){
 sessionStorage.removeItem(key)
 document.body.className='entry';document.title='Udhayam ’27 | Login / Register'
 stage(main,0,`<section class="login"><div class="inner">
 <h1>Login <span>/</span> Register</h1><p>Start a fresh demo with your details and a two-day sample schedule.</p>
 ${button('google',googleIcon+'Continue with Google')}
 </div>
 <div class="stub"><div class="bar"></div><div>ADMIT ONE<br/>UDY – 2027</div></div></section>`)
}
function save(){sessionStorage[key]=JSON.stringify(student)}
function newDemo(){
 // One individual event and one team event per day, rotated between logins.
 const round=(Number(localStorage.getItem('udy-demo-round'))||0)%4
 localStorage.setItem('udy-demo-round',String(round+1))
 const registered=[[0,2,3,5],[4,6,1,7],[0,6,3,1],[4,2,5,7]][round]
 const teams={}
 const samples={1:['Voltage','VOLT27'],2:['Trailblazers','HUNT27'],5:['Tempo','BEAT27'],6:['Hoops','HOOP27']}
 for(const id of registered)if(events[id][4])teams[id]=samples[id]
 return {id:'UDY-'+crypto.randomUUID().slice(0,8).toUpperCase(),registered,teams,pass:2,history:[]}
}
function profile(editing=false){
 profileForm(main,editing?student:null,fields=>{
  student={...(editing?student:newDemo()),...fields}
  save()
  show(editing?8:0)
 },editing)
}
const card=(label,title,body)=>`<div class="tile"><small>${label}</small><h3>${title}</h3>${body}</div>`
const eventCard=i=>{const [name,cat,time,place,team]=events[i]
 return card(cat+' · '+(team?'Team':'Solo'),name,'<p>'+events[i][5]+' Feb · '+time+' · '+place+'</p>'+button('event'+i,student.registered.includes(i)?'Registered ✓':'View details →'))}
function show(page=0,day){
 document.body.className='inside';document.title=pages[page]+' | Udhayam ’27';document.querySelector('.menu').setAttribute('aria-expanded','false')
 let s=student,r=s.registered.slice().sort((a,b)=>events[a][5]-events[b][5]||events[a][2].localeCompare(events[b][2])),teams=Object.keys(s.teams)
 const views=[
 overview(s,r,teams),
 page===1?explore(category,events,s):'',
 passGallery(s),
 teams.length ? teams.map(i=>card(events[i][0],escape(s.teams[i][0]),
  '<p>Invite code · <strong>'+escape(s.teams[i][1])+'</strong></p>'+
  button('event'+i,r.includes(+i)?'Registered ✓':'Confirm registration')
  )).join('')+button('p1','Explore events →','explore teamExplore') :
  card('My teams','No teams yet','<p>Choose a team event to create a team or join with an invite code.</p>'+button('p1','Explore events →','btn red')),
 r.map(eventCard).join(''),null,
 r.map(i=>card('Demo registration',events[i][0],'Your registration is complete.')).join(''),
 card('Results pending','No certificates yet','<p>Eligible certificates will appear here after results.</p>'+button('p1','Explore events →','btn red')),
 card(s.id,escape(s.name),escape(s.college)+button('edit','Edit profile')+button('history','Payment history')+button('help','Help & support'))]
 main.innerHTML='<nav>'+pages.map((p,i)=>i===3?'':button('p'+i,icon(i)+p,i===page||(page===3&&i===4)?'active':'')).join('')+'</nav><div class=workspace><div class=row><h2>'+pages[page===3?4:page]+'</h2>'+button('p8',escape(s.name)+' · '+s.id,'account')+'</div>'+'<div class="'+(page===1?'explorer':page?'grid':'home')+'">'+(views[page]||card('Get started','No registrations yet',button('p1','Explore events')))+'</div>'
 main.querySelector('nav .active')?.setAttribute('aria-current','page')
 if(page===3||page===4){
  const grid=main.querySelector('.grid')
  grid.insertAdjacentHTML('beforebegin','<div class="regTabs">'+[4,3].map(j=>button('p'+j,icon(j)+(j===4?'My events':'My teams'),page===j?'current':'')).join('')+'</div>')
  if(page===3)grid.classList.add('teams')
 }
 if(page===5)mountSchedule(main.querySelector(".workspace"),r,events,day,s.id)
 if(page===2)main.querySelector('.grid').classList.add('passPage')
 if(page===1){
  document.body.classList.add('browsing')
  const target=main.querySelector('.festival h2')
  target.tabIndex=-1
  target.focus({preventScroll:true})
 }
 if(page===0||page===2)drawCode(main,displayed(s))
 window.scrollTo(0,0)
}
function detail(i){
 const [name,cat,time,place,team]=events[i],s=student
 const eligible=s.pass===2||(s.pass===1&&i<4)
 modal(name,info(i,events)+(s.teams[i]?'<p>Team · '+escape(s.teams[i][0])+' · '+s.teams[i][1]+'</p>':'')+
 (s.registered.includes(i)?button('p2','Registered ✓ · View my pass'):!slots(i)?'<p>Registration is full.</p>':!eligible?button('need'+i,'Choose an eligible pass →'):team&&!s.teams[i]?button('create'+i,'Create team')+button('join'+i,'Join team'):button('register'+i,team?'Confirm team registration':'Confirm registration','btn red')))
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-action]')?.dataset.action
 if(!action)return
 dialog.close()
 const [,a,n]=action.match(/^([a-z]+)(\d*)$/),i=Number(n),s=student
 switch(a){
 case 'menu':document.querySelector('.menu').setAttribute('aria-expanded',String(document.body.classList.toggle('open')));return
 case "personal":return show(5,events[i]?.[5])
 case "help":return modal('Need help?', '<p>Choose Continue with Google and enter sample details, including a 10-digit mobile number. Accept the terms and select Complete registration to enter the dashboard.</p><p>For event entry, open My pass after registration. This preview uses sample events and test passes only.</p>')
 case 'privacy':return modal('Privacy','<p>This prototype stores sample profiles, teams and registrations in this browser. Use fictional details. Clearing site data removes them.</p>')
 case 'google':return profile()
 case 'back':return login()
 case 'terms':return modal('Demo terms','<p>Use fictional student details. Your sample profile and registrations are saved in this browser. This preview does not verify your identity or reserve a real event place.</p>'+button('close','Return to form'))
 case 'category':category=i;return show(1)
 case 'p':category=null;pending=null;if(i===9){preview=null;student=null;return login()}return show(i)
 case 'edit':return profile(true)
 case 'history':return modal('Payment history',(s.history||[passes[s.pass]]).filter(Boolean).join('<br>')||'No payments yet.')
 case 'event':return detail(i)
 case 'preview':
  preview=i===s.pass?null:i
  show(2)
  main.querySelector('.enlarge')?.focus({preventScroll:true})
  return
 case 'zoom':modal(passes[displayed(s).pass].split(' ')[0]+' pass','<p>'+s.id+' · Demo</p><canvas aria-label="Demo QR code"></canvas>');drawCode(dialog,displayed(s));return
 case 'need':pending=i
 case 'options':return modal('Select pass',passes.map((p,j)=>j===s.pass||j<(pending===null?0:pending<4?1:2)||s.registered.some(k=>j<(k<4?1:2))?'':button('buy'+j,artwork(j,false)+'<span>'+p+'</span>','passOption')).join('')||'Your current pass covers all events.')
 case 'buy':return modal('Demo checkout',artwork(i,false)+'<p>'+passes[i]+'<br>No money will be charged.</p>'+button('pay'+i,'Simulate payment','btn red')+button('retry'+i,'Simulate failure'))
 case 'retry':return modal('Payment failed',button('buy'+i,'Retry'))
 case 'pay':preview=null;(s.history??=[]).push(passes[i]);s.pass=i;save();show(2);if(pending!==null){detail(pending);pending=null}return
 case 'create':case 'join':{
 const create=a==='create',code=['','VOLT27','HUNT27','','','BEAT27','',''][i]||'HOOP27'
 modal(events[i][0],'<form><label>'+(create?'Team name':'Team code · Try '+code)+'<input required maxlength="36" pattern=".*\\S.*"></label><button class="btn red">'+(create?'Create team':'Join team')+'</button></form>')
 dialog.querySelector('form').onsubmit=ev=>{
 ev.preventDefault()
 let input=dialog.querySelector('input'),v=input.value.trim()
 const c=create?crypto.randomUUID().slice(0,6).toUpperCase():v.toUpperCase(),k='team-'+i+'-'+c
 if(!create&&c!==code&&!localStorage[k]){input.setCustomValidity('Unknown code for this event');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}
 if(create)localStorage[k]=v
 s.teams[i]=[localStorage[k]||'Team '+code,c];save();dialog.close();show(3);detail(i)
 };return}
 case 'register':
 if(s.registered.includes(i))return detail(i)
 if(!slots(i))return modal('Event full','All places have been taken.')
 if(s.pass<(i<4?1:2)||events[i][4]&&!s.teams[i])return detail(i)
 if(!s.registered.includes(i))s.registered.push(i);save();show(4);modal('Registration successful','<p>'+events[i][0]+' is on your schedule.</p>'+button("personal"+i,'View schedule'))
 }
})
login()
window.addEventListener('pageshow',event=>{
 if(event.persisted){
  dialog.close()
  student=null
  preview=pending=category=null
  login()
 }
})

function icon(i){
 const paths=[
 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 'M12 2a10 10 0 1 0 .01 0M16 8l-2 6-6 2 2-6z',
 'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2',
 'M9 4a4 4 0 1 0 .01 0M2 20v-2q0-4 7-4t7 4v2M16 4q7 4 0 8m2 3q4 1 4 5',
 'M5 3h14v18H5zM8 9l3 3 5-5M9 16h6',
 'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2',
 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
 'M12 2a7 7 0 1 0 .1 0M8 15l-1 7 5-3 5 3-1-7',
 'M12 3a4 4 0 1 0 .01 0M4 21q0-7 8-7t8 7z',
 'M11 3H4v18h7M9 12h13l-5-5m5 5-5 5']
 return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path pathLength="1" d="${paths[i]}"/></svg>`
}
function overview(s,r,teams){
 const schedule=r.map(i=>{
  const [title,cat,time,venue]=events[i]
  return button('event'+i,`<strong>${time}</strong><span>${title}<em>${events[i][5]} Feb · ${cat} · ${venue}</em></span>↗`,'eventRow')
 }).join('')
 return `<div class="hero"><small>20–21 FEB 2027 &nbsp; / &nbsp; KIT, COIMBATORE</small>
 <h2>Welcome, <span>${escape(s.name.split(' ')[0])}!</span></h2>${button('p1','Explore events &nbsp; →','explore')}</div>
 ${activeTicket(s)}
 <div class="stats">${[[4,r.length],[3,teams.length],[7,0]].map(([i,count])=>button('p'+i,icon(i)+pages[i]+'<b>'+count+'</b>','stat')).join('')}</div>
 <div class="panels"><div class="agenda"><div class="row"><div><h3>My schedule</h3><p class="demoSummary">Demo · ${r.length} registered events across ${new Set(r.map(i=>events[i][5])).size} days</p></div>${button("p5",'View all →','link')}</div>
 ${schedule||'<p>Register for an event to add it to your schedule.</p>'}</div>
</div>`
}

function artwork(tier,active){
 const first=[3,1,5][tier]
 return `<span class="admission tier${tier}">
 <svg class="trace" aria-hidden="true" viewBox="0 0 100 43.23" preserveAspectRatio="none"><path pathLength="100" d="M5 2.16H66V41.07H5Z M75.5 2.16H96.5V41.07H75.5Z"/></svg><span class="print"><span class="spider"><img alt="" src="/passes/image${first}.png"></span>
 <img class="lettering" src="/passes/image${first+1}.png" alt="Udhayam"></span>
 <span class="perforation"></span><span class="codeStub">${active?'<canvas aria-label="Demo pass QR code"></canvas>':'₹'+[100,300,500][tier]}</span></span>`
}
function drawCode(container,s){
 const canvas=container.querySelector('canvas')
 if(canvas&&s.pass>=0)QRCode.toCanvas(canvas,'DEMO:'+s.id+':'+s.pass,{scale:8})
}
function activeTicket(student,expanded=false){
 const s=displayed(student)
 if(s.pass<0)return expanded?'':card('My pass','No active pass',button('p2','Choose a pass →','btn red'))
 const name=passes[s.pass].split(' ')[0]
 return `<div class="wallet tier${s.pass}">
 ${button('zoom',artwork(s.pass,true),'enlarge')}
 <div class="passcopy"><small>${preview===null?'MY PASS · DEMO':'DEMO PREVIEW'}</small><h3>${name} pass</h3><div>${s.id}</div>
 ${button(expanded?'zoom':'p2',expanded?'Enlarge QR':'Open pass →','btn red')}</div></div>`
}
function passGallery(s){
 const current=displayed(s).pass
 const controls=passes.map((p,j)=>`<button data-action="preview${j}" aria-pressed="${j===current}"><span class="swatch tier${j}"></span>${p.split(' ')[0]}</button>`).join('')
 const options=passes.map((p,j)=>{
  const unavailable=s.registered.some(k=>j<(k<4?1:2))
  const checkout=!unavailable&&s.pass!==j?button('buy'+j,'Select pass →','btn red'):''
  const name=p.split(' ')[0]
  return `<div class="tile"><button class="sample" aria-label="Preview ${name} ticket" data-action="preview${j}">${artwork(j,false)}</button>
  <h3>${p}</h3><p>${['Spectator entry only','Technical and non-technical events','All four event categories'][j]}</p>
  ${button(current===j?'zoom':'preview'+j,current===j?'Enlarge QR':'Preview '+name+' pass →','btn previewBtn')}${checkout}</div>`
 }).join('')
 return '<div class="switcher" role="group" aria-label="Preview a pass">'+controls+'</div>'+activeTicket(s,true)+'<h3>Festival passes</h3><div class="grid">'+options+'</div>'
}
