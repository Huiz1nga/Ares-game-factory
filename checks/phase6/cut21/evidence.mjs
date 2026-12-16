// Freeze checked artifacts from the current working run. Default is read-only.
import {mkdirSync,existsSync,readFileSync as read,writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,join} from 'node:path'
import assert from 'node:assert/strict'
const proof='docs/pm/evidence/round21',tmp='.local/p21/',desk='.local/weave/review21/'
const digest=s=>createHash('sha256').update(s).digest('hex'),install=process.argv.includes('--install')
let n=0
function keep(f,body){
  const dest=join(proof,f)
  if(install&&!existsSync(dest)){mkdirSync(dirname(dest),{recursive:true});write(dest,body,{flag:'wx'})}
  assert.equal(digest(read(dest)),digest(body),f)
  n++
}
const files={
 'kit-proof':'kit-proof-c/result','single-proof':'single-proof-c/result','archive':'../weave/archives/21b/receipt',
 'first-hands':'hands-c/summary','screen-first':'screen100/report','screen100':'screen-c/report',
 'rewind':'rewind/report','door':'final-door/report','demo':'demo-c/report','club':'club-c/club',
 'show':'dist-c/show-proof','trailer':'trailer-c/report','holds':'holds-c/report',
 'surface-kit':'surface-c/receipt','surface-web':'surface-web-c/receipt',
 'cuts-kit':'kit-c/report','cuts-web':'web-c/report','friction-kit':'fric-c/report','friction-web':'fric-web-c/report',
 'invitations-web':'inv-web-c/invitations','invitations-kit':'inv-c/invitations',
 'kit-final':'tour-kit-c/audit','show-final':'tour-show-c/audit','web-final':'tour-web-c/audit',
 'board':'../weave/review21/receipt','board-ui':'../weave/review21/evidence/verified','openings':'../weave/review21/all-openings'
}
const shots={
 'opening-wide':'demo-c/desktop','opening-phone':'demo-c/index-traverse','opening-narrow':'demo-c/index-workshop',
 'mountain-compare':'demo-c/compare-traverse','survive-ready':'demo-c/ready-survive',
 'shop-cut':'kit-c/workshop-cut','shop-compare':'kit-c/workshop-different','dash-compare':'kit-c/survive-different',
 'shop-arrived':'fric-c/shop-arrived','shop-done':'fric-c/shop-done','shop-next':'fric-c/shop-next',
 'clip-110-tools':'fric-c/clip-110-tools','clip-111-mine':'fric-c/clip-111-watch','clip-112-mine':'fric-c/clip-112-watch',
 'hold-start':'holds-c/before-0','hold-finish':'holds-c/after-0',
 'menu-desktop':'tour-kit-c/clip-111-menu-1366','menu-phone':'tour-kit-c/clip-112-menu-390','menu-narrow':'tour-kit-c/clip-110-menu-320',
 'cover':'final-door/guide-1366','cover-phone':'final-door/guide-390','list':'final-door/select-390',
 'board-first':'../weave/review21/evidence/1366-intro','board-mobile':'../weave/review21/evidence/390-intro'
}
for(const [key,path] of Object.entries(files))keep(key+'.json',read(join(tmp,path+'.json')))
for(const [key,path] of Object.entries(shots))keep(key+'.jpg',read(join(tmp,path+'.jpg')))
const board=JSON.parse(read(join(desk,'receipt.json'),'utf8'))
for(const {code,dir,run,summary} of board.stats){
  assert.match(run,/^\d{17}$/)
  const base=join('.local/weave',dir,run)
  assert(read(tmp+code+'-c.log','utf8').includes(run))
  keep('retested/'+code+'.json',read(join(base,'summary.json')))
  keep('retested/'+code+'.jsonl',read(join(base,'runs.jsonl')))
}
const suites=['unit-core','unit-fusion','unit-feed','unit-closure'].map(name=>{
  const log=read(tmp+name+'.log','utf8')
  const count=k=>Number(log.match(new RegExp('^ℹ '+k+' (\\d+)','m'))?.[1])
  const x={name,tests:count('tests'),passed:count('pass'),failed:count('fail'),skipped:count('skipped'),cancelled:count('cancelled'),hash:digest(log)}
  assert(x.tests>0&&x.tests===x.passed&&!x.failed&&!x.cancelled&&!x.skipped,name)
  return x
})
keep('automated.json',JSON.stringify({human:false,suites,total:suites.reduce((v,x)=>v+x.tests,0)},null,2)+'\n')
console.log(n,'receipts and selected screenshots')
