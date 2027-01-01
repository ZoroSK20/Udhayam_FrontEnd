import {api} from './api.js'
import {catalog,confirmed,idOf} from './data.js'
import {bookingStatus} from './booking.js'
import {bookingProblem,passProblem,passRequired,teamConfig,teamOf,sponsored,roomProblem} from './team-policy.js'

export const teamPaths={
 create:'/team-rooms',join:'/team-rooms/join',direct:'/sports/register',
 accept:'/team-rooms/requests',reject:'/team-rooms/requests',finalize:'/team-rooms/finalize'
}
const changed='The room or event changed. Refresh and check the latest details.'
export function actionProblem(action,e,user,rows,pending,fields){
 const room=teamOf(user.teams??[],e)
 const start=['create','join','direct'].includes(action)
 if(start&&room)return 'You already have a team or pending request for this event.'
 if(!start&&(!room||String(room.id)!==String(fields.roomId)||room.role!=='leader'))return changed
 if(action==='delete')return ''
 if(action==='direct'&&!sponsored(e))return 'Direct registration requires a leader-paid sports event.'
 if(action==='accept'||action==='reject'){
  const p=room.requests?.find(p=>String(p.requestId)===String(fields.requestId))
  if(room.status!=='open'||!p)return changed
  if(action==='reject')return ''
  if(String(p.id)!==fields.expectedMemberId)return changed
  if(p.passVerified!==true&&!sponsored(e)&&passRequired(e))return 'The member needs an eligible personal pass.'
 }
 const issue=teamConfig(e)||bookingProblem(e,bookingStatus(rows,e),pending)||passProblem(e,user.pass,action)
 if(issue)return issue
 if(action==='finalize'&&JSON.stringify(room.members?.map(m=>idOf(m.id)))!==JSON.stringify(fields.expectedMemberIds))return changed
 if(!start)return roomProblem(e,room,action)
 if(sponsored(e)&&action!=='join'){
  if(!Number.isSafeInteger(fields.teamMemberCount)||fields.teamMemberCount<e.minTeamMembers||
     fields.teamMemberCount>e.maxTeamMembers)return 'Check the team size.'
  if(action==='direct'&&fields.people?.length!==fields.teamMemberCount)return 'Check the roster.'
 }
 return ''
}

export async function sendTeamAction(action,e,student,fields){
 // Check the session and latest registrations again after the user fills in the form.
 // Final enforcement belongs in the same server transaction as the mutation.
 const [user,list,registrations]=await Promise.all([api('/me'),api('/events'),api('/me/registrations')])
 if(idOf(user.id)!==idOf(student.id)||!user.profileComplete)throw Object.assign(Error(),{status:401})
 const events=catalog(list),latest=events.find(item=>item.id===e.id)
 if(!latest?.team||latest.category!==e.category||latest.paymentMode!==e.paymentMode||latest.start!==e.start||
   latest.end!==e.end||latest.fee!==e.fee)return {problem:changed}
 const rows=confirmed(registrations,events)
 const pending=new Set(registrations.filter(r=>r.status==='pending').map(r=>idOf(r.eventId)))
 const problem=actionProblem(action,latest,user,rows,pending,fields)
 if(problem)return {problem}
 const data={...fields,eventId:e.id}
 if(action==='accept'||action==='reject')data.action=action
 if(action==='delete')return api('/team-rooms/'+encodeURIComponent(idOf(fields.roomId)),undefined,'DELETE')
 return api(teamPaths[action],data)
}
