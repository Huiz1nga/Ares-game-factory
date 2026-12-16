const original=Object.freeze(valid(@@STARTER@@))
function cardActions(blocked,dirty,danger){
  const launch=get('race')
  launch.disabled=blocked||dirty||danger
  launch.textContent=blocked?'正在准备':danger?'请重试生成':dirty?'等待生成':phase==='paused'?'继续试玩':phase==='playing'?'回到赛道':same(applied,original)?'立即试玩':'试玩改版'
  get('revert').disabled=blocked||(!dirty&&same(applied,original))
}
get('race').onclick=()=>{
  if(get('race').disabled||!pack||busy||!same(applied,draft))return
  action.click()
  expand(true)
  showGame()
}
async function startHere(){
  if(original.course!=='glide')lastGround=original.course
  get('original-name').textContent=desc(original)
  get('original-rules').textContent=[original.scene==='blue'?'蓝调夜场':'暮光',original.speed+' m/s','门宽 '+original.gateWidth+' m',original.course==='dash'?original.target+' 门':''].filter(Boolean).join(' · ')
  get('revert').onclick=async()=>{
    if(!pack||busy)return
    if(original.course!=='glide')lastGround=original.course
    await mount(original,true)
  }
  await mount(original)
}
