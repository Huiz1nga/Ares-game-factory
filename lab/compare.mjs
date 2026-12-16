import {mount} from '../production/index.mjs'
const change={calm:['pace','calm','brisk'],brisk:['pace','brisk','calm'],forgiving:['forgiving',true,false],strict:['forgiving',false,true],short:['target',3,7],long:['target',7,3],mint:['palette','mint','dusk'],neon:['palette','neon','dusk'],ink:['palette','ink','dusk'],dusk:['palette','dusk','neon']}
const names={route:'选航道和速度',garden:'按单装篮发货',grid:'走格子找晶石',chain:'连续得分两次，抵消下一次失误',calm:'增加容许时间或可用步数',brisk:'缩短过关时间或减少可用步数',forgiving:'失误能补救两次',strict:'失误立即结束',short:'三次达标',long:'七次达标',mint:'换成薄荷绿',neon:'换成霓虹色',ink:'换成墨色',dusk:'换成暮色'}
export function tryMoment(tag,preferred){
 if(!Object.hasOwn(names,tag))return
 const main=['route','garden','grid'].includes(tag)
 const dialog=document.createElement('dialog')
 dialog.className='zc-slice'
 dialog.setAttribute('aria-label','造场互动示意')
 dialog.innerHTML='<div class="slice-head"><strong>'+names[tag]+'</strong><button type="button" class="soft">返回 ×</button></div><p>造场原创玩法示意 · '+(main?'可按下方按钮操作':'切换版本将重新开局')+'</p><div class="switcher"></div><div class="sample-player"></div>'
 document.body.append(dialog)
 let instance
 const host=dialog.querySelector('.sample-player'),switcher=dialog.querySelector('.switcher')
 const engine=main?tag:tag==='chain'?'grid':preferred||'route'
 function run(enable){
  instance?.destroy()
  const params={palette:'dusk',pace:'calm',target:3,forgiving:tag!=='chain'}
  if(change[tag]){const [k,value,compare]=change[tag];params[k]=enable?value:compare}
  instance=mount(host,{engine,params,chain:tag==='chain'&&enable})
  for(const b of switcher.children)b.setAttribute('aria-pressed',String(b.dataset.on===String(enable)))
 }
 if(!main)for(const [n,on] of [['带上这一项',true],['换成对照版',false]]){
  const b=document.createElement('button');b.textContent=n;b.dataset.on=String(on)
  b.className='choice';b.onclick=()=>run(on);switcher.append(b)
 }
 dialog.querySelector('.slice-head button').onclick=()=>dialog.close()
 dialog.addEventListener('close',()=>{instance?.destroy();dialog.remove()},{once:true})
 dialog.showModal();run(true)
}
