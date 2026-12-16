'use strict'
// 六个小局均为内部原创情境。参数是本地对照值，无外部运行时。
const validInt=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
function requireInput(ok){if(!ok)throw new RangeError('参数超出实验范围')}

// 两艇共用一座双泊位。仅到达才计数，交付后同一艇才可再派。
function harbor(launch=2, travel=2) {
  requireInput(validInt(launch,0,5)&&validInt(travel,1,4))
  const arrive=[1,launch+travel]
  const crew=arrive.filter(t=>t<=4).length
  const side=launch>=2?2:0
  const main=crew===2?5:0
  return {arrive,crew,side,main,total:main+side}
}

// 先预检两种原料，再逐拍推进生产。只有成盒才消耗，过期库存不折现。
function workshop(plan='果纸盒果纸盒',capacity=2) {
  requireInput(typeof plan==='string'&&/^[果纸盒]{1,9}$/.test(plan)&&validInt(capacity,1,3))
  const stock=[0,0],produced=[0,0],trace=[]
  let boxes=0,blocked=0
  for(const task of plan) {
    const i='果纸'.indexOf(task)
    let event=''
    if(i>=0 && stock[i]===capacity){blocked++;event='满仓'}
    else if(i>=0) {stock[i]++;produced[i]++;event=task+'入库'}
    else if(stock.includes(0)) {blocked++;event='缺料'}
    else {stock[0]--;stock[1]--;boxes++;event='出盒'}
    trace.push(event)
  }
  return {stock,produced,boxes,blocked,trace,net:boxes*4-(capacity-1)}
}

// 同一地点必须同时符合两个独立事实。去重、缺项和矛盾分别处理。
function ledger(stamps=['wax','cord'],cord=2,destination='东渡') {
  const stations=[['东渡','圆',2],['茶巷','圆',3],['水门','方',2]]
  requireInput(Array.isArray(stamps)&&stamps.every(k=>['wax','cord'].includes(k))&&
    validInt(cord,1,3)&&stations.some(row=>row[0]===destination))
  const seen=new Set(stamps)
  const eligible=stations.filter(([,shape,n])=>
    (!seen.has('wax')||shape==='圆')&&(!seen.has('cord')||n===cord)).map(row=>row[0])
  const state=seen.size!==2?'缺证':eligible.length!==1?'记录冲突':eligible[0]===destination?'成立':'站点错误'
  return {eligible,state,charged:state==='站点错误',score:Number(state==='成立')}
}

// 一次长音由入拍和收尾共同决定。所有值为毫秒。晚松不能触发下一音。
function sustain(start=-55,end=430,grace=80) {
  requireInput(validInt(start,-250,250)&&validInt(end,0,800)&&validInt(grace,0,140))
  const head=Math.abs(start)<=90
  const tail=end>=500-grace && end>start
  const score=head&&tail?(Math.abs(start)<=35?3:2):0
  return {head,tail,score,held:Math.max(0,end-start),state:!head?'起拍偏远':!tail?'松得太早':'长音完成'}
}

// 可选告知帮助和主线交接分开。重复问话不能重复获得帮助。
function courier(order='访验交') {
  requireInput(typeof order==='string'&&/^[访验交]{1,8}$/.test(order))
  const facts=new Set(), trace=[]
  let help=false,complete=false,attempts=0
  for(const step of order) {
    if(complete)break
    if(step==='交'){
      complete=facts.size===2
      attempts++
      trace.push(complete?'交接完成':'缺少凭证')
    }else if(facts.has(step))trace.push('已记录')
    else {
      if(step==='访'&&!facts.has('验'))help=true
      facts.add(step)
      trace.push(step==='访'?(help?'获向导':'获得口供'):'取得票根')
    }
  }
  return {help,complete,attempts,trace,facts:[...facts],bonus:Number(help&&complete)}
}

// 带截止时间的简单路径枚举。保留当前节点的不同时间/成本组合，避免误剪枝。
function itinerary(deadline=6,open=true) {
  requireInput(validInt(deadline,2,10)&&typeof open==='boolean')
  const graph={
    港:[['桥',1,3],['岭',3,1],['湾',1,5]],
    桥:open?[['市',2,3],['湾',2,1]]:[],
    岭:[['湾',2,1],['港',1,1]],
    湾:[['市',1,2]]
  }
  const valid=[]
  function search(path,time,fuel) {
    const here=path.at(-1)
    if(here==='市'){valid.push({route:path.join('→'),time,fuel});return}
    for(const [stop,t,f] of graph[here]||[]) {
      if(path.includes(stop)||time+t>deadline)continue
      search([...path,stop],time+t,fuel+f)
    }
  }
  search(['港'],0,0)
  valid.sort((a,b)=>a.fuel-b.fuel||a.time-b.time)
  return {count:valid.length,best:valid[0]||null,valid}
}

