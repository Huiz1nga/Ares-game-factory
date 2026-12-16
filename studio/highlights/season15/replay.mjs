// 登记前也能逐条核对。直接挂原生播放器，不另写游戏循环。
import {clips} from './manifest.mjs'
import {moments} from './moments.mjs'
import {momentTime} from '../moments.mjs'
import {takeOver} from '../takeover.mjs'
import {channels} from '../model.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {mountPlayer} from '../../forge/host-player.mjs'
import {createGestures} from '../../forge/controls.mjs'
import {decorate} from '../../forge/finish.mjs'
const $=s=>document.querySelector(s)
const param=new URLSearchParams(location.search).get('clip')
const c=clips.find(x=>x.id===param)||clips[0],m=moments.get(c.id)
const film=$('#film'),stage=$('#stage'),join=$('#join'),back=$('#back'),retry=$('#retry')
let player
// 只读快照用于本目录的输入复验。
export const inspect=()=>player?.snapshot()
function display(play){
  stage.hidden=back.hidden=retry.hidden=!play
  film.hidden=join.hidden=play
  $('#cue').textContent=play?m.lead:m.tease
}
async function start(){
  for(const clip of clips){
    const link=document.createElement('a')
    link.href='?clip='+clip.id
    link.textContent=clip.id.slice(5)
    if(clip===c)link.setAttribute('aria-current','page')
    $('nav').append(link)
  }
  $('#caption').textContent=c.caption
  $('#byline').textContent='造场出品 · '+channels.get(c.author).name+' · '+c.tag+(c.note.includes('手选')?' · 编辑手选':'')
  $('#file').href='./recipes/'+c.id+'.json'
  for(const key of ['main','other'])$('#'+key).textContent=c[key]+'　'+c[key==='main'?'result':'alternative']
  film.poster=c.poster;film.src=c.video
  film.play().catch(()=>{})
  const timeline=await fetch('./timeline.json').then(r=>r.json())
  const config=readRecipe(c.recipe).config
  const {createScene}=await import('../../../production/forge/'+config.engine+'/index.mjs')
  const entry={id:c.id,recipe:c.recipe,ids:c.recipe.ids,config}
  const take=()=>{
    try{
      film.pause()
      const {scene,tick,frame}=takeOver(decorate(createScene,false),entry,timeline,momentTime(m))
      if(tick!==m.tick||frame!==m.frame||scene.snapshot().status!=='playing')throw Error('这一刻不能接手')
      player?.destroy()
      display(true)
      player=mountPlayer(stage,()=>scene,config,createGestures,{onStart(){}})
      stage.dataset.tick=tick
      stage.querySelector('[data-start]').textContent='接手游戏'
    }catch(e){$('#cue').textContent=e.message}
  }
  join.textContent='接手 '+(m.frame/30).toFixed(2)+' 秒这一刻'
  join.onclick=retry.onclick=take
  back.onclick=()=>{player?.destroy();player=null;display(false);film.currentTime=0;film.play().catch(()=>{})}
  display(false)
}
start().catch(e=>{$('#cue').textContent='载入失败，检查本机服务。'+e.message})
