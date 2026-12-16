// 下列选择仅用于合成测试，适配器不导入测试或场景。
import assert from 'node:assert/strict'
import {createScene as dispatch} from '../../../../production/forge/dispatch/index.mjs'
import {createScene as deduce} from '../../../../production/forge/deduce/index.mjs'
import {makeDriver as courier} from '../../../../production/forge/dispatch/tests/replay.mjs'
import {makeDriver as clerk} from '../../../../production/forge/deduce/tests/replay.mjs'
import {createGestures} from '../index.mjs'
export const scenes={dispatch,deduce},drivers={dispatch:courier,deduce:clerk}
export const engines=Object.keys(scenes),patterns=['sweep','switch','pulse']
export const worlds=['alpine','dusk','ink','neon'],feels=['snap','flow','weight']
export const levels=['easy','normal','hard'],targets=[3,5,7]
export const config=(engine,pattern='sweep',opts={})=>({engine,pattern,seed:42,target:5,world:'ink',feel:'flow',difficulty:'normal',...opts})
export const ticket=i=>[170+310*i,430],note=i=>[480,132+69*i],arrow=[731,286]
export const island=i=>[157+323*i,i===1?232:251]
export const boat=p=>[p.x,p.y]
export const dt=1/60
const names=['left','right','up','down','action']
const none=Object.fromEntries(names.map(k=>[k,false]))
export function planTap(c,s,input){
  const key=names.find(k=>input[k])
  if(!key)return null
  const id=(s.selected+(key==='left'?2:key==='right'?1:0))%3
  if(c.engine==='dispatch'){
    if(key==='up'){
      const p=s.crew.find(p=>p.line===id&&p.mode==='docked')
      return p?boat(p):null
    }
    return island(id)
  }
  return key==='up'?note((s.phase+2)%3):key==='down'?arrow:ticket(id)
}

export function desk(c){
  const create=scenes[c.engine]
  const scene=create(c),a=createGestures(c),keys=[],taps=[]
  const snap=()=>scene.snapshot()
  const tick=(n=1)=>{
    for(let i=0;i<n;i++){
      const state=a.pending()?snap():null
      const key=state?a.step(state):null
      if(key){
        const pressed=Object.keys(key)
        assert.equal(pressed.length,1);assert.ok(names.includes(pressed[0]))
        assert.equal(key[pressed[0]],true)
        keys.push([state.tick,pressed[0]])
      }
      scene.step(dt,key||none)
    }
    return snap()
  }
  const tap=(pt,accepted=true)=>{
    assert.ok(!a.pending())
    const s=snap(),n=keys.length
    const ok=a.tap(...pt,s)
    if(accepted)assert.ok(ok,JSON.stringify({c,pt,tick:s.tick,selected:s.selected,score:s.score,held:s.held}))
    taps.push([s.tick,...pt,ok])
    let frames=0
    while(a.pending()){assert.ok(++frames<=20);tick()}
    assert.ok(keys.length-n<=2)
    assert.ok(keys.slice(n).filter(([,k])=>!['left','right'].includes(k)).length<=1)
    return tick()
  }
  const finish=(strict=true)=>{
    const drive=drivers[c.engine](c)
    let s=snap()
    while(s.status==='playing'&&s.tick<7200){
      const pt=planTap(c,s,drive(s,s.tick+1))
      s=pt?tap(pt,strict):tick(s.settling||1)
    }
    assert.equal(s.status,'won',JSON.stringify({c,t:s.tick,score:s.score,feedback:s.feedback,reason:s.message}))
    return s
  }
  const replay=()=>{
    const twin=create(c),log=new Map(keys),end=snap()
    assert.equal(log.size,keys.length)
    for(let t=0;t<end.tick;t++)twin.step(dt,log.has(t)?{[log.get(t)]:true}:none)
    assert.deepEqual(twin.snapshot(),end)
    twin.reset();assert.deepEqual(twin.snapshot(),create(c).snapshot())
  }
  return {scene,a,snap,tick,tap,finish,replay,keys,taps}
}
