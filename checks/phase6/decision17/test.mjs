import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {blind,opts,digest} from '../../phase5/common.mjs'
import {profiles,byId,plan,offer,compact,readRecipe,presets,available} from '../../../studio/forge/all.mjs'
import {playerChoice,teamMove} from '../../../studio/forge/decision-lab/player-choice.mjs'
import {invitations} from '../../../studio/forge/decision-lab/routes.mjs'
import {rehearsal} from '../../../studio/forge/decision-lab/session.mjs'
import {proposeWish} from '../../../studio/forge/commission.mjs'
import {manualDirectory,filterMoves} from '../../../studio/forge/move-shelf.mjs'
import {apply,factory,trace} from '../../phase5c/playback.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
const draw=blind(),entry=n=>plan(draw.rows[n-1].ids,opts)
const base=plan(presets.drive)
test('One game containing two choices must be explicitly requested and confirmed',()=>{
  for(const [phrase,code] of [
    ['我想开一家果汁摊，自己决定先补苹果还是先交大单。','workshop.pulse'],
    ['保留果汁摊经营，让玩家选择先补苹果还是先交大单，两种操作都要。','workshop.pulse'],
    ['开个果汁摊，让玩家自己挑先交订单或者先采苹果。','workshop.pulse'],
    ['玩家决定回收这张牌还是直接出牌','deck.sweep'],
    ['潜水采珍珠，玩家自己选继续下潜还是先返航','expedition.sweep'],
    ['球员轮换，玩家自己选择派主力上场还是留到下一轮','roster.sweep']
  ]){
    assert.equal(playerChoice(phrase).code,code)
    const review=proposeWish(phrase,{base})
    assert.equal(review.p,null,phrase)
    assert.deepEqual(review.x.options.map(x=>x.code),[code])
    const {p,x}=proposeWish(phrase,{base,answers:{code}})
    assert.equal(x.problem,'',phrase)
    assert.equal(p.config.engine+'.'+p.config.pattern,code)
    assert.equal(p.selections[0].mode,'custom')
    assert(!p.selections[0].proof)
    if(code==='expedition.sweep')assert(p.rows[0].tags.some(t=>/水底|水下|潜游|潜水|海底|深海/.test(t)))
    assert.deepEqual(readRecipe(compact(p)).config,p.config)
  }
})
test('Conflicting, unsupported and negated wishes do not acquire an approval',()=>{
  for(const text of ['我想开果汁摊，我还没决定先补苹果还是先交大单。','我想做果汁摊还是做卡牌，替我选。',
    '果汁摊，自己决定先补苹果还是先交大单？','果汁摊，让玩家自己选先补苹果还是先交大单，还要模拟股票。',
    '果汁摊，让玩家自己选先补苹果还是先交大单，再加塔防','先补货还是先交大单，让玩家决定',
    '系统决定先补苹果还是先交大单，玩家自己选皮肤。','果汁摊，不让玩家自己决定补苹果还是交大单',
    '轮换球员，玩家自己选上楼还是下一轮。','玩家决定要不要上场还是让球员休息','玩家选择下潜的背景色还是返航的音乐？',
    '我想要《自己决定先补苹果还是先交大单》','果汁摊，给我选要不要先补苹果还是先交单','玩家自己选补苹果还是捡贝壳',
    '不要果汁摊，我要自己决定先补苹果还是先交大单。','果汁摊，玩家选择补苹果还是交大单还是换皮肤。']){
    assert.equal(playerChoice(text),null,text)
    assert(!proposeWish(text,{base}).x.playerChoice,text)
  }
  for(const text of ['我不换人，让他们自动跟随过桥。','不要轮休，让主力上场。','队员不换人，只站在桥上'])assert(!teamMove(text))
  for(const tags of [['轮换章节'],['不能切换队员'],['剧情中切换队员'],['自动切换伙伴']])assert.deepEqual(invitations({tags}),[])
})
test('Manual games cannot be silently attributed to a reference or added to presets',()=>{
  assert.equal(available.length,25)
  for(const r of profiles)assert(!r.available[0].some(x=>['relay','roster'].includes(x.engine)))
  for(const code of ['roster.sweep','relay.sweep','relay.pulse','relay.switch']){
    const a=byId.get(presets.quest[0])
    assert.equal(offer(a,0,'~'+code).mode,'custom')
    for(const token of [code,'?'+code,'@'+code])assert(!offer(a,0,token))
    for(const i of [1,2])assert(!offer(a,i,'~'+code))
  }
  assert.equal(filterMoves(manualDirectory(),'轮休')[0].code,'roster.sweep')
  assert(!manualDirectory(v=>v.engine==='roster').some(x=>x.engine==='roster'))
  for(const code of ['~roster.switch','~roster.pulse','~roster','~__proto__.sweep'])assert(!offer(byId.get(presets.quest[0]),0,code))
})
test('Bridge and lineup snapshots replay author input while an invalid early move has a cost',async()=>{
  const kit=batonKit(),runs=s=>[...s].flatMap(k=>[[{l:1,r:2,u:4,d:8,a:16}[k],3],[0,16]])
  for(const [n,code,keys,finish] of [[84,'~roster.sweep','rala','rarala'],[35,'~relay.sweep','rrarrr','rarrrar']]){
    const p=entry(n),original=digest(p),s=rehearsal(p)
    s.choose(code)
    const d=s.finish().next,c=d.config
    assert.equal(d.options.picks[0],code)
    assert.deepEqual(p.ids,d.ids)
    for(const side of [1,2])assert.deepEqual(p.selections[side],d.selections[side])
    assert.equal(digest(p),original)
    const make=await factory(c),tape=runs(keys),point=kit.seal(make,c,tape),at=kit.open(make,c,point)
    assert(at)
    const a=apply(at.scene,runs(finish)),b=apply(make(c),[...tape,...runs(finish)])
    delete a.ticksExecuted;delete b.ticksExecuted
    assert.deepEqual(a,b)
    if(n===84){
      assert.equal(at.s.score,2)
      assert.equal(a.status,'won')
      assert.equal(a.score,5)
      const bad=apply(make(c),runs('aa'))
      assert.equal(bad.score,1)
    }else assert.equal(a.score,1)
    assert.equal((await trace(c)).status,'won')
  }
})
test('Every executable recipe in the four previous releases remains readable',()=>{
  const counts=[]
  for(const key of ['as-chosen','lock-a','all-roles','official']){
    const rows=readFileSync(new URL('../../../docs/pm/evidence/round16/'+key+'.jsonl',import.meta.url),'utf8').trim().split(/\r?\n/).map(JSON.parse)
    let n=0
    for(const row of rows)if(row.recipe&&row.config){
      assert.equal(digest(readRecipe(row.recipe).config),digest(row.config),key+' '+row.n)
      n++
    }
    counts.push(n)
  }
  assert.deepEqual(counts,[87,92,100,25])
})
