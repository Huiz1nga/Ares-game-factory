import {indices,roles,labels,count,counts,grade,ordered,tag} from './counts.mjs'
import {sha} from './snapshot.mjs'
import assert from 'node:assert/strict'
const hot=x=>x?.extractor==='localized'
const ref=p=>sha(p.id).slice(0,16)
const signature=x=>x?sha(JSON.stringify(x)):null
const key=x=>x?.key||null
const group=x=>x?.engine||x?.world||x?.feel
function summary(x){
  if(!x)return null
  return [x.key,labels[grade(x)],x.rule,x.confidence,x.proof.issue||null]
}
export function measure({full,reduced}){
  const {api:live}=full,{api:prior}=reduced
  const n=live.profiles.length
  assert.equal(new Set(live.profiles.map(ref)).size,n)
  assert.equal(n,full.records.length)
  const traces=[],deltas=[],checks=[],tags=[],storeDigests=new Map(),linked=new Set()
  for(const row of live.profiles){
    const r=full.byId.get(row.id),previous=prior.byId.get(row.id)
    const raw=full.localized(r)
    assert.deepEqual(reduced.localized(r),{play:[],touch:[]})
    tags.push(indices.map(i=>{
      const base=previous.available[i],next=row.available[i]
      const old=prior.offer(previous,i),item=live.offer(row,i)
      assert.equal(old,base[0]||null)
      assert.equal(item,next[0]||null)
      const x=grade(old),y=grade(item),role=roles[i],id=ref(row)
      const marks=raw[role]||[]
      if(i===1||!marks.length)assert.equal(signature(base),signature(next))
      for(const m of marks){
        const st=m.store
        const words=full.localizedWitness(r,i,m)
        assert.deepEqual(words,m.witness.words)
        assert.deepEqual(full.localizedWitness(r,2-i,m),[])
        assert.equal(st.appid,r.steamId)
        assert.equal(st.locale,'schinese')
        assert.match(st.digest,/^[a-f0-9]{64}$/)
        assert.equal(m.source,'https://store.steampowered.com/app/'+r.steamId+'/?l=schinese')
        const [a]=st.evidence
        assert.ok(st.evidence.length===1&&a.code===m.rule&&Number.isInteger(a.at)&&a.at>=0&&Number.isInteger(a.size)&&a.size>0)
        assert.ok(!storeDigests.has(st.digest)||storeDigests.get(st.digest)===r.steamId,'Duplicated digest across IDs')
        storeDigests.set(st.digest,r.steamId)
        linked.add(r.steamId)
        const shown=next.find(o=>o.rule===m.rule&&hot(o))
        const disposition=shown?(shown===item?'first':'secondary'):next.some(t=>t.key===(i===0?m.engine+'.'+m.pattern:m.feel+'.'+m.tempo))?'sameKeyOtherEvidence':'notListed'
        if(shown){
          assert.equal(shown.confidence,m.confidence)
          assert.deepEqual(full.localizedWitness(r,i,shown),words)
          assert.ok(shown.proof.decision!=='pass'||shown.confidence==='strong')
        }
        checks.push({id,role,disposition,confidence:m.confidence,verdict:shown?.proof?.decision||'-',issue:shown?.proof?.issue||null,
          empty:!words.length,nonHan:!words.some(s=>/[\u3400-\u9fff]/.test(s)),length:words.length,short:a.size<=4})
      }
      if(signature(base)===signature(next))return tag(x,y)
      const lost=base.filter(o=>!next.some(f=>f.key===o.key))
      const oldMenu=!!prior.question(previous,i),newMenu=!!live.question(row,i)
      const firstChanged=signature(item)!==signature(old)
      const delta={id,role,x,y,firstChanged,oldMenu,newMenu,lost:lost.map(key),
        priorPassLost:base.filter(o=>grade(o)>=2&&!next.some(f=>f.key===o.key&&grade(f)>=2)).length,
        oldPartial:x===2,backupStrong:next.some(o=>hot(o)&&grade(o)===3&&o!==item)}
      deltas.push(delta)
      if(!firstChanged)return tag(x,y)
      const gain=x<2&&y>=2
      const relation=!old?'empty':!item?'removed':old.key===item.key?'sameKey':group(old)===group(item)?'sameFamily':'otherFamily'
      const anchor=item?.store?.evidence?.[0]
      const priorSame=base.find(o=>o.key===item?.key)
      const point=hot(item)?[item.store.digest,anchor.at,anchor.size,item.witness.words.length]:null
      traces.push({id,role,gain,relation,old:summary(old),now:summary(item),family:group(item),priorSame:summary(priorSame),
        source:hot(item)?'localized':'other',oldStillOffered:old?next.some(o=>o.key===old.key):null,point,
        otherPass:next.filter(o=>grade(o)>=2&&o!==item).length})
      return tag(x,y)
    }))
  }
  assert.equal(linked.size,full.facts.size)
  const gained=traces.filter(d=>d.gain)
  const titles=xs=>new Set(xs.map(x=>x.id)).size
  const roll=xs=>({slots:xs.length,titles:titles(xs),byRole:count(xs,t=>t.role)})
  const byRole=Object.fromEntries(indices.map(i=>[roles[i],counts(tags.map(r=>[r[i]>>2,r[i]%4,1]))]))
  const evidence={
    indexed:linked.size,marks:checks.length,slots:new Set(checks.map(r=>r.id+r.role)).size,
    disposition:count(checks,m=>m.disposition),status:count(checks,m=>[m.confidence,m.verdict]),
    reasons:count(checks.filter(m=>m.issue),m=>m.issue),empty:checks.filter(x=>x.empty).length,
    noChineseWord:checks.filter(x=>x.nonHan).length,words:checks.reduce((n,x)=>n+x.length,0),
    fourOrFewer:checks.filter(x=>x.short).length,firstFourOrFewer:checks.filter(x=>x.short&&x.disposition==='first'&&x.verdict==='pass').length}
  const changes={list:roll(deltas),first:roll(traces),firstLocal:roll(traces.filter(t=>t.source==='localized')),
    gained:roll(gained),fromConfirm:roll(gained.filter(t=>t.old)),fromGap:roll(gained.filter(t=>!t.old)),
    gainByFamily:count(gained,t=>[t.role,t.family]),gainByRule:count(gained,t=>t.now[2]),
    gainByRelation:count(gained,t=>[t.role,t.relation,t.priorSame?'listed':'absent']),
    removedKeys:roll(deltas.filter(d=>d.lost.length)),weakerOrRemovedPass:roll(deltas.filter(d=>d.priorPassLost)),
    removedPrompts:roll(deltas.filter(d=>d.oldMenu&&!d.newMenu)),
    unchangedFirstLostPrompt:roll(deltas.filter(d=>!d.firstChanged&&d.oldMenu&&!d.newMenu)),
    unchangedPartialLostPrompt:roll(deltas.filter(d=>d.oldPartial&&!d.firstChanged&&d.oldMenu&&!d.newMenu&&d.backupStrong)),
    newPrompts:roll(deltas.filter(d=>!d.oldMenu&&d.newMenu))}
  return {summary:{n,labels,evidence,changes,byRole,orderedDistinct:ordered(tags)},traces,tags,deltas}
}
