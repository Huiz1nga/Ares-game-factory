// 只遍历当前应用目录的公开候选。不读抽题或其他批次的测试记录。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {profiles,byId,question,offer,plan} from '../../../studio/forge/all.mjs'
import {explainQuestion} from '../index.mjs'

const count=()=>({partial:0,preference:0,unsupported:0})
const value=(v,i)=>i===0?v.engine+'.'+v.pattern:i===1?v.world:v.feel
const bump=(table,k,kind)=>(table[k]??=count())[kind]++
const roles=['玩法','画面','手感']
const candidates=roles.map((_,i)=>profiles.filter(r=>r.available[i].length))
function complete(row,i,key){
  const ids=[null,null,null],picks=ids.slice()
  ids[i]=row.id
  picks[i]=key
  for(let k=0;k<3;k++)if(k!==i)ids[k]=candidates[k].find(r=>!ids.includes(r.id)).id
  return plan(ids,{picks})
}
export function census(){
  const report={
    profiles:profiles.length,slots:profiles.length*3,withoutQuestion:0,withQuestion:0,
    primary:count(),bySlot:{},byDecision:{},byIssue:{},focus:count(),partialByRule:{},
    alternatives:count(),nullSelections:count(),manual:count(),sameValueReplies:[0,0,0],
    cleared:{look:0,grade:0,tempo:0},maxLength:{retains:0,cost:0}
  }
  const examples=new Map(),lines=new Set()
  function inspect(row,i,branch,v){
    const a=explainQuestion(row,i,branch,v)
    assert.deepEqual(Object.keys(a).sort(),['cost','kind','retains'])
    assert.ok(Object.hasOwn(report.primary,a.kind))
    for(const key of ['retains','cost']){
      const line=a[key],size=Array.from(line).length
      report.maxLength[key]=Math.max(report.maxLength[key],size)
      assert.ok(size>=4&&size<=24,line)
      assert.doesNotMatch(line,/undefined|null|https?:|[<>\n]|保证|吻合|精准复刻|原作已|可还原/)
      assert.doesNotMatch(line,/没有可核对的选择|当前选择和参考对不上/)
      lines.add(line)
    }
    if(a.kind==='partial'){
      assert.equal(i,0)
      assert.equal(v?.mode,'rule')
      assert.ok(v.cues.length)
      assert.ok(['pass','confirm'].includes(v.proof.decision))
      const matched=branch.choices.find(c=>c.value===value(v,i))
      assert.ok(matched&&a.retains.includes('「'+matched.text+'」'))
      if(v.proof.decision==='confirm'){
        assert.equal(v.confidence,'strong')
        assert.ok(v.archive?.size>0||v.store?.evidence?.some(e=>e.size>0))
      }
      if(!v.store&&!v.archive)assert.ok(v.cues.some(c=>row.tags.includes(c)))
    }
    return a
  }
  for(const row of profiles){
    assert.equal(row,byId.get(row.id))
    for(let i=0;i<3;i++){
      const branch=question(row,i)
      if(!branch){report.withoutQuestion++;continue}
      report.withQuestion++
      const v=offer(row,i),a=inspect(row,i,branch,v),decision=v?.proof?.decision||'missing'
      const issue=v?.proof?.issue||decision
      report.primary[a.kind]++
      bump(report.bySlot,roles[i],a.kind)
      bump(report.byDecision,roles[i]+'/'+decision,a.kind)
      bump(report.byIssue,roles[i]+'/'+issue,a.kind)
      if(a.kind==='partial')report.partialByRule[v.rule]=(report.partialByRule[v.rule]||0)+1
      if(decision!=='pass')report.focus[a.kind]++
      if(!v)assert.equal(a.kind,'unsupported')
      const empty=inspect(row,i,branch,null)
      assert.notEqual(empty.kind,'partial')
      report.nullSelections[empty.kind]++
      const group=[roles[i],issue,a.kind].join('/')
      if(!examples.has(group)){
        examples.set(group,{group,origin:v?.origin||null,rule:v?.rule||null,
          cues:v?.cues||[],selected:v?value(v,i):null,
          choices:branch.choices.map(({text,value})=>({text,value})),...a})
      }
      for(const alt of row.available[i].slice(1)){
        const next=inspect(row,i,branch,offer(row,i,alt.key))
        report.alternatives[next.kind]++
      }
      for(const c of branch.choices){
        const p=complete(row,i,'?'+c.value)
        assert.equal(p.status,'ready')
        assert.equal(p.coverage,'custom')
        assert.equal(value(p.config,i),c.value)
        const choice=p.selections[i]
        assert.equal(choice.mode,'custom')
        assert.equal(choice.confidence,'manual')
        const after=inspect(row,i,branch,choice)
        assert.equal(after.kind,'preference')
        report.manual[after.kind]++
        if(!v||value(v,i)!==c.value)continue
        report.sameValueReplies[i]++
        for(const field of i===1?['look','grade']:i===2?['tempo']:[]){
          assert.ok(!(field in p.config))
          if(v[field])report.cleared[field]++
        }
      }
    }
  }
  assert.equal(report.slots,report.withoutQuestion+report.withQuestion)
  report.distinctLines=lines.size
  return {report,examples:Array.from(examples.values()),lines:Array.from(lines)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {report,examples}=census()
  if(process.argv.includes('--write')){
    for(const [name,body] of Object.entries({coverage:report,examples}))
      writeFileSync(new URL('../'+name+'.json',import.meta.url),JSON.stringify(body,null,2)+'\n')
  }
  console.log(JSON.stringify({...report,byIssue:undefined,partialByRule:undefined,examples:examples.length},null,2))
}
