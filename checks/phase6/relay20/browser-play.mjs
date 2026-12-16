import {displaySchedule} from '../../phase5c/playback.mjs'
export function actions(c,turn,fork,tape,until){
  const s=turn.at(),events=[[0,s.snapshot().score]]
  let prior=events[0][1],tick=0
  const runs=fork.pack(fork.unpack(tape).slice(0,until))
  for(const [m,n] of runs)for(let z=0;z<n;z++){
    s.step(1/60,fork.frame(m));tick++
    const score=s.snapshot().score
    if(prior!==score){events.push([tick,score]);prior=score}
  }
  return displaySchedule(c,{runs,events})
}
export function play(schedule){
  const codes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  const root=document.querySelector('#game')
  const read=()=>({badge:root.querySelector('.zc-invite b').innerText,score:root.querySelector('[data-score]').innerText,
    result:root.querySelector('.zc-invite').dataset.result,goal:root.querySelector('.zc-invite').dataset.goal,note:root.querySelector('.zc-invite-body>span').innerText})
  const first=read()
  root.querySelector('[data-start]').click()
  let held=0
  const input=m=>{
    for(let i=0;i<5;i++)if((held^m)&(1<<i))window.dispatchEvent(new KeyboardEvent(m&(1<<i)?'keydown':'keyup',{code:codes[i],bubbles:true}))
    held=m
  }
  for(const [mask,,ms] of schedule){
    input(mask);window.advanceDisplay(ms)
  }
  input(0)
  const last=read()
  return {first,last}
}
