// 只读工作台公开模块。两段只用五个布尔按键或对应整数，不接手场景存档。
import {createScene as roster} from '../../../production/forge/roster/index.mjs'
import {createScene as pulse} from '../../../production/forge/pulse/index.mjs'
import {compareInputs,unpack} from './index.mjs'
export const factories={roster,pulse}
const config=(engine,seed)=>({engine,pattern:'sweep',world:engine==='roster'?'alpine':'neon',feel:'flow',difficulty:'normal',seed,target:3})
const move=(from,to)=>[0,2,1][(to-from+3)%3]
export const defaults={roster:226,pulse:801}
export function plan(engine,seed=defaults[engine],feel='flow',difficulty='normal'){
  const c={...config(engine,seed),feel,difficulty}
  const scene=factories[engine](c)
  const initial=scene.snapshot()
  let frames,edits,title,point,description
  if(engine==='roster'){
    const lead=initial.next[0],reserve=initial.current.find(id=>id!==lead)
    const toward=move(reserve,lead)
    const dir=toward===2?'右':'左'
    const spare=initial.players[reserve].skill,needed=initial.players[lead].skill
    title='下轮，谁要休息？'
    description='第一轮两人都能得分。A 先派'+spare+'，B 按一次'+dir+'改派'+needed+'。第二轮只需要'+needed+'。'
    frames=new Uint8Array(182)
    point=32
    frames[7]=move(initial.selected,reserve)
    frames[63]=16
    frames[113]=toward
    frames[147]=16
    edits=[
      {name:'提前换人',tick:point,mask:toward,why:'第 32 帧按'+dir+'。两队的后续动作相同。'},
      {name:'出场后换',tick:78,mask:toward,why:'等第一轮结算后再按'+dir+'。本轮轮休名单不变。'},
      {name:'只按上',tick:point,mask:4,why:'向上键不用于本局换人，应当没有玩法结果。'},
      {name:'完全相同',tick:point,mask:frames[point-1],why:'不改变任何按键，作同局对照。'}
    ]
  }else{
    const n=initial.next
    const release=n.end-initial.earlyTicks
    point=release-1
    title='松早一帧，会少什么？'
    description='A 在尾拍允许的第一帧松开。B 可以提前一帧、延长一帧或只改方向键。第二个长音都按正拍完成。'
    const inputs=[]
    let second
    for(let i=1;i<=850;i++){
      const snap=scene.snapshot(),note=snap.next
      if(note?.id===1)second=note
      const key=!!note&&i>=note.start&&i<(note.id===0?release:note.end)&&note.id<2
      const mask=key?16:0
      inputs.push(mask)
      scene.step(1/60,unpack(mask))
      if(second&&i>=second.end+20)break
    }
    if(!second)throw new Error('未找到第二个长音')
    frames=Uint8Array.from(inputs)
    edits=[
      {name:'早松一帧',tick:point,mask:0,why:'B 在第 '+point+' 帧松开，早于允许边界。'},
      {name:'多按一帧',tick:release,mask:16,why:'B 按到第 '+release+' 帧再多等一帧松开。观察两边结算顺序。'},
      {name:'只加方向',tick:point,mask:17,why:'同一长音加按左键，观察是否被判成结果变化。'},
      {name:'完全相同',tick:point,mask:frames[point-1],why:'同一时刻、相同按键的对照。'}
    ]
  }
  scene.dispose?.()
  return {config:c,title,description,frames,edits,point}
}
export function branch(p,edit=p.edits[0]){
  if(!Number.isInteger(edit.tick)||edit.tick<1||edit.tick>p.frames.length)throw new RangeError('编辑帧超出范围')
  unpack(edit.mask)
  if(!Number.isInteger(edit.mask))throw new TypeError('请输入单帧掩码')
  const a=p.frames.slice(),b=a.slice()
  b[edit.tick-1]=edit.mask
  return {a,b,report:compareInputs(factories[p.config.engine],p.config,a,b)}
}
export function showAt(p,frames,tick){
  if(!Number.isInteger(tick)||tick<0||tick>frames.length)throw new RangeError('非法停点')
  const scene=factories[p.config.engine](p.config)
  for(let n=0;n<tick;n++)scene.step(1/60,unpack(frames[n]))
  return scene
}

// 只导出可复演的按键与配置，重新比较时重新生成观察结果。
export function tapes(p,branchResult){
  const tape=frames=>({config:{...p.config},hz:60,startTick:0,frames:Array.from(frames)})
  return {version:1,left:tape(branchResult.a),right:tape(branchResult.b)}
}
