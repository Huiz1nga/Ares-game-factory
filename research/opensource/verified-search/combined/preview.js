const engineNames={survive:'俯视生存',workshop:'生产经营',dispatch:'多线调度',deduce:'交叉推理',traverse:'山野探路',construct:'自由搭建',expedition:'采集返航',drive:'弯道驾驶',jump:'平台跳跃',fly:'自由滑翔',aim:'追踪拍摄',deck:'卡牌构筑',story:'剧情抉择',merge:'合并消除',logic:'空间机关',circuit:'空间解谜',settle:'城镇建造',collect:'收集布置',idle:'放置增量',tactics:'棋盘策略',quest:'小队冒险',duel:'闪避对招',sport:'球场技巧',pulse:'节奏演奏',stealth:'潜行绕路'}
by('game').innerHTML=Object.entries(engineNames).map(([k,v])=>option(k,v)).join('')
const routes={drive:['大弧','反向弯','疏密弯'],jump:['向前','折返','高低跳'],fly:['弧线','换向','间隔变化'],traverse:['停灯','绕行','冲刺补给'],survive:['拾盾','选择光团','成对增援'],aim:['追拍','遮挡','依序拍摄'],duel:['积蓄回弹','方向闪避','择时回弹'],quest:['委托','招募','体力'],stealth:['投信','盖印','等灯'],pulse:['长音','双轨','单点'],sport:['射门','回击','入洞'],logic:['推箱','踏板','滑行'],expedition:['装载','配对','换潮']}
function preview(){
  const config={engine:by('game').value,pattern:by('pattern').value,feel:by('feel').value,world:'ink',difficulty:'normal',target:5,seed:40}
  const list=routes[config.engine]||stages[config.engine]
  if(list)for(const [i,o] of [...by('pattern').options].entries())o.textContent=list[i]
  by('suggest').innerHTML=adviceFor(config,by('input').value).map(c=>
    '<section><h3>'+esc(c.title)+'</h3><p>'+esc(c.action)+'</p><p><strong>试验条件　</strong>'+esc(c.parameter)+'</p><p>'+esc(c.test)+'</p><p class="muted">'+esc(c.risk)+'</p>'+
    '<details><summary>查看上游条件</summary><p>'+esc(c.origin)+'</p></details>'+
    '<div class="links">'+link(c.source,'实现位置')+link(c.licenseUrl,c.license+' 许可')+'</div></section>').join('')
}
for(const k of ['game','pattern','feel','input']){
  if([...by(k).options].some(o=>o.value===params.get(k)))by(k).value=params.get(k)
  by(k).onchange=preview
}
if(Object.hasOwn(engineNames,params.get('game')))by('make').open=true
preview()
