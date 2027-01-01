// Only sports in LEADER mode can use event-scoped team passes.
export const sponsored=e=>e.team&&e.category==='Sports'&&e.paymentMode==='LEADER'
export const passRequired=e=>sponsored(e)||e.requiresPass||Boolean(e.eventPasses?.length)
export const roomCap=(e,room)=>sponsored(e)&&!Number.isSafeInteger(room.teamMemberCount)?0:
 Math.min(room.teamMemberCount??e.maxTeamMembers,e.maxTeamMembers)
export const key=value=>String(value??'').trim().replace(/\s/g,'').toUpperCase()
export const teamOf=(teams,event)=>teams.find(room=>String(room.eventId)===event.id)
export const roomCode=value=>/^[A-Za-z0-9_-]{3,64}$/.test(value)

export function teamConfig(e){
 if(!Number.isSafeInteger(e.minTeamMembers)||!Number.isSafeInteger(e.maxTeamMembers)||
    e.minTeamMembers<1||e.maxTeamMembers<e.minTeamMembers)return 'Team size has not been configured for this event.'
 if(!['INDIVIDUAL','LEADER'].includes(e.paymentMode))return 'Registration mode is unavailable.'
 return ''
}

export const issuedByLeader=p=>p?.type==='team_leader'||p?.source==='team_leader'||p?.paymentMethod==='team_leader'
export function activePass(pass,now=Date.now()){
 if(!pass||pass.status!=='active')return false
 return (pass.validFrom==null||Date.parse(pass.validFrom)<=now)&&
        (pass.validUntil==null||now<=Date.parse(pass.validUntil))
}

// A team seat cannot fund a new room or replace a personal admission.
export function passProblem(e,pass,action,now=Date.now()){
 if(action==='join'&&sponsored(e))return ''
 if(!passRequired(e))return ''
 if(!pass)return 'You need an eligible pass for this event.'
 if(issuedByLeader(pass))return 'A team entry pass cannot replace a personal pass.'
 if(pass.status==='pending')return 'Your pass is awaiting confirmation.'
 if(!activePass(pass,now))return 'Your pass is inactive or outside its validity dates.'
 if(pass.eventId!=null&&String(pass.eventId)!==e.id)return 'Your pass is for a different event.'
 if(e.eventPasses?.length){
  if(!e.eventPasses.includes(String(pass.passId??pass.id??'')))return 'This event requires a different pass.'
 }else if(e.requiresPass)return 'An eligible pass is required for this event.'
 return ''
}

export function bookingProblem(e,booking,pending,now=Date.now()){
 if(!e||e.deleted)return 'This event is no longer available.'
 if(booking.state==='registered')return 'You are already registered for this event.'
 if(booking.state==='conflict')return 'Time conflict with '+booking.match.name+' ('+booking.match.time+' IST).'
 if(pending.has(e.id))return 'Registration is awaiting confirmation.'
 if(!e.open||(!e.demo&&e.start<=now))return 'Registration has closed.'
 if(e.remaining===0)return 'This event is full.'
 return ''
}

export function roomProblem(e,room,action){
 if(!room||String(room.eventId)!==e.id||room.status!=='open')return 'This room is no longer open.'
 const cap=roomCap(e,room),count=room.members?.length
 if(!Number.isSafeInteger(cap)||cap<e.minTeamMembers||!count)return 'Refresh to check the team size.'
 if(count>cap||(action!=='finalize'&&count>=cap))return 'The team is full.'
 if(action==='finalize'&&count<e.minTeamMembers)return 'Add '+(e.minTeamMembers-count)+' more to reach the minimum team size.'
 if(action==='finalize'&&room.members.some((m,i)=>m.passVerified!==true&&passRequired(e)&&(!sponsored(e)||i===0)))
  return 'A required pass needs verification.'
 return ''
}

// This only controls which server-authorized codes may be shown. The gate
// independently checks the current database state on every scan.
export function eligibleEntries(e,room,entries,now=Date.now()){
 if(!sponsored(e)||teamConfig(e)||e.deleted||!['member','leader'].includes(room.role)||room.status!=='completed'||String(room.eventId)!==e.id)return []
 const cap=roomCap(e,room)
 if(!Number.isSafeInteger(cap)||cap<e.minTeamMembers)return []
 if(!Array.isArray(entries))return []
 const slots=new Set()
 const codes=new Set()
 const visible=entries.filter(p=>p.type==='team_leader'&&p.eligible===true&&activePass(p,now)&&
   String(p.eventId)===e.id&&String(p.roomId)===String(room.id)&&Number.isSafeInteger(p.slot)&&
   p.slot>=1&&p.slot<=cap&&typeof p.code==='string'&&p.code.trim())
 for(const p of visible){
  if(slots.has(p.slot)||codes.has(p.code))return []
  slots.add(p.slot)
  codes.add(p.code)
 }
 return visible.sort((a,b)=>a.slot-b.slot)
}

export const reasons={
 ROOM_FULL:'The team is full.',INVALID_CODE:'Check the room code and event, then try again.',
 ROOM_NOT_FOUND:'No open team matches this code for the selected event.',
 PASS_REQUIRED:'An eligible pass is required.',PASS_EXPIRED:'A required pass has expired.',
 PASS_INVALID:'A required pass is not valid for this event.',ALREADY_IN_TEAM:'You already belong to a team for this event.',
 ALREADY_REQUESTED:'Your join request is already pending.',TIME_CONFLICT:'A participant has a time conflict.',
 EVENT_FULL:'The event is full.',ROOM_COMPLETED:'This team has already been finalized.',
 MIN_TEAM_MEMBERS:'Add more members before finalizing.',ENTRY_DENIED:'No eligible entry pass is available.'
}
