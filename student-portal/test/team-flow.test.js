import test from 'node:test'
import assert from 'node:assert/strict'
import {demoSession} from '../src/demo-teams.js'
import {programme} from '../src/local-registration.js'
import {normalizeEvent} from '../src/data.js'
import {eligibleEntries,roomProblem,passProblem,sponsored,activePass} from '../src/team-policy.js'

const list=programme()
const expo=list[0],ball=list[15],hunt=list[12]
function create(s,e=expo,cap=e.maxTeamMembers){
 s.act('create',e,{leader:s.current,name:'One',college:'KIT',teamMemberCount:cap})
 return s.teams.find(r=>r.eventId===e.id)
}
function join(s,e,r,n){
 s.switchTo(String(n))
 s.act('join',e,{code:r.code,participant:s.current})
}
function reply(s,e,action='accept'){
 s.switchTo('1')
 const room=s.teams.find(r=>r.eventId===e.id)
 s.act(action,e,{roomId:room.id,requestId:room.requests[0].requestId})
}
function finish(s,e,r){s.act('finalize',e,{roomId:r.id})}

test('only LEADER sports bypass the joining member’s own pass',()=>{
 for(const e of [expo,{...expo,paymentMode:'LEADER'},{...ball,paymentMode:'INDIVIDUAL'}]){
  assert.equal(sponsored(e),false)
  assert.ok(passProblem(e,null,'join'))
 }
 assert.equal(passProblem(ball,null,'join'),'')
 for(const action of ['create','direct','accept','finalize'])assert.ok(passProblem(ball,null,action))
 assert.equal(passProblem({...expo,eventPasses:[]},null,'join'),'')
})

test('live event IDs, date boundaries, personal and delegated pass scope',()=>{
 const e=normalizeEvent({id:1,category:'Technical',name:'Room',venue:'A',startsAt:'2030-02-01T03:30Z',
  team:true,minTeamMembers:2,maxTeamMembers:4,eventPasses:[{passId:42}]})
 const pass={passId:42,status:'active',validFrom:'2030-01-01T00:00Z',validUntil:'2030-01-02T00:00Z'}
 const start=Date.parse(pass.validFrom),end=Date.parse(pass.validUntil)
 assert.equal(passProblem(e,pass,'join',start),'')
 assert.ok(activePass(pass,end))
 for(const now of [start-1,end+1])assert.ok(passProblem(e,pass,'join',now))
 for(const change of [{passId:3},{type:'team_leader'},{paymentMethod:'team_leader'},{status:'pending'},
  {status:'revoked'},{eventId:'other'},{validUntil:'bad'}])assert.ok(passProblem(e,{...pass,...change},'create',end))
})

test('team request, rejection, rejoin, approval, lock, and personal pass retention',()=>{
 const s=demoSession(),r=create(s)
 assert.throws(()=>finish(s,expo,r),/minimum/)
 assert.throws(()=>join(s,expo,r,3),/pass/)
 assert.throws(()=>join(s,expo,{code:'UNKNOWN'},2),/code/)
 join(s,expo,r,2)
 assert.equal(s.teams[0].role,'pending')
 assert.throws(()=>join(s,expo,r,2),/pending/)
 assert.throws(()=>finish(s,expo,r),/leader/)
 reply(s,expo,'reject')
 join(s,expo,r,2)
 reply(s,expo)
 assert.equal(s.current.rows.length,0)
 assert.equal(s.entries(r.id).length,0)
 finish(s,expo,r)
 assert.equal(s.current.rows[0].id,expo.id)
 assert.deepEqual(s.entries(r.id),[])
 assert.throws(()=>finish(s,expo,r),/closed/)
 s.switchTo('2')
 assert.equal(s.current.rows[0].id,expo.id)
 assert.equal(s.teams[0].role,'member')
 assert.throws(()=>s.act('delete',expo,{roomId:r.id}),/leader/)
 s.switchTo('1')
 s.act('delete',expo,{roomId:r.id})
 for(const u of s.users.slice(0,2)){
  assert.equal(u.tier,'white')
  assert.equal(u.rows.length,0)
 }
})

test('a changed or insufficient pass cannot bypass approval or finalization',()=>{
 const s=demoSession()
 assert.throws(()=>create(s,hunt),/different pass/)
 s.current.tier='black'
 const r=create(s,hunt)
 for(const n of [2,4]){
  s.switchTo(String(n))
  s.current.tier='black'
  join(s,hunt,r,n)
 }
 s.users[1].tier='white'
 assert.throws(()=>reply(s,hunt),/different pass/)
 s.users[1].tier='red'
 reply(s,hunt);reply(s,hunt)
 s.users[1].tier=null
 assert.throws(()=>finish(s,hunt,r),/verification/)
 assert.ok(s.users.every(u=>u.rows.length===0))
})

