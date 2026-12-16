// Rebuild the public evaluation source tree. No questions, answers, browser data or keys.
// Git normalizes newlines. Save only runs of CRLF line numbers, verify exact original bytes.
import fs from 'node:fs'
import {posix as path} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const at='docs/pm/evidence/phase5d/', lfMap=at+'source-lines.json'
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const approval=json(at+'approval.json')
const snap=json(at+'candidate-b310d6b4288627c76080c9c903f8ae6fa84d4ed8ff39b7684ebf1103623c5666.json')
const graph={...snap.next}
assert.equal(snap.method,json(at+'method.json').method)
assert.equal(approval.method,snap.method)
assert.equal(approval.candidate,'b310d6b4288627c76080c9c903f8ae6fa84d4ed8ff39b7684ebf1103623c5666')
for(const [rel,digest] of Object.entries(json(at+'method.json').record.scripts)){
  const file=path.join('checks/phase5d/benchmark',rel)
  if(graph[file])assert.equal(graph[file],digest)
  graph[file]=digest
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const record=process.argv[2]==='--note-lines'
const ranges=record?{}:json(lfMap)
const rev=process.argv[2]==='--git'?process.argv[3]:null
if(rev)assert.match(rev,/^[a-f0-9]{7,40}$/)
const output='.local/weave/frozen-i'
const sources=new Map()
for(const [file,want] of Object.entries(graph)){
  assert.match(file,/^(?:studio|production|fusion|library|checks)\/[\w./-]+$/)
  assert(!file.split('/').some(p=>p==='..'||p.startsWith('.')&&p!=='.gitignore'))
  let text=rev?execFileSync('git',['show',rev+':'+file],{encoding:'utf8',maxBuffer:16*1024**2}):fs.readFileSync(file,'utf8')
  if(record){
    const runs=[]
    const lines=text.split('\n')
    for(let i=0;i<lines.length-1;i++)if(lines[i].endsWith('\r')){
      if(runs.at(-1)?.[1]===i-1)runs.at(-1)[1]=i
      else runs.push([i,i])
    }
    if(runs.length)ranges[file]=runs
  }
  const lines=text.replaceAll('\r\n','\n').split('\n')
  for(const [lo,hi] of ranges[file]||[])for(let n=lo;n<=hi;n++)lines[n]+='\r'
  text=lines.join('\n')
  assert.equal(hash(text),want,'Cannot reproduce '+file)
  sources.set(file,text)
}
if(record)fs.writeFileSync(lfMap,JSON.stringify(ranges,null,1)+'\n')
for(const [file,text] of sources){
  const target=path.join(output,file)
  fs.mkdirSync(path.dirname(target),{recursive:true})
  if(fs.existsSync(target))assert.equal(hash(fs.readFileSync(target)),graph[file],'Existing snapshot differs '+file)
  else fs.writeFileSync(target,text,{flag:'wx'})
}
console.log('Public sources match the pre-registered hashes:',sources.size,'including',Object.keys(snap.next).length,'candidate dependencies at',output)
