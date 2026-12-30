import test from 'node:test'
import assert from 'node:assert/strict'
import {programme,teamLimits} from '../src/local-registration.js'
import {bookingStatus,addBooking} from '../src/booking.js'

const events=programme()
const technical=events.filter(e=>e.category==='Technical')
const nine=technical.filter(e=>e.day==='one'&&e.minute===540)
const quiz=technical.find(e=>e.name==='Quiz Sprint')

test('all 09:00 Technical choices block their peers, including forms opened earlier',()=>{
 assert.equal(nine.length,4)
 for(const first of nine){
  const {rows}=addBooking([],first,'First')
  for(const second of nine){
   const expected=second===first?'registered':'conflict'
   assert.equal(bookingStatus(rows,second).state,expected)
   const attempt=addBooking(rows,second,'Second')
   assert.equal(attempt.state,expected)
   assert.equal(attempt.match.id,first.id)
   assert.deepEqual(attempt.rows.map(r=>r.id),[first.id])
  }
 }
})

test('09:00 and 09:30 occupy separate chronological rows in either booking order',()=>{
 for(const order of [[nine[0],quiz],[quiz,nine[0]]]){
  const first=addBooking([],order[0],'First')
  const second=addBooking(first.rows,order[1],'Second')
  assert.equal(second.state,'added')
  assert.deepEqual(second.rows.map(e=>e.time),['09:00 – 09:30','09:30 – 10:00'])
 }
})

test('check all ordered pairs in the actual two-day catalogue',()=>{
 assert.equal(events.length,26)
 for(const a of events){
  const {rows}=addBooking([],a,'First')
  for(const b of events){
   const result=addBooking(rows,b,'Second')
   const sameSlot=a.day===b.day&&a.minute===b.minute
   assert.equal(result.rows.length,sameSlot?1:2,a.id+' / '+b.id)
  }
 }
})

test('a different category or team cannot bypass partially overlapping times',()=>{
 const first=addBooking([],nine[0],'Team A')
 const other={...quiz,category:'Sports',start:quiz.start-60000}
 assert.equal(addBooking(first.rows,other,'Team B').state,'conflict')
})

test('09:30 on day one and 10:00 on day two are shared across all three categories',()=>{
 for(const [day,minute] of [['one',570],['two',600]]){
  const simultaneous=events.filter(e=>e.day===day&&e.minute===minute)
  assert.deepEqual(new Set(simultaneous.map(e=>e.category)),new Set(['Technical','Non-Technical','Sports']))
  for(const first of simultaneous){
   const {rows}=addBooking([],first,'Student')
   for(const other of simultaneous.filter(e=>e.category!==first.category)){
    assert.equal(bookingStatus(rows,other).state,'conflict')
    const result=addBooking(rows,other,'Student')
    assert.equal(result.state,'conflict')
    assert.deepEqual(result.rows,rows)
   }
  }
 }
})

test('team sizes count the leader and respect each event format',()=>{
 const limits=name=>teamLimits(events.find(e=>e.name===name))
 assert.equal(limits('Quiz Sprint'),null)
 assert.deepEqual(limits('Project Expo'),{min:2,max:4})
 assert.deepEqual(limits('Spot the Bot'),{min:2,max:2})
 assert.deepEqual(limits('Bio Hunt'),{min:3,max:4})
 assert.deepEqual(limits('E-Gaming (Free Fire)'),{min:4,max:4})
 assert.deepEqual(limits('Cricket (Yellow Tennis)'),{min:10,max:10})
 assert.deepEqual(limits('Kho-Kho'),{min:2,max:15})
 for(const e of events){
  if(e.format==='Individual')continue
  const {min,max}=teamLimits(e)
  assert.ok(min>=2&&min<=max&&Number.isSafeInteger(max),e.name)
 }
})
