// 本地读图，双击 HTML 即可切换，不请求 API。
const state={engine:'route',screen:'desktop',layout:'pair'}
const notes={
  route:'看雾气中的光环、两道边线和深水上的飞行器。近松与楼阁分列两岸，航线中央保留空白。',
  garden:'看订单、倒计时和果篮标签。原有水果和叶片保持彩色，日轮移到左侧枝叶之间。',
  grid:'看晶石、裂缝和下一步箭头。棋盘尺寸维持原样，竖屏下只能在上沿和四周看到少量水墨景物。'
}
const views=document.querySelector('#views')
const swipe=document.querySelector('#swipe')
const range=swipe.querySelector('input')
const spec=document.querySelector('#spec')
const note=document.querySelector('#note')
function update() {
  const {engine,screen,layout}=state
  views.dataset.screen=screen
  views.dataset.layout=layout
  swipe.hidden=layout!=='split'
  const device=screen==='mobile'?'手机模拟':'桌面'
  const game={route:'穿环',garden:'配货',grid:'晶石'}[engine]
  for(const [index,el] of views.querySelectorAll('figure').entries()) {
    const file='evidence/'+engine+'-'+screen+'-'+(index?'candidate':'original')+'.png'
    const img=el.querySelector('img')
    if(img.getAttribute('src')!==file)img.src=file
    img.alt=game+device+(index?'晴江候选':'原版')
    el.querySelector('a').href=file
  }
  note.textContent=notes[engine]
  const size=screen==='mobile'?'390 × 608　·　像素比 2':'1080 × 600　·　像素比 1'
  spec.textContent=size+'　·　初始帧'+(layout==='split'?'　·　拖动分界线，左为原版，右为候选':'')
}
for(const group of document.querySelectorAll('.options')) {
  group.addEventListener('click',event=>{
    const button=event.target.closest('button')
    if(!button)return
    for(const b of group.children)b.setAttribute('aria-pressed',String(button===b))
    state[group.dataset.key]=button.value
    update()
  })
}
range.addEventListener('input',()=>views.style.setProperty('--cut',range.value+'%'))
update()