test('cross-category conflict at finalization leaves the entire roster unregistered',()=>{
 const s=demoSession(),r=create(s)
 join(s,expo,r,2);reply(s,expo)
 s.users[1].rows=[{...expo,id:'concurrent',category:'Culturals'}]
 assert.throws(()=>finish(s,expo,r),/conflict/)
 assert.equal(s.current.rows.length,0)
 assert.equal(s.teams[0].status,'open')
})

test('sports cap counts leader, rechecks pass, prevents duplicate seats and revokes on delete',()=>{
 const s=demoSession(),r=create(s,ball,2)
 join(s,ball,r,3);join(s,ball,r,2)
 s.users[0].tier=null
 assert.throws(()=>reply(s,ball),/pass/)
 s.users[0].tier='white'
 reply(s,ball)
 assert.throws(()=>reply(s,ball),/full/)
 assert.deepEqual(s.entries(r.id),[])
 finish(s,ball,r)
 assert.equal(s.entries(r.id)[0].slot,1)
 s.switchTo('3')
 assert.equal(s.entries(r.id)[0].slot,2)
 assert.equal(s.current.tier,null)
 s.switchTo('1')
 s.act('delete',ball,{roomId:r.id})
 assert.equal(s.current.tier,'white')
 assert.deepEqual(s.entries(r.id),[])
})

test('direct sports registration uses exact roster count and unique register numbers',()=>{
 const s=demoSession()
 const data={name:'Fast',college:'KIT',petTeacher:'Coach',teamMemberCount:2,people:s.users.slice(0,2)}
 assert.throws(()=>s.act('direct',expo,data),/sports/)
 assert.throws(()=>s.act('direct',ball,{...data,teamMemberCount:3}),/count/)
 assert.throws(()=>s.act('direct',ball,{...data,people:[s.current,{registerNumber:' de mo1 '}]}),/different register/)
 assert.equal(s.teams.length,0)
 s.act('direct',ball,data)
 const r=s.teams[0]
 assert.equal(r.status,'completed')
 assert.equal(new Set(s.entries(r.id).map(p=>p.code)).size,2)
 s.switchTo('2')
 assert.equal(s.entries(r.id).length,1)
 assert.equal(s.current.rows.length,1)
})

test('gate display requires active, scoped and eligible slots within both caps',()=>{
 const r={id:'7',eventId:ball.id,role:'member',teamMemberCount:2,status:'completed'}
 const p={type:'team_leader',roomId:7,eventId:ball.id,eligible:true,status:'active',slot:2,code:'test'}
 assert.deepEqual(eligibleEntries(ball,r,[p]),[p])
 for(const change of [{status:'open'},{teamMemberCount:1},{role:'pending'},{id:'other'}])
  assert.deepEqual(eligibleEntries(ball,{...r,...change},[p]),[])
 for(const change of [{type:'legacy'},{eventId:'other'},{slot:3},{slot:0},{eligible:false},{status:'revoked'}])
  assert.deepEqual(eligibleEntries(ball,r,[{...p,...change}]),[])
 assert.deepEqual(eligibleEntries(ball,r,[p,p]),[])
 assert.deepEqual(eligibleEntries({...ball,deleted:true},r,[p]),[])
 assert.deepEqual(eligibleEntries({...ball,maxTeamMembers:2},{...r,teamMemberCount:3},[{...p,slot:3}]),[])
 assert.ok(roomProblem(ball,{...r,status:'open',members:[{},{}]},'accept'))
})

import {actionProblem} from '../src/team-client.js'

test('production preflight blocks stale approvals, changed rosters and expired admission',()=>{
 const request={id:'m',requestId:'r',passVerified:true}
 const room={id:'a',eventId:expo.id,status:'open',role:'leader',members:[{id:'l',passVerified:true}],requests:[request]}
 const student={teams:[room],pass:{status:'active',passId:'white'}}
 const check=(action,fields)=>actionProblem(action,expo,student,[],new Set(),{roomId:'a',...fields})
 const fields={requestId:'r',expectedMemberId:'m'}
 assert.equal(check('accept',fields),'')
 assert.ok(check('accept',{...fields,expectedMemberId:'x'}))
 request.passVerified=false
 assert.ok(check('accept',fields))
 assert.equal(check('reject',fields),'')
 request.passVerified=true
 room.members.push(request)
 assert.ok(check('finalize',{expectedMemberIds:['l','x']}))
 assert.equal(check('finalize',{expectedMemberIds:['l','m']}),'')
 student.pass.status='expired'
 assert.ok(check('finalize',{expectedMemberIds:['l','m']}))
})

test('new teams cannot bypass event capacity, another room or overlapping registration',()=>{
 const student={pass:{status:'active',passId:'white'}}
 const check=(event,rows=[])=>actionProblem('create',event,student,rows,new Set(),{})
 assert.equal(check(expo),'')
 assert.match(check({...expo,remaining:0}),/full/)
 assert.match(check(expo,[{...expo,id:'x'}]),/conflict/)
 student.teams=[{eventId:expo.id,role:'pending'}]
 assert.match(check(expo),/already/)
})
