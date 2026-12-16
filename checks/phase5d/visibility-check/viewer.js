'use strict'
const details = {
  dispatch:['调度','岛上的倒计时还能看清吗？','看西港的 5.1 秒和东港的「候风」。生产版压暗远山，同时提亮港口文字和底部操作提示。'],
  deduce:['推理','发车与到站，别看混两行时间','对照上方线索和下方三张票。生产版保住了选中票的红色边框与出发时间，画面上方的城市仍然偏暗。'],
  deck:['卡牌','星环经过倒计时上方','右上角的「72 秒」和下方的卡牌费用更亮。星环仍然紧贴计时框，图案没有被完全移开。'],
  merge:['消除','第一排的苹果与蓝莓','从左数第一颗苹果与第五颗蓝莓。黑白画法压低了两者色差，生产版保留部分红蓝差异，水果轮廓也可以辅助区分。'],
  circuit:['光路','左边两个光源，谁是太阳？','第一列上端的太阳和下端的月亮恢复了暖黄与青蓝。仍可通过星芒与弯月形状确认方向。'],
  logic:['机关','同一列里，双箭头和叉号','看中央列的第二行和第四行。棋盘保住了绿色和红色，远处的街景仍为灰色。'],
  tactics:['战棋','红色区域与青色落点','第二行的红圈和相邻青点承担不同信息。生产版恢复了色差，小屏下仍需借助圈形与连线判断。'],
  quest:['养成','脚下的跳跃提示与任务目标','看角色旁的跳跃标记、下边的星星和任务文字。生产版优先照亮底栏，场景中的苹果和山坡依旧较暗。'],
  story:['故事','选项变亮，角色脸上留下分界','对照两侧角色面颊和名字。文字与下方选项更清楚，亮暗分界也横穿了脸部和河面。',true],
  idle:['经营','雪坡上出现了一条亮带','沿着「75 秒」和宝石数字向两边看。资源栏更清楚，保护范围延伸到雪坡与缆车背景，边缘略显生硬。',true],
  workshop:['工坊','订单清楚了，树冠却被切开','看上方订单左右两侧的树和城市轮廓。亮带从摊位连到树冠，适合把保护范围收回到订单本身。',true],
  survive:['生存','移动中的小字仍然难辨','两个发光图标下各有一行小字。保护只恢复了部分明暗差，缩到手机宽度依然吃力。放大后再看两处标签。',true]
}
const modes={night:'幽夜薄雾与暗色取色',cosmos:'深空星轨',mono:'黑白剪影',noir:'夜雨灯影'}
const worlds={ink:'水墨江山',alpine:'雪岭',dusk:'暖色沙海',neon:'夜色都市'}
const labels=['原画','只加画法','生产版']
const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const count=n=>String(n+1).padStart(2,'0')
const dialog=$('#viewer')
const rows=window.plates
let index=0
function zoom(i){
  const row=rows[index]
  const src='evidence/'+row.file+'.webp'
  const im=$('.zoom img')
  if(im.getAttribute('src')!==src)im.src=src
  im.style.top=-(100*i)+'%'
  $('#zoomTitle').textContent=im.alt=details[row.key][0]+' · '+labels[i]
  $$('.zoom-tools button').forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)))
  if(!dialog.open)dialog.showModal()
}
function choose(num,scroll=false){
  index=(num+rows.length)%rows.length
  const row=rows[index], [name,title,tip,warn]=details[row.key]
  $('#pick').selectedIndex=index
  $('#seq').textContent=count(index)+' / '+rows.length+'　'+worlds[row.world]+' · '+modes[row.mode]
  $('h1').textContent=title
  $('#note').textContent=tip
  $('#warn').hidden=!warn
  $('#state').textContent=row.reading+'　·　第 '+row.t+' 步'
  $('#method').textContent=(row.pair?'两处物件的去灰色距':'文字与底色的明暗差')+'，以原画为 100%。点击画面放大。'
  $$('#list button').forEach((b,i)=>b.setAttribute('aria-current',String(i===index)))
  $$('figure').forEach((figure,j)=>{
    const img=figure.querySelector('img')
    img.src='evidence/'+row.file+'.png'
    img.alt='放大'+name+' · '+labels[j]
    const bar=figure.querySelector('.metric')
    bar.replaceChildren()
    if(row.pair){
      for(const swatch of row.pair.swatches){
        const sw=document.createElement('span')
        sw.className='swatch'
        sw.style.backgroundColor='rgb('+swatch.means[j].join(',')+')'
        bar.append(sw)
      }
      bar.append(' '+row.pair.swatches.map(s=>s.name).join(' / '))
    }else bar.append('文字明暗差')
    const value=document.createElement('strong')
    value.textContent=Math.round((row.pair?row.pair.gap[j]/row.pair.gap[0]:row.text[j])*100)+'%'
    bar.append(value)
  })
  if(scroll)window.scrollTo(0,0)
}
rows.forEach(({key,file},i)=>{
  const [name,,,warn]=details[key]
  const b=document.createElement('button')
  b.innerHTML='<span class="mini"><img alt="" src="evidence/'+file+'.png"></span><span class="caption"><b>'+count(i)+'</b>'+name+(warn?'<i>待复查</i>':'')+'</span>'
  b.onclick=()=>{choose(i,true);$('#pick').focus({preventScroll:true})}
  $('#list').append(b)
  $('#pick').add(new Option(count(i)+'　'+name,i))
})
labels.forEach((label,i)=>{
  const el=document.createElement('figure')
  el.innerHTML='<figcaption><span><em>'+['A','B','C'][i]+'</em>'+label+'</span><small>'+['保留地域','实验对照','已加保护'][i]+'</small></figcaption><button class="panel"><img alt=""></button><div class="metric"></div>'
  el.querySelector('button').onclick=()=>zoom(i)
  $('.triptych').append(el)
})
$('#pick').onchange=e=>choose(e.target.selectedIndex)
$('#prev').onclick=()=>choose(index-1)
$('#next').onclick=()=>choose(index+1)
$('#close').onclick=()=>dialog.close()
$$('.zoom-tools button').forEach((b,j)=>b.onclick=()=>zoom(j))
$('#compare').onclick=()=>zoom(2)
dialog.addEventListener('click',e=>{
  if(e.target===dialog){
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
  }
})
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(dialog.open){if(/^[123]$/.test(e.key))zoom(Number(e.key)-1);return}
  if(e.target.tagName!=='SELECT'&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    choose(index+(e.key==='ArrowRight'?1:-1),true)
  }
})
choose(0)
