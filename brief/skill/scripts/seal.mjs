// Copy only the approved single document and its public parameters to a fresh release folder.
// Private intake, plan, recordings, source, decisions and notes stay with the producer.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {compile} from './craft.mjs'
import {verifySuite} from './suite.mjs'
import {hash,read,write,safeFile,fileHash} from './content.mjs'
import {configure,variants} from '../kits/compose.mjs'

export function seal(work,take,review,dest){
 const out=path.resolve(dest)
 assert(!fs.existsSync(out),'do not overwrite a previous approved release')
 const report=verifySuite(work,take,review),x=compile(work)
 const releases=report.results.map(({patch,sha256})=>{
   assert(hash(configure(x.r,x.html,patch))===sha256,'unreviewed configuration')
   return {settings:patch,sha256}
 })
 const manifest={schema:'zc-edition/1',recipe:x.r,releases}
 assert(releases.length===variants(x.r).length&&releases[0].sha256===x.sha256)
 fs.mkdirSync(out,{recursive:true})
 fs.writeFileSync(path.join(out,'index.html'),x.html)
 write(path.join(out,'manifest.json'),manifest)
 const current=checkEdition(out)
 return {slug:current.recipe.slug,sha256:x.sha256,reviewKey:report.suiteKey,decisionHash:report.decisionHash}
}
export function checkEdition(dir){
 const manifest=read(safeFile(dir,'manifest.json')),file=safeFile(dir,'index.html')
 assert(manifest.schema==='zc-edition/1'&&manifest.releases.length>=2)
 const doc=fs.readFileSync(file,'utf8')
 assert.equal(fileHash(file),manifest.releases[0].sha256)
 const combos=new Set(variants(manifest.recipe).map(x=>JSON.stringify(x)))
 for(const {settings,sha256} of manifest.releases){
   assert(combos.delete(JSON.stringify(settings)),'unexpected or repeated settings')
   assert.equal(hash(configure(manifest.recipe,doc,settings)),sha256,'released variant differs')
 }
 assert(!combos.size,'missing variant')
 return manifest
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [command,work,take,review,dest]=process.argv.slice(2)
 if(command==='seal'&&dest)console.log(JSON.stringify(seal(work,take,review,dest)))
 else if(command==='check'&&work)console.log('Edition OK',checkEdition(work).recipe.slug)
 else throw Error('seal.mjs seal WORK VERIFIED_TAKE REVIEW FRESH_OUTPUT | check EDITION')
}
