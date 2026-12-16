// 内部合成输入。只读场景快照，所有变更都经原始五键。
import assert from 'node:assert/strict'
export const engines=['drive','jump','fly','aim','pulse','stealth','collect','merge','circuit']
export const modes=['sweep','switch','pulse']
export const config=(engine,pattern,options={})=>({engine,pattern,difficulty:'normal',feel:'flow',target:5,world:'ink',seed:42,...options})
const bases={},modules={}
for(const name of engines){
  const path='../../../../production/forge/'+name+'/'
  bases[name]=(await import(path+'index.mjs')).createScene
  if(!['drive','circuit'].includes(name))modules[name]=await import(path+'tests/replay.mjs')
}
const keys=['left','right','up','down','action']
export const pads=Array.from({length:32},(_,n)=>Object.freeze(Object.fromEntries(keys.map((k,i)=>[k,!!(n&1<<i)]))))
const encode=k=>keys.reduce((n,x,i)=>n+(k[x]?1<<i:0),0)
export const dt=1/60
export function desk(c){
  const scene=bases[c.engine](c),tape=[],marks={}
  const helpers=modules[c.engine],pilot=helpers?.makeDriver?.(c)
  let s=scene.snapshot(),t=0
  function step(k={}){
    assert.equal(s.status,'playing')
    assert.ok(t<7200,'输入脚本超出上限')
    const mask=encode(k)
    if(tape.at(-1)?.[0]===mask)tape.at(-1)[1]++
    else tape.push([mask,1])
    scene.step(dt,pads[mask]);t++
    s=scene.snapshot()
    return s
  }
  function wait(stop,choose=()=>({}),limit=4800){
    const end=t+limit
    while(!stop(s)&&s.status==='playing'&&t<end)step(choose(s,t+1))
    if(!stop(s)&&s.status==='playing')throw Error('未出现预期操作时机')
    return s
  }
  function tap(key){
    step({[key]:true})
    if(s.status==='playing')step()
  }
  function move(cell){
    assert.ok(Number.isInteger(cell))
    for(let n=0;n<20&&s.cursor!==cell;n++){
      const dx=cell%s.cols-s.cursor%s.cols
      tap(dx?(dx>0?'right':'left'):cell>s.cursor?'down':'up')
    }
    assert.equal(s.cursor,cell)
  }
  function pick(cell){
    move(cell);tap('action')
    if(s.animating)wait(z=>!z.animating)
  }
  function mark(label,metrics={}){
    assert.ok(!Object.hasOwn(marks,label))
    return marks[label]={frame:t,score:s.score,status:s.status,...metrics}
  }
  function verify(){
    const twin=bases[c.engine](c)
    for(const [mask,n] of tape)for(let i=0;i<n;i++)twin.step(dt,pads[mask])
    assert.deepEqual(twin.snapshot(),s)
  }
  return {get s(){return s},get t(){return t},step,tap,pick,move,wait,mark,verify,tape,marks,helpers,pilot}
}
export const round=n=>Math.round(n*1000)/1000
export const near=(s,i,j)=>Math.abs(i%s.cols-j%s.cols)+Math.abs(Math.floor(i/s.cols)-Math.floor(j/s.cols))===1
export const neighbors=(s,i)=>[i-1,i+1,i-s.cols,i+s.cols].filter(j=>j>=0&&j<s.board.length&&near(s,i,j))
