// Preview only. The optional recipe is never taken from a draft or storage.
import {worldLayer} from './index.mjs'
import {makeDemo} from '../lens/index.mjs'
import {decorate} from '../finish.mjs'
import {createScene as story} from '../../../production/forge/story/index.mjs'
import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as idle} from '../../../production/forge/idle/index.mjs'
import {createScene as settle} from '../../../production/forge/settle/index.mjs'
import {createScene as circuit} from '../../../production/forge/circuit/index.mjs'
import {createScene as merge} from '../../../production/forge/merge/index.mjs'
import {createScene as tactics} from '../../../production/forge/tactics/index.mjs'
import {createScene as deck} from '../../../production/forge/deck/index.mjs'

const factories={story,workshop,idle,settle,circuit,merge,tactics,deck}
const names={engine:{story:'故事',workshop:'交易工坊',idle:'浮岛经营',settle:'建造',circuit:'机关连线',merge:'果子合并',tactics:'战棋',deck:'卡牌'},
  world:{neon:'夜城',ink:'水墨',alpine:'雪岭',dusk:'沙海'},
  pattern:{sweep:'变体一',switch:'变体二',pulse:'变体三'},
  look:{base:'原始画面',paper:'纸面',pixel:'像素',noir:'暗调'}}
const q=id=>document.getElementById(id)
const slider=q('timeline'),button=q('play'),a=q('old').getContext('2d'),b=q('candidate').getContext('2d')
const params=new URLSearchParams(location.search)
let pair,clip,cursor,animation=0,matched=false
for(const [id,rows] of Object.entries(names)){
  for(const [key,title] of Object.entries(rows))q(id).add(new Option(title,key))
  if(Object.hasOwn(rows,params.get(id)))q(id).value=params.get(id)
  q(id).onchange=prepare
}
function stop(){
  cancelAnimationFrame(animation);animation=0
  button.textContent=cursor===clip.frames?'重播':'播放'
}
function show(tick){
  if(tick<cursor){pair.forEach(s=>s.reset());cursor=0}
  while(cursor<tick){
    const keys=clip.keys(cursor++)
    for(const s of pair)s.step(1/60,keys)
  }
  pair[0].draw(a);pair[1].draw(b)
  const values=pair.map(s=>clip.metric(s.snapshot()))
  slider.value=cursor
  q('time').textContent=(cursor/60).toFixed(2)+' / '+(clip.frames/60).toFixed(2)+' 秒'
  q('feedback').textContent=matched?(values[0]===values[1]?'两版当前读数相同　'+values[0]:'A '+values[0]+'　B '+values[1]):
    '未找到可安全替换的背景，B 保留引擎底图。'
}
function prepare(){
  cancelAnimationFrame(animation)
  const config={feel:'flow',seed:4317,difficulty:'normal',target:5}
  for(const id of Object.keys(names))if(q(id).value!=='base')config[id]=q(id).value
  const create=factories[config.engine]
  // B replaces only the scenery. Disable legacy vista for this side before grading.
  function candidate(core){
    const real=create(core),layer=worldLayer(core,real)
    q('label').textContent=layer.summary
    return {...real,draw(ctx){matched=layer.draw(ctx,real.snapshot(),cursor/60)}}
  }
  pair=[decorate(create,'legacy')(config),decorate(candidate,false)(config)]
  clip=makeDemo(config);cursor=0;slider.max=clip.frames
  q('guide').textContent=clip.guide+' 拖动进度查看同一时刻。'
  show(0);stop()
}
slider.oninput=()=>{show(+slider.value);stop()}
button.onclick=()=>{
  if(animation){stop();return}
  if(cursor===clip.frames)show(0)
  button.textContent='暂停'
  const origin=performance.now()-cursor*1000/60
  function frame(now){
    const t=Math.min(clip.frames,Math.max(cursor,Math.floor((now-origin)*.06)))
    if(t!==cursor)show(t)
    if(cursor===clip.frames)stop()
    else animation=requestAnimationFrame(frame)
  }
  animation=requestAnimationFrame(frame)
}
prepare()
