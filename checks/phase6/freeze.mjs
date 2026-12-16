// Archive only the production input, never an evaluation sample. This tool has
// no grading or dispatch interface. It can also reconstruct the exact bytes from Git.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {dirname} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=x=>createHash('sha256').update(x).digest('hex')
const candidate='07654ff824115666159279e97c66f7227b94eb5586e38e9107b079a6a36557c1',digest='426bb971cd1d5106568b959b9bca184a43a809d1c47f6648b5d86f08f52f6798'
const src='checks/phase6/paired-runner/public-closure-'+digest.slice(0,16)+'.json'
const proof='docs/pm/evidence/phase6j/',root='.local/frozen-j/product/'
const from=process.argv.indexOf('--git'),git=from>=0?process.argv[from+1]:null
if(from>=0)assert.match(git,/^[a-f0-9]{40}$/)
const json=f=>JSON.parse(readFileSync(f,'utf8'))
const data=git?Buffer.from(readFileSync(proof+'closure.json','utf8').replaceAll('\r\n','\n')):readFileSync(src)
const manifest=JSON.parse(data)
assert.equal(sha(data),digest);assert.equal(manifest.digest,candidate)
assert.equal(Object.keys(manifest.files).length,98)
const endingMap=git?json(proof+'endings.json'):{}
function keep(name,buf){
  const a=Buffer.from(buf)
  if(existsSync(name))assert.equal(sha(readFileSync(name)),sha(a),name)
  else{mkdirSync(dirname(name),{recursive:true});writeFileSync(name,a,{flag:'wx'})}
}
const snapshots=new Map()
for(const [file,{hash,bytes}]of Object.entries(manifest.files)){
  assert.match(file,/^(studio|fusion|production|library)\/[A-Za-z0-9/_.-]+\.mjs$/)
  assert.ok(!file.includes('..')&&!/(?:^|\/)(?:tests?|audit|benchmark|advisor|private|scratch|vault)(?:\/|$)/.test(file),file)
  let raw
  if(git){
    raw=execFileSync('git',['show',git+':'+file],{maxBuffer:12000000})
    if(sha(raw)!==hash){
      const lines=new Set(endingMap[file])
      const normal=raw.toString('utf8').replaceAll('\r\n','\n').split('\n')
      raw=Buffer.from(normal.map((x,i)=>lines.has(i)?x+'\r':x).join('\n'))
    }
  }else{
    raw=readFileSync(file)
    const ends=raw.toString('utf8').split('\n').flatMap((x,j)=>x.endsWith('\r')?[j]:[])
    if(ends.length)endingMap[file]=ends
  }
  assert.equal(sha(raw),hash,file)
  assert.equal(raw.length,bytes)
  snapshots.set(file,raw)
}
for(const [file,buf] of snapshots)keep(root+file,buf)
keep(proof+'closure.json',data)
if(!git)keep(proof+'endings.json',JSON.stringify(endingMap)+'\n')
const {profiles,available}=await import('../../'+root+'studio/forge/all.mjs')
assert.equal(available.length,25)
assert.equal(profiles.length,manifest.pool.count)
assert.equal(sha(JSON.stringify(profiles.map(p=>p.id).sort())),manifest.pool.ids)
console.log('Frozen J',snapshots.size,'files',profiles.length,'titles',available.length,'engines',candidate)
