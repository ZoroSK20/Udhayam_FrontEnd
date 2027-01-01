import {readdirSync,readFileSync,statSync,unlinkSync} from 'node:fs'
import {basename,join} from 'node:path'
import {passTiers} from '../src/artwork.js'

// The inert templates include every pass and header image without preloading them.
const markup=readFileSync('dist/index.html','utf8')
for(const tier of passTiers){
 if(!markup.includes(`id="design-${tier}"`))throw Error(`Missing ticket design: ${tier}`)
}
const assets=new Set()
function collectReferences(text,pattern){
 for(const [,url] of text.matchAll(pattern)){
  assets.add(new URL(url,'https://localhost').pathname.slice(1))
 }
}
collectReferences(markup,/\b(?:src|href)=["'](\/(?!\/)[^"']+)["']/g)

// Count the deployable files, excluding Finder metadata copied from public/.
let bytes=0
let files=0
for(const name of readdirSync('dist',{recursive:true})){
 const path=join('dist',name)
 const file=statSync(path)
 if(!file.isFile())continue
 if(basename(name)==='.DS_Store'){
  unlinkSync(path)
  continue
 }
 if(name.endsWith('.css')){
  collectReferences(readFileSync(path,'utf8'),/url\(["']?(\/(?!\/)[^"')]+)["']?\)/g)
 }
 bytes+=file.size
 files++
}
for(const asset of assets){
 const file=statSync(join('dist',asset),{throwIfNoEntry:false})
 if(!file?.isFile()||!file.size)throw Error(`Missing or empty production asset: /${asset}`)
}
console.log(`Verified ${assets.size} linked assets`)
console.log(`Production site: ${files} files, ${bytes} bytes (${(bytes/1_000_000).toFixed(6)} MB)`)
