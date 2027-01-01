import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {accountPass,artwork,passName,passTier} from '../src/artwork.js'

test('both API keys select the correct PDF artwork and preserve the stub',()=>{
 for(const [color,design] of [['red','heroic'],['black','gold'],['white','silver']]){
  assert.equal(passTier(design),color)
  assert.equal(passName(color).toLowerCase(),design+' pass')
  const src='/_image?href=/src/assets/passes/'+design+'.png&f=webp'
  const preview=artwork(design,src)
  assert.equal(preview,artwork(color,src))
  assert.ok(preview.includes('src="'+src.replace('&','&amp;')+'"'))
  assert.ok(preview.includes('class="admission '+design+'"'))
  assert.match(preview,/<span class="qrSlot"><\/span>/)
  assert.doesNotMatch(preview,/canvas/)
  assert.equal(artwork(color,src,true).match(/<canvas/g).length,1)
  const png=readFileSync(new URL('../src/assets/passes/'+design+'.png',import.meta.url))
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[560,192])
 }
 assert.throws(()=>passTier('unknown'))
})

test('each issued pass keeps the exact token from the current account',()=>{
 const first=accountPass({tier:'heroic',status:'active',qrPayload:'test-A/1+12='})
 const second=accountPass({tier:'red',qrPayload:'test-B/1+34='})
 assert.equal(first.tier,second.tier)
 assert.equal(first.qrPayload,'test-A/1+12=')
 assert.equal(second.qrPayload,'test-B/1+34=')
})

test('missing, pending or withdrawn codes cannot be displayed as active',()=>{
 assert.equal(accountPass(null),null)
 for(const qrPayload of [undefined,null,'','  ',42]){
  assert.equal(accountPass({tier:'gold',qrPayload}).qrPayload,null)
 }
 assert.equal(accountPass({tier:'gold',status:'pending',qrPayload:'stale'}).qrPayload,null)
 for(const status of ['revoked','expired','cancelled','unknown']){
  assert.equal(accountPass({tier:'silver',status,qrPayload:'stale'}),null)
 }
})
