// Loaded only on an explicit demo click in the development build.
export function createDemo(){
 const passes=['white','red','black'].map(tier=>({id:tier,tier,name:tier,pricePaise:0}))
 const preview=tier=>({tier,qrPayload:'UDHAYAM DEMO ONLY - NOT VALID FOR ENTRY - '+tier})
 const student={
  id:'DEMO-27',name:'Demo Student',profileComplete:true,college:'KIT, Coimbatore',
  department:'Computer Science',year:'Second year',registerNumber:'DEMO27',mobile:'0000000000',
  pass:preview('red'),
  teams:[],notifications:[{title:'Welcome to the demo',message:'Try registering for an event. Exit the demo to reset your changes.'}]
 }
 const events=[
  ['code','Code Challenge','Technical','Lab 1',20,'09:30','11:00'],
  ['quiz','Campus Quiz','Non-Technical','Seminar Hall',20,'13:15','14:30'],
  ['hoops','Basketball 3×3','Sports','Basketball Court',21,'10:00','11:30',true],
  ['music','Solo Vocals','Culturals','Main Stage',21,'15:45','17:00']
 ].map(([id,name,category,venue,day,start,end,team])=>({
  id,name,category,venue,team,registrationOpen:true,description:'Demo event · No real booking will be made.',
  startsAt:`2027-02-${day}T${start}:00+05:30`,endsAt:`2027-02-${day}T${end}:00+05:30`
 }))
 const registrations=['code','music'].map(eventId=>({eventId,status:'confirmed'}))
 return async function request(path,body,method){
  switch(path){
   case '/me':
    if(method==='PUT')Object.assign(student,body)
    return student
   case '/events':return events
   case '/me/registrations':return registrations
   case '/passes':return passes
   case '/preview':
    student.pass=preview(body.tier)
    return
   case '/teams':
    if(body.code&&body.code.toUpperCase()!=='DEMO27')throw Object.assign(Error('Team code'),{status:422})
    student.teams.push({id:'demo-team',eventId:body.eventId,name:body.name||'Campus Crew',code:'DEMO27'})
    return
   case '/registrations':
    registrations.push({eventId:body.eventId,status:'confirmed'})
    return
   case '/auth/logout':return
   default:throw Error('Unavailable in demo mode')
  }
 }
}
