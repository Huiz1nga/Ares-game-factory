import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const file=f=>new URL(f,import.meta.url)
const text=f=>fs.readFileSync(file(f),'utf8')
const rows=text('corpus.txt').trimEnd().split(/\r?\n/).map(s=>s.split('|'))
const hashes=Object.fromEntries(['corpus.txt','PRIOR.md','lock.mjs'].map(f=>[f,createHash('sha256').update(text(f)).digest('hex')]))
assert.equal(rows.length,120)
assert.equal(new Set(rows.map(r=>r[0])).size,120)
assert.ok(rows.every(x=>x.length===4))
for(const i of [0,25,60])assert.equal(new Set(rows.slice(i,i+25).map(x=>x[1].split('.')[0])).size,25)
const stamp=file('locked.json')
if(process.argv.includes('--lock'))fs.writeFileSync(stamp,JSON.stringify({createdUTC:new Date().toISOString(),hashes,counts:[60,60]},null,2)+'\n',{flag:'wx'})
export const frozen=JSON.parse(text('locked.json'))
assert.deepEqual(hashes,frozen.hashes)
export const corpus=rows.map(([text,want,meaning,condition],i)=>({n:i+1,text,want,meaning,condition,kind:i<60?'口语':'限制'}))
