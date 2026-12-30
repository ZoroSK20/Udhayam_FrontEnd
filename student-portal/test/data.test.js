import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog,confirmed,normalizeEvent,summary,escape} from '../src/data.js'

const event={id:'e',name:'Event',category:'Sports',venue:'Hall',startsAt:'2030-02-01T04:05:00Z'}
test('converts offsets to India time and retains minutes, including overnight finishes',()=>{
 const row=normalizeEvent({...event,startsAt:'2030-02-01T18:20:00Z',endsAt:'2030-02-01T19:05:00Z'})
 assert.equal(row.day,'2030-02-01')
 assert.equal(row.minute,23*60+50)
 assert.equal(row.time,'23:50 – 2 Feb 2030 00:35')
 assert.equal(normalizeEvent({...event,startsAt:'2030-02-01T09:35:00+05:30'}).time,'09:35')
})
test('rejects ambiguous dates, reversed durations, negative prices and duplicate IDs',()=>{
 for(const startsAt of ['2030-02-01T04:05','2030-02-30T04:05:00Z','bad'])assert.throws(()=>normalizeEvent({...event,startsAt}))
 assert.throws(()=>normalizeEvent({...event,endsAt:event.startsAt}))
 assert.throws(()=>normalizeEvent({...event,feePaise:-1}))
 assert.throws(()=>catalog([event,event]))
})
test('only confirmed IDs survive, sorted by the latest catalogue times and deduplicated',()=>{
 const events=catalog([event,{...event,id:5,startsAt:'2030-02-02T01:00Z'},{...event,id:'other'}])
 const rows=confirmed([{eventId:'5',status:'confirmed'}, {eventId:'e',status:'confirmed',event:{...event,startsAt:'2030-01-01T00:00Z'}},
  {eventId:'e',status:'confirmed'},{eventId:'other',status:'pending'},{eventId:'gone',status:'cancelled'}],events)
 assert.deepEqual(rows.map(row=>row.id),['e','5'])
 assert.equal(rows[0].time,'09:35')
 assert.equal(summary(rows),'2 registered events across 2 days')
 assert.deepEqual(confirmed([],events),[])
})
test('private confirmed events need a matching inline record',()=>{
 const registration={eventId:'e',status:'confirmed'}
 assert.equal(confirmed([{...registration,event}],[])[0].id,'e')
 assert.throws(()=>confirmed([registration],[]))
 assert.throws(()=>confirmed([{...registration,event:{...event,id:42}}],[]))
})
test('API text cannot inject markup',()=>{
 assert.equal(escape('<b id="&">'), '&lt;b id=&quot;&amp;&quot;&gt;')
})

import {overlaps} from '../src/data.js'
test('same and partially overlapping times clash, adjacent events and different days do not',()=>{
 const first={start:540,end:570}
 assert.ok(overlaps(first,first))
 assert.ok(overlaps(first,{start:550,end:590}))
 assert.ok(overlaps(first,{start:530,end:600}))
 assert.ok(!overlaps(first,{start:570,end:600}))
 assert.ok(!overlaps(first,{start:1980,end:2010}))
})