const refs=["CorsixTH · The Dragon Valley","3DP Tycoon · Openpolis","Casefile · Cold Truth","CodeBeat · PULSEGRID","Unmasked · Adventures With Anxiety!","Endless Sky · Cimulity"]
const el=id=>document.getElementById(id)
const meter=(name,value,max,unit)=>'<div class="meter"><span>'+name+'</span><i><b style="width:'+Math.min(value/max,1)*100+'%"></b></i><em>'+value+unit+'</em></div>'
const labels=list=>'<div class="storyline">'+list.map(s=>'<span>'+s+'</span>').join('')+'</div>'
const scenes=[
 ['调度','绕去收一件，赶得上吗？','第 4 拍要两艇都在港，准点得 5 分。第一艇第 1 拍到。第二艇第 2 拍起出发可先取一份 2 分小件。','飞行拍数是本地实验值。在途不计入到岗，实验不代替调度引擎的实际帧表。',
  [['出发拍',2,0,5],['返港用时',2,1,4]],
  (a,t)=>{const v=harbor(a,t);return ['本轮 '+v.total+' 分',v.crew===2?'两艇赶上同一窗口。':'第二艇晚到，双艇任务落空。',meter('第一艇',1,9,' 拍')+meter('第二艇',a+t,9,' 拍')+meter('到岗数',v.crew,2,' 艇'),'同样航程，立即出发得 '+harbor(0,t).total+' 分。']}],
 ['生产','先扩仓，还是先装盒？','工位每拍只能完成一个动作。一个果、一张纸装一盒，每盒得 4 分。每种材料多一格容量，整局付 1 分。','单工位顺序实验。生产引擎可以并行，扩仓费用只用于这个对照。',
  [['工序','果果纸纸盒盒',['果果纸纸盒盒','果纸盒果纸盒','盒果纸果盒纸']],['每种库容',1,1,3]],
  (a,t)=>{const v=workshop(a,t);return ['净得 '+v.net+' 分',v.boxes+' 盒已交，'+v.blocked+' 拍因满仓或缺料空转。',labels(v.trace),'保持库容，交替生产和装盒得 '+workshop('果纸盒果纸盒',t).net+' 分。']}],
 ['查证','只有站名能签收吗？','口供认圆印，照片认绳结数。东渡是圆印两结，茶巷是圆印三结，水门是方印两结。勾选证据后再交付。','这是一张简化核对表。设为一结会制造冲突，应退回重查。真实推理组件只发放有唯一解的题。',
  [['登记口供',true],['登记照片',false],['照片绳结',2,1,3],['交给','东渡',['东渡','茶巷','水门']]],
  (x,y,k,d)=>{const v=ledger([...(x?['wax']:[]),...(y?['cord']:[])],k,d);return [v.state+' · '+v.score+' 分',v.score?'印章和绳结都吻合，可以交付。':v.charged?'两条记录已齐，去向有误。扣一次机会。':'记录缺失或相冲，退回核对，不扣机会。',labels(v.eligible.length?v.eligible:['无相符站点']),'两证齐全时，交给当前站的判定为“'+ledger(['wax','cord'],k,d).state+'”。']}],
 ['演奏','何时放开这枚长音？','第一条绿线按住，第二条松开。也可拖动参数复验。起拍限差 90 毫秒。','绿线相隔 500 毫秒。本机静音试奏，未校准设备。实按与滑杆分开显示。',
  [['起拍偏差',-55,-250,250],['松手时点',430,0,800],['允许早松',80,0,140]],
  (a,b,t)=>{const v=sustain(a,b,t);return [v.state+' · '+v.score+' 分','按住 '+v.held+' 毫秒。最早可在起拍后 '+(500-t)+' 毫秒松开。',meter('持有',v.held,1000,' ms')+meter('早松',Math.max(0,500-b),500,' ms'),'关闭尾端容错得 '+sustain(a,b,0).score+' 分。']}],
 ['剧情','先访还是先验？','访客给口供，验票给票根。先访可额外获得向导。两种证据齐全后才交接，重复拜访不增加凭证。','顺序影响旁支，主线核对事实集合。只推演布尔状态，不使用上游台词或情节。',
  [['行动顺序','访验交',['访验交','验访交','访访交','验交访交','访交验交']]],
  a=>{const v=courier(a);return [v.complete?'主线已完成':'主线未完成','已记 '+v.facts.length+' 种凭证，向导奖励 '+v.bonus+' 分。',labels(v.trace),'改成先验再访，主线可完成，向导奖励为 0。']}],
 ['路线','要省油，还是要快？','从港口到集市，只在期限内选耗油最少的线路。油耗相同选更快的一条。关闭桥面观察绕行。','枚举固定小图的简单路径，时长与油耗均为游戏数值。只看眼前最省油的边可能错过截止拍。',
  [['最晚抵达',6,2,10],['桥面开放',true]],
  (d,o)=>{const v=itinerary(d,o),b=v.best;return [b.route,b.time+' 拍抵达，耗油 '+b.fuel+' 格。'+v.count+' 条线路可行。',labels(v.valid.map(x=>x.route+' · '+x.time+'拍 / '+x.fuel+'油')),'若限时 2 拍，只能走 '+itinerary(2,o).best.route+'，耗 7 格油。']}]
]
let selected=0, state, anim=0
function update() {
  const [title,reason,graph,compare]=scenes[selected][5](...state)
  el('label').textContent='0'+(selected+1)+'  /  '+scenes[selected][0]+'结算'
  el('result').textContent=title;el('reason').textContent=reason
  el('graph').innerHTML=graph;el('compare').textContent=compare
}
function tapTrial(){
  const rail=document.createElement('div')
  rail.innerHTML='<div id="rail"><span id="pin"></span></div><button id="pulse">按住试奏</button><small id="live">等橙点到第一条绿线</small>'
  el('controls').append(rail)
  const button=el('pulse'),now=()=>performance.now(),zero=now()
  let start=null,goal=null,owner=null
  function frame(){el('pin').style.left=((now()-zero)%1500)/15+'%';anim=requestAnimationFrame(frame)}
  frame()
  function down(id){
    if(owner!==null)return
    owner=id;start=now();goal=zero+600+Math.round((start-zero-600)/1500)*1500
    el('live').textContent='到第二条绿线时松开'
  }
  function up(id){
    if(owner!==id||start===null)return
    const a=Math.round(start-goal),b=Math.round(now()-goal)
    owner=null;start=null
    const result=Math.abs(a)>250||b<0||b>800?'离拍 · 0 分':sustain(a,b,state[2]).score+' 分'
    el('live').textContent='实按 '+a+' ms，松开 '+b+' ms，'+result
  }
  button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);down(e.pointerId)}
  button.onpointerup=e=>up(e.pointerId)
  button.onpointercancel=()=>{owner=start=null;el('live').textContent='已取消'}
  button.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)down('space')}}
  button.onkeyup=e=>{if(e.code==='Space')up('space')}
  button.onblur=()=>{owner=start=null}
}
function pick(i){
  cancelAnimationFrame(anim)
  selected=i
  const [name,title,intro,edge,fields]=scenes[i]
  state=fields.map(f=>f[1])
  document.querySelectorAll('nav button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
  for(const [id,msg] of Object.entries({title,intro,boundary:edge,sources:'机制参照 · '+refs[i]}))el(id).textContent=msg
  el('controls').replaceChildren()
  fields.forEach(([name,value,lo,hi],k)=>{
    const label=document.createElement('label'),span=document.createElement('span')
    const input=document.createElement(Array.isArray(lo)?'select':'input')
    span.textContent=name
    if(Array.isArray(lo))for(const item of lo)input.add(new Option(item,item))
    else if(typeof value==='boolean'){input.type='checkbox';input.checked=value}
    else {input.type='range';input.min=lo;input.max=hi}
    input.value=value
    const refresh=()=>{
      state[k]=input.type==='range'?Number(input.value):input.type==='checkbox'?input.checked:input.value
      if(input.type==='range')span.textContent=name+'  '+state[k]
    }
    input.oninput=()=>{refresh();update()}
    label.append(span,input);el('controls').append(label);refresh()
  })
  if(i===3)tapTrial()
  update()
}
scenes.forEach(([text],i)=>{
  const b=document.createElement('button')
  b.textContent=text;b.onclick=()=>pick(i);document.querySelector('nav').append(b)
})
el('reset').onclick=()=>pick(selected)
pick(0)
