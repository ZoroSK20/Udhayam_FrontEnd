import test from 'node:test'
import assert from 'node:assert/strict'
import {schedulePdf} from '../src/schedule-pdf.js'

test('multi-page schedule export preserves binary data and PDF byte offsets',async()=>{
 const image=new Blob([new Uint8Array([255,216,0,255,217])])
 const pdf=schedulePdf([image,image,image],1190,1684)
 assert.equal(pdf.type,'application/pdf')
 const bytes=Buffer.from(await pdf.arrayBuffer()).toString('latin1')
 assert.equal(bytes.match(/\/Type \/Page /g).length,3)
 assert.equal(bytes.match(/\/Length 5 >>\nstream\n\xff\xd8\x00\xff\xd9/g).length,3)
 const start=Number(bytes.match(/startxref\n(\d+)\n%%EOF/)[1])
 const lines=bytes.slice(start).split('\n')
 assert.deepEqual(lines.slice(0,2),['xref','0 10'])
 for(let id=1;id<10;id++){
  const offset=Number(lines[id+2].slice(0,10))
  assert.ok(bytes.startsWith(id+' 0 obj\n',offset))
 }
})
