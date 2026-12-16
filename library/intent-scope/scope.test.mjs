import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {scopeIntent} from './index.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const cases=JSON.parse(read('examples.json'))
const extra=JSON.parse(read('explore.json'))

function contract(raw){
  const v=scopeIntent(raw)
  assert.deepEqual(v,scopeIntent(raw))
  assert.equal(v.raw,raw)
  let pos=0
  for(const [i,p] of v.parts.entries()){
    assert.equal(p.id,i)
    assert.ok(p.start>=pos&&p.end>p.start&&p.end<=raw.length,raw)
    assert.equal(raw.slice(p.start,p.end),p.text)
    assert.ok(['keep','avoid','context','uncertain'].includes(p.stance))
    pos=p.end
  }
  for(const k of ['keep','avoid','uncertain'])assert.deepEqual(v[k],v.parts.filter(p=>p.stance===k).map(p=>p.text))
  assert.equal(v.kind,v.questions[0]?.kind||'none')
  assert.equal(v.needsReview,Boolean(v.avoid.length||v.questions.length))
  assert.equal(v.candidateText,v.kind==='none'?v.keep.join('，'):null)
  for(const q of v.questions){
    assert.ok(q.choices.length>=2&&Array.from(q.question).length<=26)
    assert.equal(new Set(q.choices.map(c=>c.value)).size,q.choices.length)
    for(const c of q.choices){
      assert.ok(c.text&&Array.from(c.text).length<=20)
      for(const id of c.parts)assert.ok(q.parts.includes(id)&&v.parts[id])
      assert.ok(!('selected' in c)&&!('engine' in c)&&!('supported' in c))
    }
  }
  return v
}
test('原始句子和判据哈希保持不变',()=>{
  for(const line of read('locked.sha256').trim().split(/\r?\n/)){
    const [hash,file]=line.split('  ')
    assert.ok(['criteria.md','examples.json'].includes(file))
    assert.equal(createHash('sha256').update(read(file)).digest('hex'),hash)
  }
  assert.equal(cases.length,64)
})
test('预先固定的范围、肯否定和追问类型逐条一致',()=>{
  const failures=[]
  for(const c of cases){
    const p=contract(c.text)
    const issue=[
      p.kind!==c.ask&&p.kind+' ≠ '+c.ask,
      ...c.yes.filter(k=>!p.keep.some(x=>x.includes(k))),
      ...c.no.filter(k=>!p.avoid.some(x=>x.includes(k))),
      !c.no.length&&p.avoid.length&&'多余的否定',
      ...p.avoid.filter(x=>!c.no.some(k=>x.includes(k)))
    ].filter(Boolean)
    if(issue.length)failures.push([c.text,issue])
  }
  assert.deepEqual(failures,[])
})
test('额外探索句只检查结构、来源、选择可追溯，不当作正确率',()=>{
  for(const text of extra)contract(text)
})
test('移动否定分句、切换领域和标点，不让限制泄入正向查询',()=>{
  const ops=['调试音量','管理车队','解读信号','栽种果树','滑行绕桩','布置街道','预测潮汐','弹奏手鼓']
  const blocks=['联网','自动保存','开箱','每日任务','体力消耗','等级压制']
  for(const a of ops)for(const b of blocks)for(const verb of ['不需要','不想要','别用','禁止','去掉']){
    for(const s of ['我要'+a+'，'+verb+b,verb+b+'；只想'+a,'想'+a+'但是'+verb+b]){
      const r=contract(s)
      assert.equal(r.kind,'none',s)
      assert.ok(r.candidateText.includes(a)&&!r.candidateText.includes(b),s)
      assert.deepEqual(r.avoid,[b],s)
      assert.equal(r.needsReview,true)
    }
  }
})
test('同一要求反向出现必须停下，差别、引用、不同角色不硬判',()=>{
  for(const x of ['传送','自动补货','雨天','守塔','播放语音']){
    const c=contract('保留'+x+'，不过禁止'+x)
    assert.equal(c.kind,'conflict')
    assert.deepEqual(c.choices.slice(0,2).map(a=>c.parts[a.parts[0]].stance),['keep','avoid'])
  }
  for(const s of ['不要自动修桥，必须修桥','画面要水墨，手感不要水墨','我想看看《别选、别动》里面的配色','我喜欢“禁止沉默”这句话'])assert.equal(contract(s).kind,'none',s)
})
test('不同范围的问题可并存，结构不依赖具体作品名称',()=>{
  const seq=contract('我想先堆雪人再挂铃铛，别每回都摇铃。')
  assert.deepEqual(seq.questions.map(q=>q.kind),['scope','sequence'])
  for(const x of ['装货','调度信号','浇水']){
    assert.equal(contract('别去掉'+x).kind,'scope')
    assert.equal(contract('不要只做'+x).kind,'scope')
    assert.equal(contract('想要没有闪光的'+x).keep.at(-1),x)
    assert.equal(contract('能不能做'+x).kind,'none')
  }
  assert.equal(contract('别参考《写到一半，只要晴天').kind,'scope')
  assert.equal(contract('我想要'+('航海'.repeat(700))+'，不要记分').kind,'scope')
  assert.throws(()=>scopeIntent({}),TypeError)
  for(const text of ['','我想玩🏝️，别带充值','abc\n不要登录\t','《One，two》里的“先别动”','否'.repeat(1199),'我'.repeat(1198)+'跳','先'.repeat(300)+'铃','🙂'.repeat(610)])contract(text)
})

test('动词首字、修饰语、近似冲突与精确冲突分开处理',()=>{
  assert.deepEqual(contract('想赛艇，不要加速').avoid,['加速'])
  assert.deepEqual(contract('我想玩不联机的赛车').keep,['赛车'])
  assert.equal(contract('先画线再发车，发车以后不要暂停').kind,'scope')
  for(const family of ['种田','钓鱼','经营','跑步','射门','开店']){
    const r=contract('我想'+family+'挑战，但别用'+family+'类玩法')
    assert.equal(r.kind,'scope')
    assert.equal(r.candidateText,null)
    assert.equal(contract('要'+family+'，不需要'+family+'教程').kind,'none')
    assert.equal(contract('不要'+family+'，但是我要'+family).kind,'conflict')
    assert.equal(contract('我喜欢'+family+'不要那个').kind,'scope')
  }
})
test('固定种子的连接词、引号、否定交叉只检验结构和引用，不代替语义验收',()=>{
  const words=['我要','我希望','操控','画面','想','排除','配色','限定','但是','不要太多','不需要','能不能','先','做饭','和','再','🎨','或','自动','不是','难关','不联机的','，','、','。','《不要走》','“换成我”','不要那个','给我','不想','也想','之后','然后','一起',' ','禁止','|','...','别用','飞行','方向','；','不过','换成','加速']
  let seed=52791
  for(let i=0;i<1000;i++){
    let phrase=''
    for(let j=0;j<9;j++){
      seed=Math.imul(1664525,seed)+1013904223>>>0
      phrase+=words[seed%words.length]
    }
    contract(phrase)
  }
})

test('跨标点的先后、显式替换和并行要求',()=>{
  for(const s of ['我想先捡叶子，再泡茶','让小熊先摘果子，再踩到篮子里','先挖土，之后再埋种子']){
    const p=contract(s)
    assert.equal(p.kind,'sequence')
    assert.equal(p.keep.length,2)
  }
  const swap=contract('帮我把种花换成画画')
  assert.deepEqual(swap.keep,['画画'])
  assert.deepEqual(swap.avoid,['种花'])
  assert.equal(contract('我想养猫和开店').kind,'compound')
})
