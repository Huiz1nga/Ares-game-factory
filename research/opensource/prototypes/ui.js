const $=id=>document.getElementById(id)
const runs=books.map(()=>({path:'',k:null,route:null}))
let i=0
function facts(s){
  const count=n=>s.trees.filter(v=>v===n).length
  switch(s.i){
    case 0:return ['已修 '+s.roads.length+'/5','桥 '+s.roads.filter(Boolean).length+' 座','断水 '+s.roads.filter(x=>!x).length+' 田']
    case 1:return ['氧 '+s.air,'水深 '+s.d,'载重 '+s.mass+'/3','货值 '+s.value]
    case 2:return ['料 '+s.raw,(s.blue?'蓝':'红')+'染 '+price(s)+' 币',s.hot?'过热':s.half?'半批':'空模']
    case 3:return ['成树 '+count(2),'幼苗 '+count(1),'空地 '+count(0)]
    case 4:{const w=water(s);return ['石料 '+(2-s.gates.length),w.open?'仍通海':'围水 '+w.wet.length+' 格',s.gift?'内口有贝':'小贝已捡']}
  }
}
function routePath(r){return r===2?singles[i][0]:paths[i][r]}
const nav=document.querySelector('nav')
books.forEach((b,j)=>{
  const btn=document.createElement('button')
  btn.textContent=b.tab
  btn.onclick=()=>{i=j;render()}
  nav.append(btn)
})
function render(){
  const r=runs[i],b=books[i],p=paths[i],s=replay(i,r.path),pair=r.route!==null
  const preview=r.k===null?null:play(s,r.k), v=preview?preview.now:s
  const label=['币','币','币','捆','篮'][i]
  const result=s.score>=b.goal
  const last=s.t?play(replay(i,r.path.slice(0,-1)),Number(r.path.at(-1))):null
  Array.from(nav.children).forEach((node,j)=>node.setAttribute('aria-pressed',i===j))
  $('name').textContent=b.title
  $('score').innerHTML=(preview?'预览 ':'')+'<b>'+v.score+'</b> / '+b.goal+' '+label
  $('task').textContent=b.task
  $('picture').innerHTML=scene(v)
  $('picture').setAttribute('aria-label',b.title+'，'+facts(v).join('，'))
  $('metrics').innerHTML=facts(v).map(w=>'<b>'+w+'</b>').join('')
  $('trail').innerHTML=[...r.path].map((key,j)=>{
    const state=replay(i,r.path.slice(0,j)),m=play(state,+key)
    return '<li><button title="返回此步之前"><i>'+(j+1)+'</i> '+m.name+' '+m.next.score+'</button></li>'
  }).join('')
  $('trail').querySelectorAll('button').forEach((btn,j)=>btn.onclick=()=>{r.path=r.path.slice(0,j);r.k=r.route=null;render()})
  $('turn').textContent=s.end?s.end+' · '+(result?'达标':'差 '+(b.goal-s.score)+' '+label):(pair?(['A','B','改'][r.route]+' · '):'')+'第 '+(s.t+1)+' / '+b.n+' '+b.unit
  $('undo').disabled=!s.t&&r.k===null
  $('actions').hidden=!!s.end
  $('actions').innerHTML=steps(s).map((a,k)=>'<button data-key="'+k+'" aria-pressed="'+(r.k===k)+'" '+(a.off?'disabled':'')+'>'+a.name+'<small>'+a.note+'</small></button>').join('')
  $('actions').querySelectorAll('button').forEach((btn,k)=>btn.onclick=()=>{
    r.route=null;r.k=k;render()
    $('actions').children[k].focus({preventScroll:true})
  })
  let line1='',line2=''
  if(s.end){
    line1='共得 '+s.score+' '+label+'。'+(i===1&&s.score===0?'未交货。':'')
    line2=p[4]
  }else if(preview){
    line1=preview.gain
    line2=preview.due
  }else{
    line1=last?last.name+'结算后得分 '+s.score+'。':'点上方动作，先看眼前的收益。'
    line2=last?last.due:'可以改选，按下结算才会推进。'
  }
  $('acts').innerHTML='<p><b>'+(s.end?'结果':preview?'当下':last?'上轮':'第一步')+'</b>'+line1+'</p><p><b>'+(s.end?'复盘':preview?'结算':last?'回顾':'第二步')+'</b>'+line2+'</p>'
  $('tip').innerHTML='<b>'+(pair?'对照回放':'新手提示')+'</b>　'+(pair&&!s.end?'接着按结算。点其他动作可自由改走。':b.tip)
  $('go').disabled=!preview&&!s.end
  $('go').textContent=s.end?'再试一次':preview?'结算 · '+preview.name:'先选择一个动作'
  for(const a of [0,1]){
    const btn=$(a?'b':'a')
    btn.textContent=(a?'B · ':'A · ')+p[a+2]
    btn.setAttribute('aria-pressed',r.route===a)
  }
  const [single,labelChange,effect]=singles[i]
  $('c').textContent='从 B 只改一步 · '+labelChange
  $('c').setAttribute('aria-pressed',r.route===2)
  $('delta').textContent=(r.route===2||s.end)?'B 得 '+replay(i,p[1]).score+'，改后得 '+replay(i,single).score+'。'+effect:'其余操作保持不变。'
  $('insight').textContent=(s.end?'A 得 '+replay(i,p[0]).score+'，B 得 '+replay(i,p[1]).score+'。':'')+'点 A 或 B 从第一步开始。点记录退回那一步，末尾数字是累计得分。'
  $('rule').textContent=b.rule
  $('boundary').textContent='本地原创回合实验，数值只在本局生效。'+[
    '五个渡口各管一块田，未模拟自由铺路与真实水流。',
    '本局按步计耗氧，省略了连续移动、补气泉与靠港等待。',
    '只看单台设备，不处理运输、工人和仓储。',
    '本局每代检查全部空格，不模拟随机种子扩散。',
    '只判上下左右通海与面积，封口会自动结算，不含确认延迟。'
  ][i]
}
function fresh(route=null){
  runs[i]={path:'',route,k:route===null?null:+routePath(route)[0]}
  render()
  if(route!==null)document.querySelector('.side').scrollIntoView({block:'nearest'})
}
$('a').onclick=()=>fresh(0)
$('b').onclick=()=>fresh(1)
$('c').onclick=()=>fresh(2)
$('reset').onclick=()=>fresh()
$('undo').onclick=()=>{
  const r=runs[i]
  if(r.k===null)r.path=r.path.slice(0,-1)
  r.k=r.route=null
  render()
}
$('go').onclick=()=>{
  const r=runs[i]
  if(r.k===null){if(replay(i,r.path).end)fresh();return}
  r.path+=r.k
  const key=r.route===null?undefined:routePath(r.route)[r.path.length]
  r.k=key===undefined?null:Number(key)
  render()
}
render()
