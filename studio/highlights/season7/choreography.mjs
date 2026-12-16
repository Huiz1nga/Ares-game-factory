// 独立场景演示。格子和航点只决定镜头里的按键，游戏状态全部来自公开接口。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export const base=path=>new URL(path,import.meta.url)
export const read=path=>JSON.parse(readFileSync(base(path)))
export const hash=b=>createHash('sha256').update(b).digest('hex')
export const digest=obj=>hash(JSON.stringify(obj))
export const specs=read('./requirements.json')
export const configOf=({engine,pattern,world,feel,difficulty,seed,target})=>({engine,pattern,world,feel,difficulty,seed,target})
export const bits=['left','right','up','down','action']
export const decode=m=>Object.fromEntries(bits.map((k,i)=>[k,Boolean(m&1<<i)]))
export function pack(keys){
  const runs=[]
  for(const m of keys)if(runs.at(-1)?.[0]===m)runs.at(-1)[1]++
  else runs.push([m,1])
  return runs
}
export const expand=runs=>runs.flatMap(([m,n])=>Array(n).fill(m))
export async function play(spec,other=false){
  const config=configOf(spec)
  const modulePath='production/forge/'+config.engine+'/index.mjs'
  const bytes=readFileSync(base('../../../'+modulePath))
  const {createScene}=await import('data:text/javascript;base64,'+bytes.toString('base64'))
  const g=createScene(config),states=[g.snapshot()],inputs=[],marks={},events=[]
  const state=()=>states.at(-1)
  function hold(mask,count=1){
    assert.ok(count>=0&&Number.isInteger(count)&&inputs.length+count<3600)
    for(let k=0;k<count;k++){
      const old=state()
      assert.equal(old.status,'playing')
      g.step(1/60,decode(mask))
      const s=g.snapshot()
      states.push(s);inputs.push(mask)
      if(s.serial!==old.serial)events.push([s.tick,s.event,s.score,s.lastCell??s.message])
    }
  }
  const mark=name=>{
    if(inputs.length%2)hold(0)
    assert.equal(marks[name],undefined)
    marks[name]=inputs.length
  }
  const tap=(mask,space=14)=>{hold(mask);hold(0,space-1)}
  const cell=(id,gap=11)=>{
    const {cols,selected}=state()
    const dx=id%cols-selected%cols,dy=Math.floor(id/cols)-Math.floor(selected/cols)
    for(let j=0;j<Math.abs(dx);j++)tap(dx<0?1:2,gap)
    for(let j=0;j<Math.abs(dy);j++)tap(dy<0?4:8,gap)
    assert.equal(state().selected,id)
  }
  const build=(ids,gap=11)=>{for(const dest of ids){cell(dest,gap);tap(16,16)}}
  const waitGift=()=>{
    const n=state().remaining
    assert.ok(n>0)
    hold(0,n+20)
  }
  function sail(x,y,reach=15){
    for(let n=0;n<200;n++){
      const s=state(),dx=x-s.x,dy=y-s.y
      if(Math.hypot(dx,dy)<=reach)return
      const m=(Math.abs(dx)>6?(dx<0?1:2):0)|(Math.abs(dy)>6?(dy<0?4:8):0)
      hold(m)
    }
    throw Error('航点不可达 '+[x,y,state().x,state().y])
  }
  const visit=(id,r=27)=>{
    const p=state().sites[id]
    sail(p.x,p.y,r)
    assert.equal(state().near,id)
  }
  const pick=(id)=>{visit(id);tap(16,9);assert.equal(state().event,'pick')}
  function bank(){
    const {home,returns}=state()
    sail(home.x,home.y,24)
    hold(0,Math.max(0,state().unloadFrames-state().dock)+16)
    assert.equal(state().returns,returns+1)
  }
  const {engine,pattern}=config
  if(engine==='construct'){
    if(pattern==='sweep'){
      build([15]);cell(8);tap(16);cell(14);tap(16);waitGift()
      build([9,10,11],10);cell(4);tap(16);cell(8)
      mark('handoff');hold(0,20)
      if(other){cell(14);tap(16,40)}
      else{tap(16);waitGift();mark('landed');cell(18);tap(16);cell(4);tap(16);waitGift()}
    }else if(pattern==='switch'){
      build([16,9,11,17],14);cell(10);tap(16,26)
      mark('handoff');hold(0,21)
      if(other){tap(16,40)}
      else{cell(11,19);tap(16,28);cell(10,19);tap(16);waitGift();mark('landed')}
    }else{
      build([16,17,18,19,27,33,32,31,30])
      cell(23);tap(16,22);cell(27,14)
      mark('handoff');hold(0,16)
      if(other){cell(26,20);tap(16,38)}
      else{tap(16,24);cell(26,20);tap(16,24);cell(23,13);tap(16);waitGift();mark('landed')}
    }
  }else{
    if(pattern==='sweep'){
      pick(0);sail(419,198);visit(3);tap(16,25)
      assert.equal(state().event,'full')
      mark('handoff');hold(0,12)
      if(other){sail(480,148,24);hold(0,6);visit(3);tap(16,28)}
      else{bank();pick(3);bank();mark('landed')}
    }else if(pattern==='switch'){
      pick(0);pick(1);bank()
      mark('handoff');hold(0,13);pick(4);if(!other)pick(5);bank()
      mark('landed')
    }else{
      sail(142,198);sail(123,341);visit(2);mark('handoff')
      hold(0,other?2:Math.max(0,228-state().tick));pick(2)
      sail(70,325);sail(120,208);bank()
      mark('landed')
    }
  }
  hold(0,36)
  return {config,states,inputs,marks,events,createScene,modulePath,moduleHash:hash(bytes)}
}
