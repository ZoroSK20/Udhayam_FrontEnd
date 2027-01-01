// One in-memory group of students for the current localhost tab only.
// No live credentials, session storage, payments or backend calls.
import {bookingStatus,addBooking} from './booking.js'
import {key,passProblem,bookingProblem,roomCap,roomProblem,sponsored,teamConfig,teamOf} from './team-policy.js'

function check(problem){
 if(problem)throw Error(problem)
}
function newStudent(n){
 return {id:String(n),name:'Student '+n,department:'CSE',college:'KIT',
  registerNumber:'DEMO'+n,year:'Second year',tier:n===3?null:'white',rows:[],notifications:[]}
}
function send(user,event,message){
 user.notifications.unshift({title:event.name,message})
}
export function demoSession(){
 const users=Array.from({length:16},(_,i)=>newStudent(i+1))
 const rooms=[]
 let user=users[0],next=1
 const pass=u=>u.tier?{passId:u.tier,status:'active'}:null
 const account=id=>users.find(u=>u.id===id)
 function available(u,e,role){
  check(bookingProblem(e,bookingStatus(u.rows,e),new Set()))
  check(passProblem(e,pass(u),role))
 }
 function unassigned(u,e){
  check(rooms.some(r=>r.eventId===e.id&&[...r.members,...r.requests].some(m=>m.id===u.id))&&
   'You already have a team or pending request for this event.')
 }
 function roomView(r){
  const leader=r.leaderId===user.id
  const inside=r.members.some(m=>m.id===user.id)
  const person=p=>({...p,passVerified:!passProblem(r.event,pass(account(p.id)??user),p.id===r.leaderId?'create':'join')})
  return {...r,role:leader?'leader':inside?'member':'pending',
   requests:leader?r.requests.map(person):[],members:r.members.map(person)}
 }
 function seat(r,member){
  if(!sponsored(r.event))return
  check(r.seats.length>=roomCap(r.event,r)&&'This team is full.')
  const slot=r.seats.length+1
  r.seats.push({type:'team_leader',eventId:r.eventId,roomId:r.id,slot,memberId:member.id,name:member.name,
   status:'active',eligible:true,code:'DEMO-'+r.id+'-'+slot})
 }
 function complete(r){
  const e=r.event
  check(roomProblem(e,roomView(r),'finalize'))
  const roster={college:r.college,division:r.division,people:r.members}
  const changes=[]
  for(const member of r.members){
   const u=account(member.id)
   if(!u)continue // Offline sports participant with no portal account.
   available(u,e,u.id===r.leaderId?'create':'join')
   const result=addBooking(u.rows,{...e,roster},r.name)
   check(result.state!=='added'&&'A participant has a scheduling conflict.')
   changes.push([u,result.rows])
  }
  for(const [u,updated] of changes){
   u.rows=updated
   send(u,e,r.name+' is registered. Your schedule has been updated.')
  }
  for(const p of r.requests)send(account(p.id),e,'The roster closed before your request was accepted.')
  r.requests=[]
  r.status='completed'
 }
 function act(action,e,data){
  check(teamConfig(e))
  const room=rooms.find(r=>r.id===data.roomId&&r.eventId===e.id)
  if(action==='create'||action==='direct'){
   available(user,e,'create')
   unassigned(user,e)
   const direct=action==='direct'
   check(direct&&!sponsored(e)&&'Direct registration is available for leader-paid sports only.')
   const cap=data.teamMemberCount??e.maxTeamMembers
   check(!Number.isSafeInteger(cap)||cap<e.minTeamMembers||cap>e.maxTeamMembers?'Invalid team size.':'')
   const id=String(next++)
   let code
   do{code='UDY-'+crypto.randomUUID().slice(0,8).toUpperCase()}while(rooms.some(r=>r.code===code))
   const r={id,event:e,eventId:e.id,code,name:data.name,college:data.college,division:data.division,
    petTeacher:data.petTeacher,teamMemberCount:cap,leaderId:user.id,status:'open',members:[],requests:[],seats:[],direct}
   const people=direct?data.people:[data.leader]
   check(direct&&people.length!==cap&&'Check the participant count.')
   const seen=new Set()
   for(const [i,p] of people.entries()){
    const number=key(p.registerNumber)
    check((!number||seen.has(number))&&'Use a different register number for each participant.')
    seen.add(number)
    const linked=i===0?user:users.find(u=>key(u.registerNumber)===number)
    check(rooms.some(other=>other.eventId===e.id&&[...other.members,...other.requests].some(m=>key(m.registerNumber)===number))&&
     'This register number is already in a team for this event.')
    if(linked)unassigned(linked,e)
    const member={...p,id:linked?.id??'guest-'+id+'-'+i}
    check(r.members.some(m=>m.id===member.id)&&'A participant appears twice.')
    r.members.push(member)
    seat(r,member)
   }
   if(direct)complete(r)
   rooms.push(r)
   return
  }
  if(action==='join'){
   const r=rooms.find(r=>r.eventId===e.id&&r.code===data.code)
   check(!r&&'Check the room code and selected event.')
   available(user,e,'join')
   unassigned(user,e)
   check(roomProblem(e,r,'join'))
   check(rooms.some(other=>other.eventId===e.id&&[...other.members,...other.requests].some(m=>key(m.registerNumber)===key(data.participant.registerNumber)))&&
    'This register number is already in the team.')
   r.requests.push({...data.participant,id:user.id,requestId:String(next++)})
   send(account(r.leaderId),e,data.participant.name+' has requested to join '+r.name+'.')
   return
  }
  check(room?.leaderId!==user.id&&'Only the team leader can do this.')
  if(action==='delete'){
   for(const p of [...room.members,...room.requests]){
    const u=account(p.id)
    if(u){
     if(room.status==='completed')u.rows=u.rows.filter(row=>row.id!==e.id)
     send(u,e,room.name+' was deleted. Purchased passes are unchanged.')
    }
   }
   room.seats.length=0
   rooms.splice(rooms.indexOf(room),1)
   return
  }
  check(room.status!=='open'&&'This room is closed.')
  if(action==='finalize')return complete(room)
  const p=room.requests.find(m=>m.requestId===data.requestId)
  check(!p&&'Request no longer pending.')
  const u=account(p.id)
  if(action==='accept'){
   available(user,e,'create')
   available(u,e,'join')
   check(roomProblem(e,room,'accept'))
   seat(room,p)
   room.members.push(p)
  }else check(action!=='reject'&&'Invalid action.')
  room.requests=room.requests.filter(m=>m!==p)
  send(u,e,action==='accept'?'Accepted into '+room.name+'. Waiting for finalization.':'Your request to join '+room.name+' was declined.')
 }
 return {
  users,get current(){return user},get pass(){return pass(user)},
  get teams(){return rooms.filter(r=>[...r.members,...r.requests].some(m=>m.id===user.id)).map(roomView)},
  get invitations(){return rooms.filter(r=>r.status==='open'&&r.members.length<roomCap(r.event,r)&&!teamOf(this.teams,r.event))},
  switchTo(id){user=account(id)??user},
  entries(id){
   const r=rooms.find(r=>r.id===id)
   if(!r||r.status!=='completed')return []
   return r.seats.filter(s=>s.memberId===user.id||(r.direct&&r.leaderId===user.id))
  },act
 }
}
