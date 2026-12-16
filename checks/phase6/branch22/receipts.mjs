// Harvest already completed runs. Repeating never updates or overwrites the observed release.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {digest} from '../../phase5/common.mjs'
import {createHash} from 'node:crypto'
const root=resolve('docs/pm/evidence/round22'),stage=resolve('.local/p22'),desk=resolve('.local/weave/review22')
const grab=f=>JSON.parse(readFileSync(f,'utf8'))
const sha=b=>createHash('sha256').update(b).digest('hex')
const files=[]
const checking=!process.argv.includes('--archive')
function save(name,src){
  const dest=resolve(root,name),buf=readFileSync(src)
  if(name.endsWith('.json')||name.endsWith('.jsonl')){
    const text=buf.toString()
    assert(!/C:[\\/]+Users[\\/]/i.test(text),'local path in '+name)
  }
  if(!checking&&!existsSync(dest)){
    mkdirSync(dirname(dest),{recursive:true})
    writeFileSync(dest,buf,{flag:'wx'})
  }
  assert.equal(sha(readFileSync(dest)),sha(buf),name+' has drifted')
  files.push({name,sha:sha(buf),bytes:buf.length})
}
const board=grab(desk+'/receipt.json')
assert.equal(board.stats.length,4)
for(const {code,dir,run,recordDigest,summary} of board.stats){
  const stamp=readFileSync(stage+'/'+code+'.txt','utf8').trim()
  assert.equal(run,stamp);assert(/^[0-9]{17}$/.test(run))
  const folder='.local/weave/'+dir+'/'+run
  const rec=grab(folder+'/summary.json')
  assert.equal(rec.recordDigest,recordDigest)
  const raw=readFileSync(folder+'/runs.jsonl','utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x))
  assert.equal(raw.length,summary.total)
  assert.equal(digest(raw),recordDigest)
  save(code+'.json',folder+'/summary.json')
  save(code+'.jsonl',folder+'/runs.jsonl')
}
for(const [name,from] of Object.entries({
 'board':'receipt','board-ui':'evidence/verified','openings':'all-openings'
}))save(name+'.json',desk+'/'+from+'.json')
save('archive.json','.local/weave/archives/22/receipt.json')
const reports={
 'surface-kit':'surface-b/receipt','surface-web':'surface-web/receipt',
 'invitations-kit':'inv-b/invitations','invitations-web':'inv-web/invitations',
 'show':'dist-b/show-proof','kit-proof':'kit-proof/result','single-proof':'single-proof/result',
 'web-final':'tour-web-c/audit','kit-final':'tour-kit-b/audit','show-final':'tour-show-b/audit',
 'first-hands':'hands/summary','codec-final':'reopen-100/receipts','screen100':'check-100/report',
 'delivery-check':'door-final/report','guides':'guides-a/report',
 'cuts-kit':'kit-b/report','cuts-web':'web-final/report','trailer':'films-final/report','club':'room-final/club',
 'demo':'demo-final/report','discovery-web':'pass-final/report','discovery-kit':'pass-b/report',
 'friction-web':'friction-web/report','friction-kit':'friction-kit/report',
 'mountain':'alpine-b/edition','mountain-previews':'alpine-b/preview/report','mountain-handoff':'alpine-b/test-all/report',
 'mountain-controls':'alpine-b/contrast/report','mountain-pace':'alpine-b/pace'
}
for(const [name,from]of Object.entries(reports))save(name+'.json',stage+'/'+from+'.json')
const screens={
 'entry':'door-final/guide-1366','phone':'door-final/guide-390','small':'door-final/guide-320',
 'challenges':'door-final/select-390','room':'demo-final/desktop','rewind':'kit-b/traverse-rewind',
 'supply':'kit-b/traverse-different','dodge':'kit-b/survive-different','orders':'kit-b/workshop-different',
 'choice':'pass-b/before-selected','received':'pass-b/received-selected','finished':'pass-b/complete',
 'handling':'guides-a/kit-console-metroid-dread-offer','narrow-control':'guides-a/web-console-metroid-dread-offer',
 'alpine':'alpine-b/preview/show-1440-ski','alpine-mobile':'alpine-b/preview/show-390-bike',
 'blue-eight':'alpine-b/test-all/author-won','friend':'alpine-b/test-all/ski-arrived',
 'edit':'alpine-b/contrast/one-edit','wide':'alpine-b/contrast/sightseeing','no-steer':'alpine-b/contrast/unguided',
 'steer':'alpine-b/contrast/one-key','touch':'alpine-b/contrast/one-touch',
 ...Object.fromEntries(['ski','board','bike','wing'].map(k=>[k,'alpine-b/test-all/'+k+'-riding']))
}
for(const [name,from]of Object.entries(screens))save('screens/'+name+'.jpg',stage+'/'+from+'.jpg')
const index=resolve(root,'receipts.json')
if(!checking&&!existsSync(index))writeFileSync(index,JSON.stringify(files,null,2)+'\n',{flag:'wx'})
assert.deepEqual(grab(index),files)
console.log(files.length,'receipts and screenshots verified')
