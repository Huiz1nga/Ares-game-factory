// Compile an authored scene to one reviewed, portable file. Compilation does not execute the scene.
import {fileURLToPath,pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {hash,read,safeFile} from './content.mjs'
import {validateRecipe,stamp,configure,variants} from '../kits/compose.mjs'
export const skill=fileURLToPath(new URL('..',import.meta.url))
const load=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')
export function screen(s) {
  const rules=[
    [/<(?:iframe|frame|link|embed|object|base|form|a|video|source)\b|<meta[^>]+http-equiv/i,'external/resettable document elements'],
    [/\b(?:fetch|eval|open|import|require|sendBeacon|postMessage|Function)\s*\(|\b(?:XMLHttpRequest|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|serviceWorker|Worker|SharedWorker)\b|document\.cookie|(?:window|document|parent|self)\.location\b/i,'network, storage, dynamic execution or navigation'],
    [/<(?:script|img|audio)\b[^>]*\ssrc\s*=|<[^>]*\son[a-z]+\s*=|(?:^|[^\w])@import\s|url\s*\(\s*['"]?(?!data:)[a-z]+:/i,'external source or inline handler'],
  ]
  return rules.filter(([re])=>re.test(s)).map(([,reason])=>reason)
}
export function compile(work, values={},base=skill){
 const root=path.resolve(work)
 assert(!fs.lstatSync(root).isSymbolicLink(),'work symlink')
 const r=validateRecipe(read(safeFile(root,'recipe.json')))
 const scene=load(safeFile(root,'scene.html'))
 assert(Buffer.byteLength(scene)<2*1024*1024,'scene too large')
 const flags=screen(scene)
 assert(!flags.length,'Review source before compiling: '+flags.join(', '))
 // Version the actual rules. Never let a new component silently change a previously reviewed build.
 const schema1=r.schema==='zc-craft/1'&&fs.existsSync(path.join(base,'kits/v1'))
 const runtime=load(safeFile(base,'kits/runtime.js')),kit=load(safeFile(base,(schema1?'kits/v1/':'kits/')+r.kit+'.js'))
 const modules=[['sound','audio'],['score','score'],['tap','tap']]
 const mix=modules.reduce((js,[call,file])=>scene.includes('ZC.'+call+'(')
    ?js.trim()+'\n'+load(safeFile(base,'kits/'+file+'.js')):js,runtime)
 const html=configure(r,stamp(r,scene,mix,kit),values)
 return {r,html,sha256:hash(html),scene:hash(scene),kitHash:hash(kit),runtime:hash(mix)}
}
export function build(work,patch={},out=path.join(work,'game')){
 const x=compile(work,patch)
 const dir=path.resolve(out)
 if(!fs.existsSync(dir))fs.mkdirSync(dir)
 assert(!fs.lstatSync(dir).isSymbolicLink()&&fs.readdirSync(dir).every(f=>f==='index.html'),'game must be a dedicated directory')
 const dest=path.join(dir,'index.html')
 if(fs.readdirSync(dir).includes('index.html'))assert(fs.lstatSync(dest).isFile()&&fs.statSync(dest).nlink===1,'linked file')
 fs.writeFileSync(dest,x.html)
 return x
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [command,folder='.',file,output]=process.argv.slice(2)
 if(command==='make'||command==='compare'){
   const patch=file?read(file):{}
   const result=command==='make'?build(folder,patch,output):compile(folder,patch)
   if(command==='compare')assert.equal(hash(fs.readFileSync(safeFile(output||path.join(folder,'game'),'index.html'))),result.sha256,'generated file differs')
   const {html,r,...meta}=result
   console.log(JSON.stringify({slug:r.slug,kit:r.kit,bytes:Buffer.byteLength(html),...meta,variants:variants(r)}))
 }else throw Error('craft.mjs make|compare FOLDER [PATCH.json] [OUTPUT]')
}
