// All products, no question bank. The randomization below only selects checks,
// never classification. Source prose and screenshots are never written.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {calibrate} from './index.mjs'
import {references} from './sources.mjs'
import {matches} from '../semantics/extract.mjs'

const file=name=>new URL(name,import.meta.url)
const load=name=>JSON.parse(readFileSync(file(name),'utf8').replace(/^\uFEFF/,''))
const save=(name,v)=>writeFileSync(file(name),JSON.stringify(v,null,2)+'\n',{flag:'wx'})
const sha=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
const seed='zc-independent-context-F-20261215-v1'
const plus=(a,k)=>{a[k]=(a[k]||0)+1}
const count=()=>({n:0,keep:0,ask:0,reject:0,newAsk:0,newReject:0,priorAsk:0})
function add(out,decision,prior){
  out.n++
  out[decision]++
  if(prior==='confirm') out.priorAsk++
  if(prior==='pass'&&decision==='ask') out.newAsk++
  if(prior==='pass'&&decision==='reject') out.newReject++
}
function capture(){
  const slots=[0,1,2].map(()=>({all:count(),first:count(),codes:{},lastOptionLost:0}))
  const affected=new Set(),rows=[],cells={},source=[]
  for(const record of records){
    const {available}=byId.get(record.id)
    for(const [i,group] of available.entries()){
      const s=slots[i]
      let left=group.length
      for(const [j,v] of group.entries()){
        const {decision,code}=calibrate(record,i,v,group)
        const prior=v.proof.decision
        assert.ok(prior!=='confirm'||decision!=='keep')
        assert.ok(v.look!=='spectrum'||code==='unchanged'||code==='prior-confirm')
        add(s.all,decision,prior)
        if(!j)add(s.first,decision,prior)
        add(s.codes[code]??=count(),decision,prior)
        if(decision==='reject')left--
        if(decision==='reject'||decision==='ask'&&prior==='pass')affected.add(record.id)
        const key=sha([seed,record.id,i,v.key])
        source.push([key,prior,decision,code,sha(v)])
        const touched=code!=='unchanged'&&!code.startsWith('prior-')
        const effect=i===1&&['tech','ocean','noir'].includes(v.look)
        let cell
        if(touched&&!effect)cell='all-challenges'
        else if(effect)cell=v.look+'-'+(touched?prior:'control')
        else if(i===0&&['survive','quest','aim','duel','story','fly','settle'].includes(v.engine)&&prior==='pass')cell='play-control'
        if(cell)(cells[cell]??=[]).push({key,id:record.id,slot:i,option:v.key,decision,code,prior,first:j===0,cell})
      }
      if(group.length&&!left)s.lastOptionLost++
    }
  }
  for(const [cell,list] of Object.entries(cells)){
    list.sort((a,b)=>a.key.localeCompare(b.key,'en'))
    const n=cell==='all-challenges'?list.length:cell==='play-control'?10:cell.endsWith('pass')?12:cell.endsWith('confirm')?5:3
    rows.push(...list.slice(0,n))
  }
  rows.sort((a,b)=>sha(a.key).localeCompare(sha(b.key),'en'))
  rows.forEach((v,i)=>v.ticket='F'+String(i+1).padStart(3,'0'))
  return {rows,stats:{seed,total:source.length,affected:affected.size,slots,frame:sha(source),sample:sha(rows),
    terms:sha(['index.mjs','context.mjs','signals.mjs','binding.mjs','sources.mjs'].map(f=>readFileSync(file(f),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n'))),
    sampled:rows.length,cells:Object.fromEntries(Object.entries(cells).map(([k,a])=>[k,[a.length,rows.filter(x=>x.cell===k).length]]))}}
}
const cache='../../.local/context-check/sample.json'
function summary(row){
  const r=records.find(x=>x.id===row.id)
  const art=row.slot===1
  const tags=[r.genre,...(art?r.art:r.play)||[]].join('/')
  const cues=references.get(r.steamId)?.[3].map(x=>x[0]).join('/')||''
  const path='../../.local/semantics/english-'+r.steamId+'.json'
  const item=r.steamId&&existsSync(file(path))?load(path):null
  const ok=item&&matches(r,item)&&sha([item.name,item.summary,item.description].join('\n'))===item.digest
  const terms={
    fixed:/stationary|without leaving|from your seat|immobile|unable to move/i,
    control:/control tower|air traffic control|atc simulation|sequencing departures|spacing arrivals/i,
    pilot:/you pilot|fly your own|you fly|you can fly/i,
    track:/tab.target|auto.aim|lock.on|manual aim/i,
    colony:/petri dish|single cell|colon(y|ies) of cells/i,
    training:/train|recruit|party members|companions|player growth/i,
    progress:/account|profile|rank|level|achievements/i,
    deck:/card|deck|hand|draw/i,
    novel:/story|dialogue|novel|narrative/i,
    branch:/choices?|decisions?|paths?|consequences|multiple endings|routes?/i,
    linear:/no choices?|linear story|no branching/i,
    tapping:/every tap|every keystroke|each click/i,
    light:/neon|circuitry|glowing|holographic|scanlines/i,
    urban:/night|rain|streetlights?|wet streets/i,
    water:/ripples?|underwater|diving|bubbles|submerg|sea floor/i,
    ship:/voyage|naval|sailing|boats?|submarine|sea battle/i
  }
  const groups=Object.entries(terms).filter(([,re])=>ok&&re.test(item.summary)).map(([k])=>k)
  const text=(r.summary||'').replace(/《[^》]*》/g,'□').replace(r.title,'□').replace(r.en,'□')
  return [row.ticket,row.option,tags,text,cues,groups.join('/')].join('|')
}
const command=process.argv[2]
if(command==='--freeze'){
  const {rows,stats}=capture()
  save(cache,rows)
  save('distribution.json',stats)
  console.log(stats.sampled,stats.cells,stats.total)
}else if(command==='--view'){
  const rows=load(cache)
  assert.equal(sha(rows),load('distribution.json').sample)
  for (const row of rows.slice(Number(process.argv[3]||0),Number(process.argv[4]||rows.length)))console.log(summary(row))
}else{
  const {rows,stats}=capture()
  assert.deepEqual(stats,load('distribution.json'),'Current shared product differs from frozen calibration snapshot')
  assert.deepEqual(rows,load(cache))
  console.log('verified',stats.total,stats.sampled,stats.frame)
}
