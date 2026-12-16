import {test} from 'node:test'
import assert from 'node:assert/strict'
import {actionsIn} from './extract.mjs'
import {groundedChoices,preferConcrete} from './index.mjs'
import {localizedWitness} from '../store-zh/index.mjs'
import {records} from '../live-catalog.mjs'
import {byId,offer,compact,readRecipe,plan} from '../../studio/forge/all.mjs'
import {audit} from '../../fusion/weave/evidence.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {blind,opts} from '../../checks/phase5/common.mjs'
import {readFileSync} from 'node:fs'
import {file} from '../semantics/source.mjs'
import {createHash} from 'node:crypto'
import {spans} from './spans.mjs'

test('只收录玩家有具体动作和对象的句子，排除题材、代办和宣传',()=>{
  for(const [kind,text] of [
    ['position','每个回合在棋盘上移动棋子，挡住对方的路线。'],
    ['verify','对照地图、登记表等多种资料，判断说法是否成立。'],
    ['screen','按公布的规则核对申请文件，决定批准还是拒绝。'],
    ['refuse','证件核查 每名来客需出示有效证件。细小差异也会被拒绝入境。']
  ]){
    const hits=actionsIn(text)
    assert.equal(hits.length,1,text)
    assert.equal(hits[0].type,kind)
    for(const negative of ['不需要','系统帮你','别的玩家观看','前作支持','自动','宣传影片里','敌方会','其他玩家会']){
      assert.deepEqual(actionsIn(negative+text),[],negative+text)
    }
  }
  for(const text of ['回合制策略与战术角色养成，可以选择伙伴。','回合制战棋，提前排好队形，自动执行战术站位。',
    '玩家负责筛选外观可用的图片。','检查文件了解下一章故事。','展开冒险，每个选项都会影响结局。'])assert.deepEqual(actionsIn(text),[],text)
})
test('证据要绑定相同商店和同一段原文，变造后不能用提示自证',()=>{
  let count=0
  for(const record of records){
    for(const v of groundedChoices(record)){
      const m=JSON.parse(readFileSync(file(record.steamId,'schinese'),'utf8'))
      const digest=createHash('sha256').update([m.name,m.summary,m.description].join('\n')).digest('hex')
      assert.equal(m.digest,digest);assert.equal(digest,v.store.digest)
      const {at,size}=v.store.evidence[0],line=(m.summary+'\n'+m.description).slice(at,at+size)
      assert(actionsIn(line).some(x=>x.type===v.witness.relation))
      const accepted=localizedWitness(record,0,v)
      assert(accepted.length>=2&&accepted.every(word=>line.includes(word)))
      for(const property of ['title','id','en']){
        const copy={...record,[property]:'unrelated'}
        assert.equal(groundedChoices(copy).length,0)
      }
      for(const field of ['at','code','size']){
        const changed=structuredClone(v)
        changed.store.evidence[0][field]+=1
        assert.deepEqual(localizedWitness(record,0,changed),[])
        assert.notEqual(audit(record,0,changed).decision,'pass')
      }
      assert.deepEqual(localizedWitness(record,2,v),[])
      assert.equal(audit(record,0,v).decision,'pass')
      count++
    }
  }
  assert.equal(count,spans.size)
  assert(count>=6)
})
test('保留明确的选择和旧配方，只在宽泛故事标签前展示已核动作，不改变参考角色',()=>{
  const old=readFileSync(new URL('../../docs/pm/evidence/round15/as-chosen.jsonl',import.meta.url),'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x))
  const then=readFileSync(new URL('../../docs/pm/evidence/round16/as-chosen.jsonl',import.meta.url),'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x))
  let changed=0
  for(const {n,ids} of blind().rows){
    const previous=old[n-1],recorded=then[n-1],now=plan(ids,opts)
    assert.deepEqual(now.ids,ids)
    assert.deepEqual(recorded.ids,ids)
    assert.equal(recorded.status,previous.status)
    if(recorded.config)assert.deepEqual(JSON.parse(JSON.stringify(readRecipe(recorded.recipe).config)),recorded.config,'release 16 file '+n)
    if(now.selections[0]?.rule?.startsWith('zh.focus.'))assert.equal(now.selections[0].key,recorded.roles[0]?.key)
    const p=recorded.config?readRecipe(recorded.recipe):recorded
    assert.deepEqual(p.ids,previous.ids)
    assert.equal(p.status,previous.status)
    if(!previous.config)continue
    assert.deepEqual(JSON.parse(JSON.stringify(readRecipe(previous.recipe).config)),previous.config,'old file '+n)
    if(p.config.engine!==previous.config.engine){
      assert.equal(previous.roles[0].key,'story.sweep')
      assert.equal(offer(byId.get(ids[0]),0,'story.sweep').key,'story.sweep')
      assert.equal(decisionScope(p.rows[0],p.selections[0]).kind,'part')
      assert.deepEqual(compact(p).ids,previous.ids)
      assert.deepEqual(p.selections.slice(1).map(x=>x.key),previous.roles.slice(1).map(x=>x.key))
      changed++
    }
  }
  assert.equal(changed,2)
  const a={key:'story.sweep',mode:'rule',rule:'action.story.sweep',cues:['好感度']}
  const b={key:'deduce.switch',mode:'rule',rule:'zh.focus.verify',proof:{decision:'pass'}}
  for(const explicit of [a,{...a,mode:'dossier'},{...a,mode:'custom'},{...a,key:'story.pulse'}]){
    assert.equal(preferConcrete([explicit],[explicit,b])[0],explicit)
  }
})
