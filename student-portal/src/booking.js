import {overlaps} from './data.js'

// All categories share one timetable. The ID distinguishes events with the same title.
export function bookingStatus(rows,event){
 const existing=rows.find(row=>row.id===event.id)
 if(existing)return {state:'registered',match:existing}
 const conflict=rows.find(row=>overlaps(row,event))
 return conflict?{state:'conflict',match:conflict}:{state:'available'}
}

// Recheck at the point of confirmation, even if the form was opened earlier.
export function addBooking(rows,event,entry){
 const status=bookingStatus(rows,event)
 if(status.state!=='available')return {...status,rows}
 return {state:'added',rows:[...rows,{...event,entry}].sort((a,b)=>a.start-b.start)}
}
