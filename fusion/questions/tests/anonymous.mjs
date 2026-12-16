// 只输出总计。每次取真实百科中的一行，与另外两行已具备明确参考的档案组合。
// 检查作者点击后，实际工作台能否编排、保持原选和读回，不发送或读取用户数据。
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {records} from '../../../library/live-catalog.mjs'
import {byId,profiles,question,offer,plan,validatePicks,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {questionsFor,isPreviousAnswer} from '../index.mjs'
import {allowed,check} from './catalog.mjs'

const roleValue=[c=>c.engine+'.'+c.pattern,c=>c.world,c=>c.feel]
const signatures={
  team:'tactics.sweep quest.switch tactics.pulse',
  territory:'tactics.sweep tactics.switch tactics.pulse',
  draft:'quest.switch tactics.switch quest.pulse',
  defend:'tactics.pulse tactics.switch tactics.sweep'
}
const labels={
  lane:/MOBA|推塔|分路|对线|兵线|多人在线战术竞技/i, group:/多人竞技|团队竞技|团队争夺|多人争夺|团队对抗|多人对抗|团队占点/,
  racing:/赛车|竞速|赛道|卡丁车|拉力赛/,party:/派对|聚会/,pin:/弹珠|弹射|弹球/,
  sports:/体育|足球|篮球|高尔夫|排球|网球|棒球|羽毛球|乒乓球|运动游戏/,
  life:/生活模拟|人生模拟|生活扮演|生活角色扮演|生活多人角色扮演|生活技艺|生活装扮/
}
function metrics(){
  return {shown:0,needed:0,answers:0,accepted:0,compiled:0,reopened:0,originalUntouched:0}
}
export function audit({legacy=false}={}){
  const anchors=profiles.filter(p=>p.available.every(list=>list[0]?.mode==='dossier'))
  assert.ok(anchors.length>=3)
  const slots=[metrics(),metrics(),metrics()]
  const segments=Object.fromEntries(Object.keys(labels).map(k=>[k,{rows:0,missingOrConfirm:0,offered:0,explicitChoices:0}]))
  const decisions=Object.fromEntries(Object.keys(signatures).map(k=>[k,0]))
  const retired=[]
  const saved=legacy?{checked:0,retired:0,rows:0}:null
  for(const r of records){
    const profile=byId.get(r.id)
    const terms=[r.genre,...r.play||[]].join('、')
    const other=anchors.filter(x=>x!==profile).slice(0,2).map(x=>x.id)
    for(const slot of [0,1,2]){
      const options=profile.available[slot],stat=slots[slot]
      const q=question(profile,slot)
      const needs=!options.length||options[0].proof?.decision==='confirm'
      if(needs){stat.needed++;assert.ok(q)}
      assert.deepEqual(q,questionsFor({genre:r.genre,play:r.play},slot,options))
      if(slot===0)for(const [name,pattern] of Object.entries(labels)){
        if(!pattern.test(terms))continue
        const group=segments[name]
        group.rows++
        if(needs)group.missingOrConfirm++
        if(q){group.offered++;group.explicitChoices+=q.choices.length}
      }
      if(!q)continue
      stat.shown++
      check(q,slot)
      if(slot===0){
        for(const [name,signature] of Object.entries(signatures)){
          if(q.choices.map(c=>c.value).join(' ')!==signature)continue
          decisions[name]++
          assert.ok(q.choices.every(c=>!c.value.startsWith('story.')))
        }
        if(legacy){
          const keys=[]
          for(const value of allowed[0]){
            const key='?'+value
            saved.checked++
            if(!isPreviousAnswer(r,slot,options,key))continue
            assert.ok(!q.choices.some(c=>c.value===value))
            keys.push(value)
          }
          assert.ok(keys.length<=3)
          retired.push(keys.sort())
          if(keys.length){saved.rows++;saved.retired+=keys.length}
        }
      }
      const ids=other.slice()
      ids.splice(slot,0,r.id)
      const first=offer(profile,slot,null)
      const before=plan(ids)
      if(!options.length)assert.equal(before.status,'blocked')
      if(options[0]?.proof?.decision==='confirm')assert.ok(before.tentative.includes(slot))
      assert.equal(offer(profile,slot,'?not-a-key'),null)
      for(const choice of q.choices){
        stat.answers++
        const key='?'+choice.value
        const picks=[null,null,null]
        picks[slot]=key
        assert.ok(validatePicks(ids,picks))
        const result=plan(ids,{picks})
        const selected=result.selections[slot]
        assert.equal(selected.mode,'custom')
        assert.equal(selected.key,key)
        assert.equal(selected.confidence,'manual')
        assert.equal(selected.rule,'author-answer')
        assert.equal(selected.origin,'作者回答')
        assert.deepEqual(selected.cues,[])
        stat.accepted++
        assert.equal(result.coverage,'custom')
        assert.equal(result.status,'ready')
        assert.deepEqual(result.ids,ids)
        assert.ok(!result.tentative.includes(slot))
        assert.equal(roleValue[slot](result.config),choice.value)
        stat.compiled++
        const saved=JSON.parse(JSON.stringify(compact(result)))
        const reopened=readRecipe(saved)
        assert.deepEqual(reopened.config,result.config)
        assert.equal(reopened.selections[slot].key,key)
        stat.reopened++
      }
      assert.deepEqual(first,offer(profile,slot,null))
      assert.deepEqual(question(profile,slot),q)
      stat.originalUntouched++
    }
  }
  if(saved)saved.removedDigest=createHash('sha256').update(JSON.stringify(retired)).digest('hex')
  return {synthetic:true,human:false,records:records.length,slots,overlappingSegments:segments,decisionMenus:decisions,legacy:saved}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const report=audit({legacy:true})
  const hash=async path=>createHash('sha256').update(await readFile(new URL(path,import.meta.url))).digest('hex')
  report.hashes={module:await hash('../index.mjs'),catalog:await hash('../../weave/catalog.mjs'),studio:await hash('../../../studio/forge/all.mjs')}
  console.log(report)
  if(process.argv.includes('--record'))await writeFile(new URL('../evidence/anonymous.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
}
