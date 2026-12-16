// Local repeatable engine probes. No browser, picture, endpoint or saved recipe.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {games} from '../../fusion/weave/components.mjs'
import {decisionFor} from '../../studio/forge/decision.mjs'
import {scene,task,loss} from './scenes.mjs'
export const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const terms={
 drive:'加速 换向 短弯',jump:'助跑 折返 缺口',fly:'金环 高度 加速',traverse:'补油 蓝泉 绕泉',
 survive:'金光 青光 增援',circuit:'光源 齿轮 整列',story:'带路 改口 点灯',workshop:'建仓 预算 两杯',
 tactics:'红藤 落点 路边',deck:'能量 旧牌 连锁',collect:'家具 摆件 同款',duel:'蓄能 方向 正中',
 pulse:'长音 两边 圈心',stealth:'亮格 盖印 等灯',quest:'追星 默契 双收',idle:'双产 晶石 爆发',
 sport:'绿区 空当 绿区',merge:'相邻 皇冠 三枚',settle:'水塔 工坊 池塘',logic:'箱 踏板 整段',
 dispatch:'轻件 果仓 改派',deduce:'站钟 扣子 第一步',aim:'绿环 叶片 连拍'
}
const sets=[
 {seed:87,target:3,difficulty:'easy',feel:'flow',world:'alpine'},
 {seed:23,target:5,difficulty:'normal',feel:'snap',world:'neon'},
 {seed:921,target:7,difficulty:'hard',feel:'weight',world:'ink'}
]
const idle=Object.freeze({left:false,right:false,down:false,up:false,action:false})
const buttons=['right','action','up','action','left','down','action','right']
function trace(create,c,active){
 const s=create({...c})
 const initial=s.snapshot(),baseline=digest(initial)
 assert.equal(initial.status,'playing',c.engine)
 assert.ok(initial.hint,c.engine)
 const steps=[]
 for(let i=0;i<96;i++){
   const key=buttons[Math.floor(i/12)]
   s.step(1/60,active&&i%12<7?{...idle,[key]:true}:idle)
   if(i%12===6||i%12===11)steps.push(digest(s.snapshot()))
 }
 s.reset()
 assert.equal(digest(s.snapshot()),baseline,'reset '+c.engine+'.'+c.pattern)
 return {digest:digest(steps),hint:initial.hint}
}
export async function probe(){
 assert.deepEqual(Object.keys(terms).sort(),Object.keys(games).sort())
 const supported=[],tasks=new Set()
 for(const [engine,choices] of Object.entries(games)){
  const file=new URL('../../production/forge/'+engine+'/index.mjs',import.meta.url)
  const {createScene}=await import(file)
  const hash=digest(readFileSync(file,'utf8').replace(/\r\n/g,'\n'))
  const variants=[]
  for(const [i,pattern] of ['sweep','switch','pulse'].entries()){
    assert.ok(choices.variants[pattern])
    const key=engine+'.'+pattern,v={engine,pattern,key},card=scene(v)
    tasks.add(task(v))
    const term=terms[engine].split(' ')[i]
    const runs=sets.map(extra=>{
     const c={...extra,engine,pattern}
     const workbench=decisionFor(c)
     assert.ok(workbench?.move&&workbench.cost&&workbench.alternative,key)
     const a=trace(createScene,c,true),b=trace(createScene,c,false)
     return {term:JSON.stringify([workbench,a.hint,choices.variants[pattern]]).includes(term),
      changed:a.digest!==b.digest,signature:digest([a,b,workbench])}
    })
    assert.ok(runs.some(x=>x.term),key+' not in active studio controls: '+term)
    assert.ok(JSON.stringify([card,loss(v)]).includes(term),key+' not in fork: '+term)
    variants.push({pattern,term,label:card.label,different:runs.filter(r=>r.changed).length,signature:digest(runs)})
  }
  supported.push({engine,hash,variants})
 }
 const all=supported.flatMap(o=>o.variants)
 return {variants:all.length,distinctTasks:tasks.size,runs:all.length*sets.length,
  different:all.reduce((n,o)=>n+o.different,0),noChange:all.filter(o=>!o.different).map(o=>o.label),supported}
}
