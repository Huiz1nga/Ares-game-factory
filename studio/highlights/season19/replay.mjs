// 登记前也能逐条核对。直接挂原生播放器，不另写游戏循环。
import {clips} from './manifest.mjs'
import {goals} from './goals.mjs'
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
const goal=goals.find(g=>g.id===c.id)
const badge=$('#challenge')
function showGoal(state='ready'){
  if(badge.dataset.state===state)return
  badge.dataset.state=state
  badge.textContent=state==='fresh'?'已从头开局，点「重试这一刻」回到片中。':
    (state==='done'?'做到了！':state==='miss'?'这次没达成 · ':'小挑战 · ')+goal.title
}
// 只读快照用于本目录的输入复验。
export const inspect=()=>player?.snapshot()
function display(play){
  stage.hidden=back.hidden=retry.hidden=!play
  film.hidden=join.hidden=play
  $('#cue').textContent=play?m.lead:m.tease
  showGoal()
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
  $('#byline').textContent='造场出品 · '+channels.get(c.author).name+' · '+c.topic+(c.note.includes('作者改编')?' · 编辑改编':c.note.includes('手选')?' · 编辑手选':'')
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
      const {scene,tick,frame}=takeOver(decorate(createScene,true),entry,timeline,momentTime(m))
      if(tick!==m.tick||frame!==m.frame||scene.snapshot().status!=='playing')throw Error('这一刻不能接手')
      player?.destroy()
      display(true)
      const before=scene.snapshot()
      let fresh=false,result=null
      player=mountPlayer(stage,()=>scene,config,createGestures,{onStart(){}},null,s=>{
        fresh||=(s.tick??Math.round(s.time*60))<m.tick
        result??=goal.test(s,before)?'done':goal.miss(s,before)||s.status==='lost'?'miss':null
        showGoal(fresh?'fresh':result||'ready')
      })
      stage.dataset.tick=tick
      stage.querySelector('[data-start]').textContent='接手游戏'
    }catch(e){$('#cue').textContent=e.message}
  }
  join.textContent='接手 '+(m.frame/30).toFixed(2)+' 秒这一刻'
  join.onclick=retry.onclick=take
  back.onclick=()=>{player?.destroy();player=null;display(false);film.currentTime=0;film.play().catch(()=>{})}
  const button=$('#portable'),tip=$('#tip')
  button.disabled=false
  button.onclick=async()=>{
    button.disabled=true
    try{
      const [{makePortable},{decodeStep},links]=await Promise.all([
        import('../portable/index.mjs'),import('../portable/transfer.mjs'),fetch('./links.json').then(r=>r.json())
      ])
      const point=decodeStep(links.find(row=>row.id===c.id)?.fragment,config)
      const {batonKit}=await import('../portable/baton.mjs')
      const opened=batonKit().open(decorate(createScene,true),config,point)
      if(!opened||opened.count!==m.tick)throw Error('接手点与配方不符')
      const {choicesFor}=await import('../portable/choice/index.mjs')
      const {fork,goals:judge,data}=choicesFor(config)
      const kit=batonKit(),create=decorate(createScene,true)
      const turn=fork.pick(create,config,kit,data,point)
      const task=turn?.id===c.id&&judge.list({create,c:config,kit,fork,turn,point,extra:data.extra}).find(g=>g.key===goal.key)
      if(!task)throw Error('当前片库未核实这道题，请下载原配方。')
      const {html,filename}=await makePortable(c.recipe,undefined,{point,ticket:task.ticket})
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
      a.download=filename
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),20000)
      tip.textContent='已生成离线版。打开后可接手，改设置会从头开局。'
    }catch(e){tip.textContent='未能生成可编辑版。'+e.message}
    finally{button.disabled=false}
  }
  display(false)
}
start().catch(e=>{$('#cue').textContent='载入失败，检查本机服务。'+e.message})
