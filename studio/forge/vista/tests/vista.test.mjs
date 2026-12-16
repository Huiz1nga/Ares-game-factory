import {test} from 'node:test'
import assert from 'node:assert/strict'
import {vistaFor} from '../index.mjs'

const cfg=(engine,world,pattern)=>({engine,world,pattern,seed:8073,target:5,difficulty:'normal',feel:'snap'})
const worlds=['ink','neon','alpine','dusk']
test('仅对已核实的静态构图返回远景，未知配置不回落至任意世界',()=>{
  let n=0
  for(const engine of ['drive','sport','logic','collect','tactics','fly','unknown'])
    for(const world of worlds)
      for(const pattern of ['sweep','switch','pulse']){
        const config=Object.freeze(cfg(engine,world,pattern))
        const view=vistaFor(config)
        const supported=engine==='tactics'||engine==='logic'||engine==='sport'&&pattern==='pulse'||
          engine==='collect'&&(pattern==='pulse'||world==='ink')
        if(!supported){assert.equal(view,null);continue}
        n++
        assert.equal(typeof view.summary,'string')
        assert.ok(view.summary.length>3)
        assert.deepEqual(Object.keys(view).sort(),['draw','summary'])
        const unreachable=new Proxy({},{get(){throw Error('must not draw')}})
        view.draw(unreachable,null)
        view.draw(unreachable,{pattern:'mismatch'})
        if(engine==='logic')view.draw(unreachable,{pattern,status:'won'})
        if(engine==='sport')view.draw(unreachable,{pattern,status:'playing',phase:'result',last:{ok:true}})
      }
  assert.equal(n,34)
  for(const unknown of [null,{},undefined,cfg('logic','unknown','pulse'),cfg('collect','ink','free')])
    assert.equal(vistaFor(unknown),null)
})
test('每个完整世界组的远景说明各不相同',()=>{
  for(const engine of ['sport','logic','collect','tactics']){
    assert.equal(new Set(worlds.map(w=>vistaFor(cfg(engine,w,'pulse')).summary)).size,4)
  }
})
test('几何保守界限，包含悬浮灯晕、球光晕与战棋边列特效',()=>{
  // 对应 collect 的 48px 物件抛物线、75px 灯晕与 14px 上提。
  assert.ok(173-48-1.04*75>44&&181-48-1.14*75>44)
  for(const [start,k,limit] of [[151,.89,54],[157,1.08,54],[189,1.32,68]]){
    assert.ok(start-19-k*75>limit)
    for(let i=0;i<=3600;i++){
      const t=i/3600
      const y=start+(412-start)*t*t*(3-2*t)-48*Math.sin(Math.PI*t)
      assert.ok(y-75*k*(1-.46*t)>limit)
    }
  }
  const t=1+(2.5+19/60)/12.4
  const y=423-239*1.82*t/(1+.82*t)-.078*54/(1+.82*t)
  assert.ok(y-36>94&&184-78-4>94)
  assert.ok(480-3*(92+1.8*4)-64-7>96)
})
