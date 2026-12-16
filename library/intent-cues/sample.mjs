// Lock one stratum per record before source inspection. No product ID or title used.
export const groups={
 clean:/清洁|整理|收纳|装修|房屋|清洗/,
 cooperation:/合作|社交|聚会|分屏|多人游戏|本地多人/,
 construct:/建造|城市营造|建築|架空|沙盒|基地建设|自动化|开放世界生存制作|建设/,
 management:/管理|经营|经济|运营|养成|政治|资源管理|农场|工作模拟/,
 puzzle:/解谜|指向点击|推理|侦探|调查|悬疑|逻辑|谜题|逃脱/,
 sport:/体育|球|滑板|滑雪|钓鱼|竞速|驾驶/,
 physical:/物理|破坏|拟真|载具|沉浸式模拟|模拟器/,
 adventure:/探索|冒险|生存|平台|横版|动作角色扮演|开放世界/,
 leisure:/桌面伴侣|增量|休闲|挂机|放松|卡牌/
}
export function choose(records,byId,zh){
  const bins=new Map(),pool=[]
  for(const r of records){
    if(r.summary||!Number.isInteger(r.steamId)||zh.has(r.steamId))continue
    const opts=byId.get(r.id).available[0]
    const state=!opts.length?'gap':opts[0].proof?.decision==='confirm'?'weak':null
    if(!state)continue
    const topic=Object.keys(groups).find(k=>groups[k].test(r.genre))||
      Object.keys(groups).find(k=>groups[k].test(r.play?.slice(0,2).join(' ')))
    if(!topic)continue
    const key=topic+'-'+state
    const order=(bins.get(key)||0)+1
    bins.set(key,order)
    pool.push({id:r.id,steamId:r.steamId,en:r.en,title:r.title,topic,state,order,prior:opts.map(x=>x.key)})
  }
  return {pool,bins:Object.fromEntries(bins),sample:pool.filter(x=>x.order<=2)}
}
