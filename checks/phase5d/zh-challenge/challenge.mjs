import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

export const count = (xs, key=x=>x) => Object.fromEntries(Object.entries(Object.groupBy(xs,key))
  .map(([k,v])=>[k,v.length]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en')))
export function checkMarks(text,marks,rules){
  assert.equal(new Set(marks.map(m=>m.name)).size,marks.length,'duplicate evidence rule')
  for(const {role,name,at,size} of marks){
    assert.ok(role===0||role===2)
    assert.ok(Object.hasOwn(role===0?rules.moves:rules.rhythm,name),name)
    assert.ok(Number.isInteger(at)&&Number.isInteger(size)&&size>0&&at>=0&&at+size<=text.length,name)
  }
}

export function challenge(sourceMarks,rules){
  const lines=readFileSync(new URL('cases.txt',import.meta.url),'utf8').split(/\r?\n/)
  const examples=[]
  for(const [idx,line] of lines.entries()){
    if(!line.trim()||line.startsWith('#'))continue
    const [,type,lang,issue,focus,body]=line.match(/^(neg|scope|pos) (zh|en|mix) (\S+) (\w+) (.+)$/)||[]
    assert.ok(type,'Malformed case '+(idx+1))
    const [text,required]=body.split('|')
    assert.equal(Boolean(required),type==='pos')
    if(required)assert.ok(text.includes(required))
    const start=required?text.lastIndexOf(required):null
    const marks=sourceMarks(text)
    checkMarks(text,marks,rules)
    const found=marks.find(m=>m.name===focus)
    // For contrast sentences, a match at the first denied clause is still a failure.
    const result=type==='scope'?(marks.length?'unexpected':'outside')
      :type==='neg'?(marks.length?'leak':'suppressed')
      :!found?'miss':(found.at<start+required.length&&start<found.at+found.size)?'retained':'wrongSpan'
    examples.push({line:idx+1,type,lang,issue,focus,result,text,required,
      strong:marks.some(m=>(m.strength??2)===2),strength:found?.strength??(found?2:0),
      hits:marks.map(m=>[m.name,m.at,m.size,text.slice(m.at,m.at+m.size),m.strength??2])})
  }
  assert.equal(new Set(examples.map(x=>x.text)).size,examples.length)
  const neg=examples.filter(x=>x.type==='neg'),pos=examples.filter(x=>x.type==='pos')
  const all=Object.keys({...rules.moves,...rules.rhythm})
  const uncovered=all.filter(k=>!neg.some(c=>c.focus===k))
  const grouped=key=>Object.fromEntries(Object.entries(Object.groupBy(neg,key))
    .map(([k,v])=>[k,[v.filter(x=>x.result==='leak').length,v.length]]))
  return {summary:{total:examples.length,negative:neg.length,positive:pos.length,
    strongNegatives:neg.filter(x=>x.strong).length,strongPositives:pos.filter(x=>x.result==='retained'&&x.strength===2).length,byResult:count(examples,r=>r.result),positiveGroups:Object.fromEntries(['basic','boundary'].map(g=>[g,count(pos.filter(c=>(c.issue==='边界')===(g==='boundary')),c=>c.result)])),negativeByLanguage:grouped(x=>x.lang),negativeByIssue:grouped(x=>x.issue),
    rules:all.length,uncovered,missedPositives:pos.filter(p=>p.result!=='retained').map(x=>x.line)},
    examples}
}
