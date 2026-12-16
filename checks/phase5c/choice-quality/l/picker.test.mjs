import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,groups,dims,labels,expected} from './catalog.mjs'
import {pickFeature,filterChoices,pickerCopy,selectionName} from '../../../../studio/forge/picker.mjs'
import {finishes} from '../../../../fusion/weave/appearance.mjs'
import {tempos,games} from '../../../../fusion/weave/components.mjs'
const normalize=s=>s.normalize('NFKC').replace(/[\s《》：·:,，。.!！\-]/g,'').toLowerCase()
const named=(r,q)=>[r.title,r.en,...(r.aliases||[])].filter(Boolean).some(s=>normalize(s)===normalize(q))

test('不改变首选、精选、有依据与分类资格',()=>{
  for(const [i,fs] of groups.entries()){
    for(const f of ['featured','','grounded',...fs]){
      for(const r of profiles)assert.equal(pickFeature(r,i,f),expected(r,i,f))
    }
  }
})
test('所有可见分类精确搜索，保留首选以外的结果和原有证据',()=>{
  for(const [i,fs] of groups.entries())for(const f of fs){
    const q=labels[f]
    const {matches}=filterChoices(i,'','《 '+q+' 》')
    const hits=new Map(matches.map(m=>[m.row.id,m.value]))
    const grounded=filterChoices(i,'grounded',q).matches
    for(const r of profiles){
      const v=expected(r,i,f)
      if(named(r,q))continue
      assert.equal(hits.get(r.id)||null,v)
    }
    for(const {value,row} of grounded){
      assert.equal(value.proof.decision,'pass')
      if(!named(row,q))assert.equal(value[dims[i]],f)
    }
    for(const {value} of matches)if(value?.proof?.decision==='confirm')assert.match(pickerCopy(value,i).tag,/联想/)
  }
})
test('具体画法与节奏按候选而非作品首选定位，交集未命中不偷换',()=>{
  for(const [i,field,table] of [[1,'look',finishes],[2,'tempo',tempos]]){
    for(const [id,[word]] of Object.entries(table)){
      const hits=filterChoices(i,'',word).matches
      const actual=new Map(hits.map(x=>[x.row,x.value]))
      for(const row of profiles){
        if(named(row,word))continue
        const wanted=row.available[i].find(v=>v[field]===id)
        if(!wanted)continue
        assert.equal(actual.get(row)?.[field],id,word)
      }
      for(const {row,value} of hits)if(!named(row,word))assert.equal(value?.[field],id,word)
    }
  }
  const mixed=profiles.find(r=>r.available[1].some(v=>v.look)&&new Set(r.available[1].map(v=>v.world)).size>1)
  const v=mixed.available[1].find(x=>x.look&&x.look!=='spectrum')
  const f=mixed.available[1].find(x=>x.world!==v.world).world
  const outside=filterChoices(1,f,finishes[v.look][0],{pool:[mixed]})
  assert.equal(outside.matches.length,0)
  assert.equal(outside.other,1)
})
test('玩法具体动作跨同类规则能命中正确的次项',()=>{
  for(const [e,g] of Object.entries(games))for(const [pattern,q] of Object.entries(g.variants)){
    const pool=profiles.filter(r=>r.available[0].some(v=>v.engine===e&&v.pattern===pattern))
    const hits=filterChoices(0,e,q,{pool}).matches
    assert.equal(hits.length,pool.length)
    for(const {value} of hits)assert.equal(value.key,e+'.'+pattern)
  }
})
test('同名、别名、精确标题与缺证据不被其它分类吞掉',()=>{
  for(const [i,fs] of groups.entries()){
    const q=labels[fs[0]]
    const empty=profiles.find(r=>!r.available[i].length)
    const real=profiles.find(r=>expected(r,i,fs[0]))
    const ghost={...empty,title:q}
    const alias={...real,aliases:[q]}
    const found=filterChoices(i,'',q,{pool:[real,ghost,alias]}).matches
    assert.equal(found[0].row,alias)
    assert.equal(found[1].row,ghost)
    assert.equal(found[1].value,null)
    assert.equal(found[0].value,real.available[i][0])
    const other=(i+1)%3
    assert.equal(filterChoices(other,'',q,{pool:[real]}).cross,i)
  }
})
test('固定拍速候选不能宣传无效的节奏增益',()=>{
  for(const r of profiles)for(const v of r.available[2]){
    const copy=pickerCopy(v,2,{engine:'pulse'})
    assert.match(copy.tag,/固定拍速/)
    assert.doesNotMatch(copy.description,/放慢|加快|降至|速度为/)
    assert.ok(selectionName(v,2).includes(labels[v.feel]))
  }
})
