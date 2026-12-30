import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {programme} from '../src/local-registration.js'

test('each event has unique, self-contained SVG artwork',()=>{
 const events=programme()
 const logos=new Set()
 for(const event of events){
  const svg=readFileSync(new URL(event.logoUrl),'utf8')
  assert.match(svg,/^<svg .*viewBox="0 0 164 154"/,event.name)
  assert.doesNotMatch(svg,/<script|<image|href=/i)
  assert.ok(!logos.has(svg),event.department+' '+event.name)
  logos.add(svg)
 }
 assert.equal(logos.size,26)
})
