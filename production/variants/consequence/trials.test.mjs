import {test} from 'node:test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {createScene as nativeStory} from '../../forge/story/index.mjs'
import {createScene as nativeQuest} from '../../forge/quest/index.mjs'
import {withConsequence} from './index.mjs'
import {trial,compact,cfg} from './trials.mjs'

const evidence=[]
const record=process.env.SAVE_CONSEQUENCE==='1'
for (const engine of ['story','quest']){
  const isStory=engine==='story', one=isStory?0:'fruit',other=isStory?1:'star'
  const base=isStory?nativeStory:nativeQuest
  test(engine+' · 开关对照，同一输入第三次仅启用版被拦，恢复后两局均能完成',()=>{
    assert.equal(withConsequence(base,false),base)
    const inputs=[one,one,one,other,one,other]
    for (const enabled of [false,true]){
      const t=trial(engine,enabled)
      const before=t.snap(),trace=[compact(before)]
      for (const key of inputs){
        if(t.snap().status!=='playing')break
        const s=t.play(key)
        trace.push({input:key,...compact(s)})
      }
      assert.equal(trace[3].score,enabled?2:3)
      if(enabled){
        assert.equal(trace[1].balance,1)
        assert.equal(trace[2].balance,0)
        assert.equal(trace[3].rejected,1)
        assert.equal(trace[4].balance,1)
        assert.equal(t.snap().consequence.ledger.length,5)
      }else assert.ok(!('consequence' in t.snap()))
      assert.equal(t.snap().status,'won')
      assert.equal(t.snap().score,5)
      t.scene.reset()
      assert.deepEqual(t.snap(),before)
      evidence.push({engine,enabled,trace})
    }
  })
  test(engine+' · 第一次选谁，下一次谁收费。身份比屏幕位置优先',()=>{
    const a=trial(engine),b=trial(engine)
    const x=a.play(one),y=b.play(other)
    assert.equal(x.score,1);assert.equal(y.score,1)
    for(const s of [x,y]){
      assert.deepEqual(s.consequence.entries.map(v=>v.cost).sort(),[0,1])
      assert.equal(s.consequence.entries.find(v=>v.key===s.consequence.last.key).cost,1)
    }
    assert.equal(x.consequence.entries.find(v=>v.key===one).cost,1)
    assert.equal(y.consequence.entries.find(v=>v.key===one).cost,0)
    evidence.push({engine,oppositeOpenings:[compact(x),compact(y)]})
  })
  test(engine+' · 同步方向和确认，长按不透传，释放后可补券',()=>{
    const t=trial(engine)
    t.play(one);t.play(one)
    const left=t.indexOf(one)===0
    const old=t.snap(),initial=old.consequence.ledger
    assert.equal(old.consequence.balance,0)
    let s=t.press({left,right:!left,action:true},35)
    assert.equal(s.consequence.rejected,1)
    assert.equal(s.consequence.notice,true)
    s=t.press({left:!left,right:left,action:true},65)
    assert.equal(s.phase,old.phase)
    assert.deepEqual(s.consequence.ledger,initial)
    assert.equal(s.consequence.rejected,1)
    t.press()
    assert.equal(t.play(other).consequence.balance,1)
  })
  test(engine+' · 原场景真实失败、重置、静止与快照篡改',()=>{
    const t=trial(engine,true,{difficulty:'hard'})
    const initial=t.snap()
    const x=t.press({},120)
    assert.equal(x.consequence.ledger.length,0)
    x.consequence.balance=200;x.consequence.entries[0].allowed=false
    x.options[0].consequence.cost=99
    assert.equal(t.snap().consequence.balance,1)
    assert.equal(t.snap().options[0].consequence.cost,0)
    if(isStory){
      const s=t.play(one)
      t.play(s.options.find(o=>o.warning).actor)
    }else{
      t.click(0);t.press({right:true},850)
    }
    assert.equal(t.snap().status,'lost')
    const end=t.snap()
    assert.deepEqual(t.press({action:true},20),end)
    t.scene.reset()
    assert.deepEqual(t.snap(),initial)
  })
}
test('改口、延迟确认与取消不能偷偷扣券',()=>{
  const t=trial('story',true,{feel:'weight'})
  t.play(0)
  const repeated=t.indexOf(0),k=repeated?'right':'left'
  const before=t.snap().consequence
  assert.equal(t.press({[k]:true,action:true}).confirming,true)
  t.press({[repeated?'left':'right']:true});t.press({},14)
  assert.equal(t.snap().phase,'choice');assert.equal(t.snap().consequence.balance,1)
  assert.deepEqual(t.snap().consequence.ledger,before.ledger)
  const s=t.click(repeated)
  assert.equal(s.phase,'reply');assert.equal(s.consequence.preview.cost,1)
  assert.equal(s.consequence.balance,1)
  const revised=t.click(0)
  assert.equal(revised.phase,'choice')
  assert.equal(revised.revisions,s.revisions-1)
  assert.deepEqual(revised.consequence.ledger,before.ledger)
  assert.equal(revised.consequence.preview,null)
  t.click(repeated)
  t.scene.reset()
  assert.equal(t.snap().consequence.preview,null)
})
test('另一侧会立即失败时免收本次费用，不堵住唯一安全选项',()=>{
  const t=trial('story',true,{seed:25,difficulty:'hard'})
  for(const actor of [1,0,0])t.play(actor)
  const s=t.snap(),free=s.consequence.entries.find(e=>e.mercy)
  assert.equal(s.consequence.balance,0)
  assert.ok(s.options.find(o=>o.actor!==free.key).warning)
  assert.equal(free.cost,0)
  const result=t.play(free.key)
  assert.equal(result.status,'playing')
  assert.equal(result.score,4)
  assert.equal(result.consequence.balance,0)
  assert.equal(result.consequence.ledger.at(-1).mercy,true)
})
test('明确拒绝未经适配的路线、缺少身份的场景和错误开关',()=>{
  for(const e of ['story','quest','deck','drive']){
    const f=withConsequence(nativeStory)
    assert.throws(()=>f(cfg(e,{pattern:'switch'})),RangeError)
  }
  assert.throws(()=>withConsequence(nativeStory,1))
  assert.throws(()=>withConsequence(()=>({snapshot:()=>({status:'playing',phase:'choice'})}))(cfg('story')))
  assert.throws(()=>withConsequence(nativeStory)(cfg('quest')))
})
test('36 组跨皮肤手感难度和目标的完整路线，两模式均能达到终局',()=>{
  const worlds=['ink','neon','alpine','dusk'],counts={}
  for(const engine of ['story','quest'])for(let n=0;n<18;n++){
    const opts={world:worlds[n%4],feel:['flow','snap','weight'][n%3],
      difficulty:['easy','normal','hard'][Math.floor(n/3)%3],target:[3,5,7][(n+Math.floor(n/3))%3],seed:1+457*n}
    const t=trial(engine,true,opts)
    for(let i=0;i<opts.target;i++){
      const s=t.snap(),safe=s.options.filter(o=>o.consequence.allowed&&!o.warning)
      assert.ok(safe.length>0)
      const effort=o=>o.consequence.cost*2+(o.delta?.oil<0?1:0)
      const opt=safe.sort((a,b)=>effort(a)-effort(b))[0]
      const r=t.play(opt.consequence.key)
      assert.equal(r.score,i+1,JSON.stringify({engine,opts,i,status:r.status,reason:r.reason}))
      assert.ok([0,1].includes(r.consequence.balance))
    }
    assert.equal(t.snap().status,'won')
    counts[engine]=(counts[engine]||0)+1
  }
  evidence.push({counts})
  if(record)writeFileSync(new URL('./replay.json',import.meta.url),JSON.stringify(evidence,null,2)+'\n')
})

