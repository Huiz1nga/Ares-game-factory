// Import completed, quota-only, text-only reviews from a separate working folder.
// Never execute an answer. Never expand local access or submit material from this importer.
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {normalize,parse,hash} from './normalize.mjs'
const root=new URL('./',import.meta.url),work=new URL('../../.local/antigravity-neon/desk/',root)
const read=f=>readFileSync(f,'utf8')
const groups=JSON.parse(read(new URL('groups.json',root)))
const pack=new URL('reviews/',root)
mkdirSync(pack,{recursive:true})
for(const g of groups){
 const attempts=[g.id+'-r3',g.id+'-r2',g.id]
 const picked=attempts.find(k=>existsSync(new URL(k+'/receipt.json',work)))
 if(!picked){console.log('PENDING',g.id);continue}
 const from=new URL(picked+'/',work)
 const a=n=>read(new URL(n,from))
 const receipt=JSON.parse(a('receipt.json')),policy=JSON.parse(a('quota.json'))
 const raw=a('answer.txt'),task=a('prompt.txt')
 const response=parse(raw)
 assert.equal(receipt.task,picked)
 const wire=normalize(g,response,receipt,policy)
 const out={...wire,receipt:{job:picked,model:receipt.actual,credits:receipt.credits,permission:receipt.mode,toolCount:0,seconds:receipt.duration,status:receipt.status,requestHash:hash(task),answerHash:hash(raw)}}
 const target=new URL(g.id+'.json',pack)
 const text=JSON.stringify(out,null,2)+'\n'
 if(existsSync(target))assert.equal(read(target),text,'already reviewed output changed')
 else writeFileSync(target,text,{flag:'wx'})
 console.log('CHECKED',g.id,wire.items.length,wire.parts.length,'gaps',wire.items.filter(o=>!o.use).length)
}
