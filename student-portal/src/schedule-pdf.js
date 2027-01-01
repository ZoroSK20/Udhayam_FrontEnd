// The schedule is already rendered on an opaque canvas. Each A4 page needs
// only one JPEG and a drawing command. No font or image library is required.
export function schedulePdf(images,width,height){
 if(!images.length)throw Error('Empty schedule')
 const parts=[],offsets=[0]
 let bytes=0
 function write(part){
  parts.push(part)
  // All syntax is ASCII. Image data stays binary, including in byte counts.
  bytes+=typeof part==='string'?part.length:part.size
 }
 function object(id,body){
  offsets[id]=bytes
  write(id+' 0 obj\n'+body+'\nendobj\n')
 }
 write('%PDF-1.4\n')
 write(new Blob([new Uint8Array([37,226,227,207,211,10])]))
 object(1,'<< /Type /Catalog /Pages 2 0 R >>')
 const kids=images.map((_,i)=>(4+2*i)+' 0 R').join(' ')
 object(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+kids+'] >>')
 const paint='q 595 0 0 842 0 0 cm /Schedule Do Q\n'
 object(3,'<< /Length '+paint.length+' >>\nstream\n'+paint+'endstream')
 images.forEach((jpeg,i)=>{
  const id=4+2*i
  object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 3 0 R '+
   '/Resources << /XObject << /Schedule '+(id+1)+' 0 R >> >> >>')
  offsets[id+1]=bytes
  write((id+1)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+
   ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.size+' >>\nstream\n')
  write(jpeg)
  write('\nendstream\nendobj\n')
 })
 const xref=bytes
 write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const n of offsets.slice(1))write(String(n).padStart(10,'0')+' 00000 n \n')
 write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
 return new Blob(parts,{type:'application/pdf'})
}
