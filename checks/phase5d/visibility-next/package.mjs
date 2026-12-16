// Freeze only this batch's selected local evidence, never a product file.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const source=new URL('../../../.local/visibility-next/',import.meta.url)
const [dest,...selected]=process.argv.slice(2)
assert.ok(selected.length===5&&selected.every(n=>/^[a-z0-9-]+$/.test(n)))
assert.match(dest,/^[a-z0-9-]+$/)
const directory=dest==='evidence'?new URL('evidence/',import.meta.url):new URL(dest+'/',source)
if(dest!=='evidence')await mkdir(directory)
const write=async(name,data)=>writeFile(new URL(name,directory),data,{flag:'wx'})
let i=0,sources
for(const [id,key] of Object.entries({comparison:'comparison',default:'comparison',motion:'motion',repeat:'repeat',phone:'phone'})){
 const dir=new URL(selected[i++]+'/',source)
 const info=JSON.parse(await readFile(new URL(key+'.json',dir)))
 if(sources)assert.deepEqual(sources,info.sources)
 sources=info.sources
 if(info.images)info.images=info.images.filter(pic=>id==='comparison'&&!/^extra-.*-full/.test(pic.name))
 for(const {name,sha256} of info.images??info.photos??[]){
   assert.match(name,/^[a-z0-9-]+\.png$/)
   const img=await readFile(new URL(name,dir))
   assert.equal(sha256,createHash('sha256').update(img).digest('hex'))
   await write(name,img)
 }
 await write(id+'.json',JSON.stringify(info,null,2)+'\n')
}
