import {mount} from './index.mjs'

const select=document.querySelector('select')
const title=document.querySelector('h1')
const params=document.querySelector('#params')
const game=document.querySelector('#game')
const note=document.querySelector('#note')
const titles={route:'逐风航线',garden:'小园接单日',grid:'方格拾光'}
const palette={dusk:'暮色',mint:'薄荷',ink:'墨线',neon:'霓虹'}
const help={
  route:'左右键选航道，上键快行，下键慢行。',
  garden:'数字键 1、2、3 采果，空格发货，Z 放回。',
  grid:'按方向键移动，Z 退一步。'
}
let active
try {
  const response=await fetch('./versions.json')
  if(!response.ok) throw Error()
  const versions=await response.json()
  for(const row of versions) {
    select.add(new Option('第 '+row.index+' 条 · '+(row.id==='v1'?'首版':'试改版'),String(select.length)))
  }
  function play() {
    const row=versions[select.selectedIndex]
    const {engine,params:p,chain}=row.config
    const sentence=[palette[p.palette],p.pace==='brisk'?'明快':'舒缓',p.forgiving?'可重试':'严格','目标 '+p.target]
    if(chain) sentence.push('连得两分可抵消一次失误')
    title.textContent=titles[engine]
    params.textContent=sentence.join(' · ')
    note.textContent=(row.synthetic?'合成演练。':'')+'可点击画面或按钮。'+help[engine]+'切换版本会重新开始。'
    active?.destroy()
    active=mount(game,row.config)
  }
  select.addEventListener('change',play)
  window.addEventListener('pagehide',()=>active?.destroy())
  window.addEventListener('pageshow',e=>{if(e.persisted) play()})
  play()
} catch {
  title.textContent='无法载入已验证版本'
  note.textContent='请从本地试玩命令返回的地址打开。'
}
