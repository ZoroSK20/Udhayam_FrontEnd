import test from 'node:test'
import assert from 'node:assert/strict'
import {accountPass} from '../src/artwork.js'
import {canUpgrade,passList,sameOffer,upgradeOptions} from '../src/pass-options.js'

const offers=passList(['heroic','white','gold'].map((tier,id)=>({
 tier,id,name:tier,pricePaise:40000,available:true,upgradePricePaise:10000
})))

test('tier order is independent of prices, colours and catalogue order',()=>{
 for(const [tier,expected] of [['silver',['black','red']],['white',['black','red']],
  ['gold',['red']],['black',['red']],['heroic',[]],['red',[]]]){
  assert.deepEqual(upgradeOptions(tier,offers).map(p=>p.tier),expected)
 }
 assert.deepEqual(offers.map(p=>p.tier),['red','white','black'])
})

test('only active lower passes can begin an upgrade and a pending upgrade keeps its QR',()=>{
 for(const tier of ['silver','gold','heroic']){
  const pass={tier,qrPayload:'active'}
  assert.equal(canUpgrade(accountPass(pass)),tier!=='heroic')
  for(const status of ['expired','pending','revoked'])assert.equal(canUpgrade(accountPass({...pass,status})),false)
  const upgrading=accountPass({...pass,upgradePending:true})
  assert.equal(canUpgrade(upgrading),false)
  assert.equal(upgrading.qrPayload,'active')
 }
 assert.equal(canUpgrade(null),false)
 assert.equal(canUpgrade(accountPass({tier:'silver'})),false)
})

test('hidden, unavailable and invalid quotes are excluded, including explicit null',()=>{
 const target=offers[0]
 for(const upgradePricePaise of [null,-1,'199',1.2,Number.MAX_SAFE_INTEGER+1]){
  assert.deepEqual(upgradeOptions('silver',[{...target,upgradePricePaise}]),[])
 }
 assert.deepEqual(upgradeOptions('silver',[{...target,available:false}]),[])
 for(const upgradePricePaise of [0,undefined,10000]){
  const offer={...target,upgradePricePaise}
  assert.deepEqual(upgradeOptions('silver',[offer]),[offer])
 }
})

test('checkout detects changed quotes, sold out or replaced offers and rejects ambiguous IDs',()=>{
 const reviewed=offers[0]
 assert.ok(sameOffer(reviewed,{...reviewed},true))
 for(const change of [{available:false},{tier:'white'},{id:'new'},{pricePaise:123},{upgradePricePaise:200}]){
  assert.equal(sameOffer(reviewed,{...reviewed,...change},true),false)
 }
 assert.equal(sameOffer(reviewed,undefined,true),false)
 assert.throws(()=>passList([reviewed,{...reviewed,id:0}]))
 assert.throws(()=>passList([{...reviewed,pricePaise:-50}]))
})
