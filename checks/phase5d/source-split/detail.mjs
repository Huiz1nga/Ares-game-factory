import {sha} from './snapshot.mjs'
import {indices,roles,grade,tag,count,ordered} from './counts.mjs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const ref=row=>sha(row.id).slice(0,16)
const idSet=rows=>new Map(rows.map(r=>[ref(r),r]))
export async function detail(run,m){
  const here=p=>import(pathToFileURL(join(run.folder,'on',p)).href)
  const {questionsFor}=await here('fusion/questions/index.mjs')
  const {facts}=await here('library/semantics/facts.mjs')
  const {full,reduced}=run
  const {traces}=m
  const old=idSet(reduced.api.profiles),current=idSet(full.api.profiles)
  const gained=traces.filter(x=>x.gain)
  const selected=new Map()
  const wordCount=[],langs=[],marked=[],displaced=[]
  const gapToConfirm=traces.filter(t=>!t.old&&t.now?.[1]==='confirm')
  const short=x=>x.point[2]<=4
  const thin=x=>x.point[3]===1
  const shortOrThin=x=>short(x)||thin(x)
  // A row can have documentary evidence from other sources in the control.
  // Do not interpret that control as a complete English-only catalogue.
  for(const [id,row] of current){
    const record=full.byId.get(row.id)
    const source=facts.get(record.steamId)
    for(const i of [0,2]){
      const clean=old.get(id).available[i]
      const locale=full.localized(record)[roles[i]]
      for(const v of clean){
        const l=v.store?.lang||v.store?.locale
        assert.notEqual(v.extractor,'localized')
        if(l)langs.push({id,l})
      }
      for(const v of locale){
        const st=v.store
        const [a]=st.evidence
        const words=full.localizedWitness(record,i,v)
        assert.ok(words.every(w=>w.length<=a.size))
        assert.deepEqual(full.localizedWitness(record,i,{...v,store:{...st,digest:'_'}}),[])
        assert.deepEqual(full.localizedWitness(record,i,{...v,store:{...st,evidence:[{...a,at:a.at+1}]}}),[])
        wordCount.push({sameDigest:st.digest===source?.hash,words:words.length,hasOther:!!source})
      }
    }
  }
  for(const d of [...traces].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
    const i=roles.indexOf(d.role)
    const o=old.get(d.id).available[i],v=current.get(d.id).available[i]
    if(d.old?.[1]===d.now?.[1]&&d.old[0]!==d.now[0]){
      displaced.push({id:d.id,role:d.role,before:d.old[0],after:d.now[0],
        oldDecisions:o.map(x=>[x.key,x.proof.decision,x.priority]),
        newDecisions:v.map(x=>[x.key,x.proof.decision,x.priority]),
        previousPrompt:reduced.api.question(old.get(d.id),i)?.choices.map(c=>c.value)??[],
        currentPrompt:full.api.question(current.get(d.id),i)?.choices.map(c=>c.value)??[]})
    }
    if(!d.gain)continue
    const family=d.role+'.'+d.family
    const sample={id:d.id,role:d.role,previous:d.old?.[0]??null,key:d.now[0],rule:d.now[2],
      size:d.point[2],wordCount:d.point[3],relation:d.relation,otherPass:d.otherPass}
    if(!selected.has(family))selected.set(family,sample)
    const original=o[0]
    const other=original?.store
    const alt=o.find(x=>x.key===d.now[0])
    marked.push({id:d.id,source:!original?'none':!other?'noStoreLink':other.locale||other.lang||'unmarkedStore',
      same:!!alt,altStore:!!alt?.store,oldConfidence:original?.confidence||'none'})
  }
  // Counter-check "no choices needed" using the actual question constructor.
  // Using all offers may hide a partial first option behind a strong second one.
  const qStates=[],resolvedOnly=[],qDifferences=[]
  for(const row of full.api.profiles){
    const tags=[],firstOnly=[]
    for(const i of indices){
      const slots=[reduced,full].map(api=>{
        const r=api.api.byId.get(row.id),v=api.api.offer(r,i)
        const q=api.api.question(r,i)
        const first=questionsFor(api.byId.get(row.id),i,v?[v]:[])
        if(!q&&first)qDifferences.push({version:api===full?'on':'off',role:roles[i],grade:grade(v)})
        return [q?0:3,first?0:3]
      })
      tags.push(tag(slots[0][0],slots[1][0]))
      firstOnly.push(tag(slots[0][1],slots[1][1]))
    }
    qStates.push(tags)
    resolvedOnly.push(firstOnly)
  }
  const withoutQuestion={byWholeList:ordered(qStates).thresholds[2],byFirstOnly:ordered(resolvedOnly).thresholds[2],
    menuHiddenDespiteFirst:count(qDifferences,x=>[x.version,x.role,x.grade])}
  return {sources:{witnessLength:count(wordCount,x=>x.words),tamperTests:wordCount.length*2,
      generalStoreDigestEqual:wordCount.filter(x=>x.sameDigest).length,withGeneralFacts:wordCount.filter(x=>x.hasOther).length,
      otherMarkedLocalesInControl:count(langs,x=>x.l),priorEvidenceOfGains:count(marked,x=>x.source)},
    gained:{previousConfidence:count(marked,x=>x.oldConfidence),previousIssue:count(gained,x=>x.old?.[4]||'none'),
      previousSameKeyAnywhere:marked.filter(x=>x.same).length,previousSameKeyWithStore:marked.filter(x=>x.altStore).length,
      relation:count(gained,x=>x.relation),words:count(gained,x=>x.point[3]),lengthAtMostFour:gained.filter(short).length,
      oneWord:gained.filter(thin).length,both:gained.filter(t=>short(t)&&thin(t)).length,
      shortOrThin:gained.filter(shortOrThin).length,shortOrThinByFamily:count(gained.filter(shortOrThin),x=>x.family),
      byRole:count(gained,x=>[x.role,x.old?.[3]||'none',x.now[3]])},
    gapToConfirm:gapToConfirm.map(x=>[x.id,x.role,x.now[0],x.now[4]]),displaced,withoutQuestion,
    sample:[...selected.values()]}
}
