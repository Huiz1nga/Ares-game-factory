// 可独立序列化。点选只指定一位搭档和一块落脚地，中间每步仍计费、碰门。
// 换手、交灯或划桨都是一次按键，绝不根据路价或落点自行出手。
export function createGestures(config){
  const {engine,pattern,world,difficulty,target,feel,seed}=config||{}
  if(engine!=='relay'||!['sweep','switch','pulse'].includes(pattern))return null
  const row=pattern==='pulse',pass=pattern==='switch',abs=Math.abs
  let task=null
  function valid(s){
    return s?.engine===engine&&s.pattern===pattern&&s.status==='playing'&&s.phase==='play'&&
      (!s.mode||s.mode==='playing')&&Number.isInteger(s.tick)&&s.tick>=0&&
      Object.entries({world,difficulty,target,feel,seed}).every(([k,v])=>v==null||s[k]===v)&&
      s.actors?.length===2&&(row||s.platforms?.length===2&&s.platforms.every(r=>r?.length===(pass?5:6)))
  }
  function clear(){task=null}
  function pending(){return !!task}
  function tap(x,y,s){
    clear()
    if(!valid(s)||![x,y].every(Number.isFinite)||x<0||x>=960||y<76||y>=540||s.pending)return false
    const queue=cmd=>{
      task={...cmd,at:s.tick,start:s.tick,score:s.score,bumps:s.bumps,turn:s.turns}
      return true
    }
    if(y>=457&&y<=534){
      if(x>=751&&x<=953)return queue({key:'action',label:s.action})
      if(row&&x>=6&&x<=207&&s.rest)return queue({key:'down'})
      if(!row&&abs(x-77)<48)return queue({key:'left'})
      if(!row&&abs(x-693)<48)return queue({key:'right'})
      return false
    }
    if(row){
      if(x>=55&&x<=905&&y>=353&&y<=456||x>185&&x<775&&y>=125&&y<353)return queue({key:'action'})
      return false
    }
    if(pass&&abs(y-264)<31&&s.canPass&&abs(x-s.platforms[0][s.actors[0].col].x)<61)
      return queue({key:'action',label:'交灯'})
    for(let id=0;id<2;id++)for(const [col,p] of s.platforms[id].entries()){
      if(abs(x-p.x)>74||y<p.y-116||y>p.y+31||s.handed&&s.carrier!==id)continue
      return queue({id,col})
    }
    return false
  }
  function step(s){
    const t=task
    if(!t)return null
    if(!valid(s)||t.at!==s.tick||s.score!==t.score||s.bumps!==t.bumps||s.turns!==t.turn||
       s.tick-t.start>148||t.label&&t.label!==s.action){
      clear();return null
    }
    t.at++
    if(s.held||s.move||s.transfer||s.queued)return null
    if(t.key){clear();return {[t.key]:true}}
    if(t.id!==s.active)return {[t.id?'down':'up']:true}
    const d=t.col-s.actors[t.id].col
    if(!d)clear()
    return d?{[d>0?'right':'left']:true}:null
  }
  return {tap,step,pending,clear}
}
export function controlScheme(c){
  if(c?.engine!=='relay'||!['sweep','switch','pulse'].includes(c.pattern))return null
  return ({
    sweep:['换人','点两排小岛走过去。左右走，上下选人，空格换人。撞门也费一步',true],
    switch:['接力','点岛选人走路，点亮起的渡口交灯。左右走，上下选人，空格换人、交灯或回亭',true],
    pulse:['划桨','白箭进绿区就点船或按空格。左键阿栗，右键团团，↓ 休息。每盏灯只能休一次',true]
  })[c.pattern]
}
export function firstStep(c){
  if(!controlScheme(c))return null
  return '同屏轮流，一人也能玩。'+({
    sweep:'先走到自己这排的彩盘，停住让搭档过门踩另一块。门穿过一次就常开，两人都到灯亭点一盏灯。',
    switch:'选一座渡口，两人走到同一列再交灯。横路按枚收费，竖梯只付一次，接灯的人还要原路回亭。',
    pulse:'每人一桨，连中两次点一盏灯。金心补一，绿区耗一，划空或超时扣二。休息能补二，但会断连。'
  })[c.pattern]
}
export function decisionFor(c){
  if(!controlScheme(c))return null
  const [prompt,move,cost,alternative]=({
    sweep:['先踩盘还是让同伴先走？','踩住近盘，再换同伴过门去踩远盘。','同伴过门前先离开，门会关上。','可以先把同伴送到门前，再换人开桥。撞门会白花一步。'],
    switch:['渡口便宜，整趟就省吗？','把接灯人的路费算两次，再加送灯和过梯的钱。','选靠近灯亭的渡口，送灯人可能要走一段贵路。','往另一边算一遍。梯费贵一点也可能省下路钱。'],
    pulse:['体力低，还差一桨怎么办？','等白箭到金心再划，接上前一桨还能回体。','等过头会被扣两点，连划重算。','按下休息，最多补两点，换手后得重新连中两桨。']
  })[c.pattern]
  return {prompt,move,cost,alternative}
}
export function makeDemo(c){
  if(!controlScheme(c))return null
  return c.pattern==='pulse'
    ?{name:'同刻按，何时落桨',frames:56,guide:'同一刻按一次。看落桨位置占全条的百分比。',keys:t=>t===14?{action:true}:{},
      metric:s=>s.lastStroke?'落桨 '+Math.round(s.lastStroke.mark*100)+'%':'等待落桨'}
    :{name:'走同样的路',frames:55,guide:'先点右，再点左。只计脚离地到落地的帧数，起点外不计。',
      keys:t=>t===3?{right:true}:t===28?{left:true}:{},
      metric:s=>'在途 '+s.walking+' 帧'}
}
export function explainFeel(c){
  const i=['snap','flow','weight'].indexOf(c?.feel)
  if(i<0||!controlScheme(c))return null
  return c.pattern==='pulse'
    ?{label:['即按即划','轻提再落','蓄力落桨'][i],how:['按下立即落桨。','按下四帧后落桨。','按下九帧后落桨。'][i]+'白箭标出此刻按下的落点。',limit:'同一局的绿区大小和体力规则不随手感变。'}
    :{label:['快步','小跑','重步'][i],how:'走一格用 '+[7,12,19][i]+' 帧，连续按住方向键 '+[15,24,34][i]+' 帧后开始连走。',limit:'步速会变，路费和脚力照常扣。每步最多预记下一键。'}
}
