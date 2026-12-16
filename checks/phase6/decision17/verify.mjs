// Recheck a frozen delivery, without a site, network access or reopening browsers.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,readdir,writeFile,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {join,sep} from 'node:path'
import {blind,digest} from '../../phase5/common.mjs'
const d='output/交付/第17轮',v='docs/pm/evidence/round17'
const read=f=>readFile(join(v,f),'utf8')
const json=async f=>JSON.parse((await read(f+'.json')).replace(/^\uFEFF/,''))
const eq=assert.deepEqual
async function hash(path){
  const h=createHash('sha256')
  for await(const chunk of createReadStream(path))h.update(chunk)
  return h.digest('hex')
}
const manual=process.argv.includes('--freeze')
const files=(await readdir(d,{recursive:true,withFileTypes:true})).filter(e=>e.isFile()).map(e=>join(e.parentPath,e.name).slice(d.length+1).split(sep).join('/')).filter(f=>f!=='SHA256SUMS.txt').sort()
assert.ok(files.includes('先看这里.txt')&&files.length>=29)
const table=new Map()
for(const f of files)table.set(f,await hash(join(d,f)))
const check=(f,sha)=>{assert.match(sha,/^[0-9a-f]{64}$/);assert.equal(table.get(f),sha,f)}
async function ui(k){
  const r=await json(k)
  assert.equal(r.humanEvidence,false,k)
  for(const key of ['errors','external','requests','network','faults','problems'])if(key in r)eq(r[key],[],k+' '+key)
  if('pass' in r)assert.equal(r.pass,true,k)
  return r
}
const a=await ui('open-files')
assert.equal(a.files,files.filter(x=>x.endsWith('.html')).length)
for(const w of [390,1366]){
  const set=a.opened.filter(x=>x.width===w)
  eq([...new Set(set.map(x=>x.file))].sort(),files.filter(x=>x.endsWith('.html')))
  for(const x of set){check(x.file,x.sha256);assert(x.controls>0)}
}
const cinema=await ui('cinema'),view=await ui('cinema-ui')
check('造场-这一手你来.html',cinema.sha256);eq(view.sha256,cinema.sha256)
eq(view.runs.length,15);eq(view.friends.length,5)
for(const e of cinema.sources){
  const prefix='实机高光/'+String(e.n).padStart(3,'0')+'-'
  check(files.find(f=>f.startsWith(prefix)&&f.endsWith('.html')),e.game)
  check(files.find(f=>f.startsWith(prefix)&&f.endsWith('.mp4')),e.movie)
  const rows=view.runs.filter(x=>x.n===e.n)
  eq(rows.map(x=>x.w).sort((a,b)=>a-b),[320,390,768,844,1366])
  for(const r of rows)assert(r.post===e.end&&r.opened===e.score&&r.retained&&Math.abs(r.sample[0]-e.time)<.01)
}
for(const x of view.friends)assert(x.received===3&&x.next===7)
const tour=await ui('tour'),show=await ui('showcase'),test=await ui('showcase-check')
check('造场-玩过再决定.html',tour.sha256);check('造场-下一步你来.html',show.sha256)
eq(show.sha256,test.sha256);eq(test.secondTap.length,2);assert(test.secondTap.every(x=>x.before===x.after))
const archive=await json('archive'),kit=await ui('kit')
check(archive.archive,archive.sha256);assert(archive.extractMatch)
eq(archive.files,524);eq(kit.filesBytes,414049183)
eq([kit.clips.length,kit.recipes.length,kit.experiments.length,kit.decisions.length],[100,25,18,29])
eq(new Set(kit.clips.map(c=>c.id)).size,100)
const author=await json('author-kit'),sample=await json('author-sample')
check('研发复现/Zaochang-Author-17.zip',author.zipSha256)
assert(author.tests&&author.files===200&&author.verified===199&&!author.published)
eq(sample.published,false);eq(sample.humanAcceptance,null)
assert(sample.rows.every(r=>r.quality==='author'))
check('研发复现/制作单生成-风铃球场.html',sample.sha256['remix.html'])
check('研发复现/生成的配方.json',sample.sha256['recipe.json'])
for(const [f,count] of [['author-kit-tests.txt',6],['play-tests.txt',81],['authoring-tests.txt',22]]){
  const log=await read(f)
  assert.ok(log.includes('pass '+count)&&log.includes('fail 0'),f)
}
const board=await ui('board'),pages=await ui('openings'),runs=await ui('board-ui')
check('造场-百题实机复审台.html',board.sha256)
assert.equal(board.drawHash,blind().drawHash)
eq([pages.sha256,runs.sha256],[board.sha256,board.sha256]);eq([runs.paths,runs.distinct,pages.checks,pages.captures.length],[1216,710,710,710])
const policy=[]
for(const {code,recordDigest,summary} of board.stats){
  const source=await json(code),list=(await read(code+'.jsonl')).trim().split(/\r?\n/).map(JSON.parse),s=source.summary
  eq(digest(list),recordDigest);eq(recordDigest,source.recordDigest)
  if(code!=='official')eq(source.drawHash,board.drawHash)
  eq([s.errors,s.requests],[0,0])
  eq([s.ready,s.won,s.repeated,s.offline,s.bothChangedPlusPlay],[summary.played,summary.played,summary.played,summary.played,summary.played])
  eq(s.primary,summary.primary)
  policy.push([code,list.length,summary.played,summary.primary,summary.partial,summary.core,summary.swapped,summary.changed])
}
eq(policy,[['as-chosen',100,87,53,18,0,0,0],['lock-a',100,92,65,21,0,17,0],['all-roles',100,100,90,47,5,64,53],['official',25,25,24,17,1,0,0]])
const strict=await ui('strict'),r=strict.result['as-chosen']
eq(r.failures,[])
eq([r.concentration.playable.rule.peak.n,r.concentration.playable.measured.peak.n,r.concentration.threeProofPlayable.rule.peak.n,r.concentration.threeProofPlayable.measured.peak.n],[8,6,7,3])
const trial=await ui('dialogues'),c=await ui('census')
eq(trial.drawHash,board.drawHash);eq(trial.creditForAutomaticMatching,false)
eq([trial.questions,trial.unique,trial.multiStep],[100,367,6])
eq(trial.records.flatMap(x=>x.trials).filter(t=>t.won).length,372)
eq(trial.records.flatMap(x=>x.trials).length,372)
eq(c.fixedDrawHash,board.drawHash);eq(c.size,1019);eq(c.stats,{ready:871,won:871,grounded:529,scoped:169,core:7,editor:1019})
const used=new Set(trial.records.flatMap(t=>t.ids)),other=new Set(c.rows.flatMap(t=>t.ids))
eq([used.size,other.size,used.intersection(other).size],[283,3057,0])
for(const mode of ['web','kit','tour']){
  const t=await ui('decision-'+mode)
  eq(t.drawHash,board.drawHash);eq(t.cases.length,4);eq(t.physicalMobile,false)
  if(mode==='tour')eq(t.sha256,tour.sha256)
  if(mode==='kit'){
    // The gallery-enabled editor inside the zip has different navigation.
    check('造场-离线工作台-第17b轮.html',tour.host)
    const entries=(await read('archive-files.txt')).trimEnd().split(/\r?\n/)
    assert.equal(entries.length,archive.files-1)
    assert.ok(entries.includes(t.sha256+'  editor.html'))
  }
  if(mode==='tour')continue
  eq((await ui('finder-'+mode)).runs.length,3)
  const flow=await ui('relay-'+mode)
  eq(flow.receipts.length,30)
  for(const n of [88,90,91,95,96,97,98,99,100]){
    assert.ok(flow.receipts.find(x=>x.name===n+'-sent'&&x.ticks>0&&x.attached))
    assert.ok(flow.receipts.find(x=>x.name===n+'-removed'&&!x.attached))
  }
  const clicks=await ui('first-click-'+mode)
  eq(clicks.runs.length,12);assert.ok(clicks.runs.every(x=>x.remix===1))
  const log=await read('return-'+mode+'.txt')
  eq(log.match(/^OK .*36 first moves/gm)?.length,3)
}
const sums=files.map(f=>table.get(f)+'  '+f).join('\n')+'\n'
const manifest=join(d,'SHA256SUMS.txt')
if(manual)await writeFile(manifest,sums,{flag:'wx'})
eq(await readFile(manifest,'utf8'),sums)
const final={humanEvidence:false,publicRelease:false,files:files.length,sha256:await hash(manifest),
  html:a.files,entryChecks:a.opened.length,cinemaRuns:view.runs.length,secondRecipients:view.friends.length,
  policy,boardOpenings:pages.checks,standaloneBytes:(await stat(join(d,'造场-这一手你来.html'))).size,
  controls:['files','movie','restored input','two recipients','screens','archive','author kit','fixed draw','residual draw','explicit choices','source return']}
if(manual)await writeFile(join(v,'verified.json'),JSON.stringify(final,null,2)+'\n',{flag:'wx'})
eq(await json('verified'),final)
console.log('Verified',final.files,'delivery files,',a.opened.length,'page checks,',view.runs.length,'movie cases,',pages.checks,'review openings.',final.sha256)
