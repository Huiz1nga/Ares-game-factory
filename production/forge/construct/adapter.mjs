// All helpers are independent for embedding. Only createGestures needs
// to ship with a downloaded game. It sends ordinary button edges only.
export function createGestures(config){
  const {engine,pattern,seed,target,world,difficulty,feel}=config||{}
  if(engine!=='construct'||!['sweep','switch','pulse'].includes(pattern))return null
  let action=null
  const clear=()=>{action=null}
  const pending=()=>action!==null
  const cell=i=>Number.isInteger(i)&&i>=0&&i<35
  function valid(s){
    return !!s&&s.engine===engine&&s.pattern===pattern&&s.status==='playing'&&
      (s.mode==null||s.mode==='playing')&&s.remaining===0&&cell(s.selected)&&s.cols===7&&s.rows===5&&
      Number.isInteger(s.held)&&s.held>=0&&s.held<=31&&Number.isInteger(s.tick)&&s.tick>=0&&
      Number.isInteger(s.serial)&&s.serial>=0&&[3,5,7].includes(s.target)&&s.score>=0&&s.score<s.target&&
      [world,seed,target,difficulty,feel].every((v,i)=>v==null||v===[s.world,s.seed,s.target,s.difficulty,s.feel][i])&&
      Array.isArray(s.grid)&&s.grid.length===35&&Array.isArray(s.origins)&&Array.isArray(s.ready)
  }
  const identity=s=>JSON.stringify([s.world,s.feel,s.seed,s.difficulty,s.target,s.score,s.serial,s.grid,
    s.pin,s.pickup,s.ready,s.origins,s.lives,s.stock,s.shape,s.quota])
  function tap(x,y,s){
    clear()
    if(!Number.isFinite(x)||!Number.isFinite(y)||!valid(s))return false
    const col=Math.round((x-76)/100),row=Math.round((y-88)/81)
    if(col<0||col>6||row<0||row>4||Math.abs(x-76-100*col)>47||Math.abs(y-88-81*row)>37)return false
    const id=col+7*row,kind=s.grid[id]
    if(!['sea','built','goal'].includes(kind)&&!(['dock','home'].includes(kind)&&s.origins.includes(id)))return false
    action={id,stamp:identity(s),tick:s.tick,pos:s.selected,held:s.held,armed:s.armed}
    return true
  }
  function step(s){
    const a=action
    if(!a)return null
    if(!valid(s)||a.tick!==s.tick||s.selected!==a.pos||s.held!==a.held||s.armed!==a.armed||identity(s)!==a.stamp){
      clear();return null
    }
    a.tick++
    if(a.held){a.held=0;return null}
    if(a.id===a.pos){clear();return {action:true}}
    const x=a.id%7-a.pos%7,delta=x?Math.sign(x):7*Math.sign(a.id-a.pos)
    const [name,held]=delta===1?['right',2]:delta===-1?['left',1]:delta===7?['down',8]:['up',4]
    a.pos+=delta;a.held=held;a.armed=-1
    return {[name]:true}
  }
  return {tap,step,pending,clear}
}
export function controlScheme(config){
  if(config?.engine!=='construct')return null
  const descriptions={
    sweep:'点海搭桥，再点拆回。连通后选礼屋，再点发光码头发货',
    switch:'点海种草，再点拆回。按右图围绕蝴蝶结拼好，点花心送礼',
    pulse:'点海筑堤，再点拆回。围出指定水面，点花心送礼'
  }
  if(!Object.hasOwn(descriptions,config.pattern))return null
  return ['搭拆',descriptions[config.pattern]+'。方向键选格，空格操作',true]
}
export function firstStep(config){
  if(config?.engine!=='construct')return null
  return ({
    sweep:'从左侧旗子出发，横竖铺桥接红蝴蝶结。先点发光礼屋，再点带勾的码头。送达后，新码头也能发货。',
    switch:'对齐右图和岛上的蝴蝶结，只数横竖相连的草地。图能转，不能翻面。形状对了点花心交付。',
    pulse:'把花和水与四周外海隔开，花本身也占一格。礁石能当堤坝。水面大小合适后点花心交付。'
  })[config.pattern]??null
}
export function decisionFor(config){
  if(config?.engine!=='construct')return null
  const data={
    sweep:['从哪里接下一条桥？','保留主桥，在中段接分支。','旧桥占用桥板，改线会取消待发。','拆回旧桥，从已送达的码头重新出发。'],
    switch:['草地拼好后，旧地要不要留？','只拆掉挨着新花心的多余草地。','孤立的小岛不算进形状，但也占材料。','先旋转图样，复用上轮的草地，必要时再拆。'],
    pulse:['小池贴着礁石围，还是往外挪？','把礁石当作一段堤坝，节约堤石。','礁石不能挪，池水格数可能不足。','从另一面扩出水格，再回填多余的凹口。']
  }[config.pattern]
  if(!data)return null
  const [prompt,move,cost,alternative]=data
  return {prompt,move,cost,alternative}
}
export function makeDemo(config){
  if(config?.engine!=='construct'||!['sweep','switch','pulse'].includes(config.pattern))return null
  const name='沿海移动光标',guide='按住右键约半秒，松开后看选中了第几列。',frames=96
  const keys=tick=>Number.isInteger(tick)&&tick>=10&&tick<42?{right:true}:{}
  const metric=s=>'第 '+(Math.floor(s.selected/7)+1)+' 行 · 第 '+(s.selected%7+1)+' 列'
  return {name,guide,frames,keys,metric}
}
export function explainFeel(config){
  if(config?.engine!=='construct')return null
  const i=['snap','flow','weight'].indexOf(config.feel)
  if(i<0)return null
  const pace=({quick:'整局加快到 1.12 倍。',relaxed:'整局放慢到 0.82 倍。',
    watch:'松键降到 64% 速度。',think:'松键降到 38% 速度。',strike:'得分后才慢放。'})[config.tempo]||''
  return {label:['灵敏','平顺','惯性'][i]+' · 连续选格',
    how:'1.6 秒内按住右键约半秒。首格立即选中，约 '+[167,317,483][i]+' 毫秒后开始连移。',
    limit:'连移按局内时间计算。只移动光标，不搭建，边界处会停下。'+pace}
}
