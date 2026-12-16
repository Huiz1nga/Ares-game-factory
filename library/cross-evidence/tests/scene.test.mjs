// Exercise the real scene via public controls. No scene internals or saved evaluations.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createScene} from '../../../production/forge/deduce/index.mjs'
import {extractText} from '../extract.mjs'

const descriptions=[
  '你要比较出发时间和到站时间，按时间差排除不可能的列车，确定正确的车次。',
  '你需要核对证言与照片，排除不符的嫌疑人。',
  '从起点逐站追踪下一站，经多次中转推断最终目的地。'
]
function decision(state){
  const {pattern,options,clue:c,phase,proof}=state
  if(pattern==='pulse'){
    const from=phase===0?c.origin:proof[phase-1]
    const line=c.reverse?c.route[2-phase]:c.route[phase]
    return c.reverse?options.findIndex(o=>o.to[line]===from):options[from].to[line]
  }
  if(phase===2)return options.findIndex((_,i)=>!proof.includes(i))
  const ok=options.map(o=>{
    if(pattern==='sweep'){
      if(!phase)return o.depart>=c.dial+c.correction&&o.depart<=c.dial+c.correction+c.wait
      return c.arrivalRule==='latest'?o.depart+o.minutes<=c.arrival:o.depart+o.minutes>=c.arrival
    }
    if(!phase)return c.shapeRule==='except'?!c.marks.includes(o.mark):c.marks.includes(o.mark)
    const n=o.stripes
    return {odd:n%2===1,even:n%2===0,except:n!==c.stripes,either:c.pair?.includes(n),
      max:n<=c.stripes,min:n>=c.stripes}[c.stripeRule]
  })
  assert.equal(ok.filter(Boolean).length,2,'each rule removes one station')
  assert.ok(!proof.includes(ok.indexOf(false)),'steps must exclude different stations')
  return ok.indexOf(false)
}
for(const [i,text] of descriptions.entries()){
  const pattern=['sweep','switch','pulse'][i]
  test(pattern+' · real scene / 3 difficulties × 6 variations / decisions and no-input control',()=>{
    assert.equal(extractText(text)[0]?.pattern,pattern)
    for(const difficulty of ['easy','normal','hard'])for(let seed=43;seed<49;seed++){
      const scene=createScene({engine:'deduce',pattern,difficulty,seed,world:'ink',feel:'flow',target:3})
      const step=key=>scene.step(1/60,key?{[key]:true}:{})
      const press=key=>{step(key);step()}
      const current=()=>scene.snapshot()
      assert.equal(current().pattern,pattern)
      for(let j=0;j<600;j++)step()
      assert.equal(current().score,0)
      assert.equal(current().phase,0)
      assert.equal(current().status,'playing')
      press('up')
      press('action')
      assert.equal(current().score,0,'cannot skip the proof')
      assert.equal(current().phase,0)
      for(let score=0;score<3;score++){
        if(current().settling)press('action')
        for(let phase=0;phase<3;phase++){
          assert.equal(current().phase,phase)
          const dest=decision(current())
          assert.ok(dest>=0&&dest<3)
          for(let tries=0;tries<2&&current().selected!==dest;tries++)press('right')
          assert.equal(current().selected,dest)
          press('action')
          assert.equal(current().score,score+Number(phase===2))
          assert.equal(current().errors,0)
        }
      }
      assert.equal(current().status,'won')
    }
  })
}
