// 纯查询函数，不读取文件或 DOM。历史证据和调用方提供的声明分开计数。
export const topics = Object.freeze({move:'手动移动防误触',turn:'换手轮流',order:'资源经营交单',replay:'改版后复验'})
export const devices = Object.freeze({touch:'触屏',pointer:'指针',keyboard:'键盘',gamepad:'手柄',logic:'纯规则',unknown:'未标设备'})
export const evidence = Object.freeze({fixed:'固定源码',leadOnly:'只有线索的仓',lead:'全部线索条目',external:'扩展声明'})
export const approvals = Object.freeze({proof:'有许可出处',review:'需核对范围',pending:'许可待核',reported:'扩展提供'})
const sameRepo=r=>r.repo.toLowerCase()
const clean=s=>String(s??'').normalize('NFKC').toLowerCase().trim()
const uniq=a=>[...new Set(a)]
const freezeDeep=o=>{
  if(o&&typeof o==='object'&&!Object.isFrozen(o)){
    for(const v of Object.values(o))freezeDeep(v)
    Object.freeze(o)
  }
  return o
}
function need(v,msg){if(!v)throw new TypeError(msg)}
const validText=(s,n=1000)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s)
function checkLink(row,item,lines){
  need(item&&validText(item.path,500)&&validText(item.url,1200)&&typeof item.blob==='string'&&/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(item.blob),'扩展缺少文件位置、摘要或链接')
  const m=item.url.match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/blob\/([a-f\d]{40})\/([^?#\r\n]+)(?:#L([1-9]\d{0,7})(?:-L?([1-9]\d{0,7}))?)?$/i)
  need(m&&m[1].toLowerCase()===sameRepo(row)&&m[2].toLowerCase()===row.commit.toLowerCase(),'扩展与固定仓名或版本不一致')
  const path=decodeURIComponent(m[3])
  need(path===item.path&&!/[\\\x00-\x1f]/.test(path)&&path.split('/').every(p=>p&&p!=='.'&&p!=='..'),'扩展文件路径不匹配')
  need((!lines||m[4])&&(!m[5]||Number(m[4])<=Number(m[5])),'扩展实现必须有准确行号')
}
function classify(q){
  if(/换手|轮流|轮到|交棒|换班|换人|回合|轮换|连走|行动权|turn.based/.test(q))return 'turn'
  if(/交单|交货|订单|交付|履约|售卖|收银|结账|卖货|整单|fulfil|order delivery/.test(q))return 'order'
  if(/防误触|手动移动|误移|误触|摇杆|松手|死区|中心漂移|卡键|漂移误动|误操作|多指|误跳|dead.?zone|joystick/.test(q))return 'move'
  if(/旧解|复验|复演|回放|改版|重放|另解|replay|搜索预算/.test(q))return 'replay'
  return ''
}
export function deviceHints(text){
  const found=[]
  if(/触屏|触摸|触控|手机|手指|拇指|触点|多指|双指|touch\b/.test(text))found.push('touch')
  if(/指针|鼠标|pointer\b/.test(text))found.push('pointer')
  if(/键盘|keyboard\b/.test(text))found.push('keyboard')
  if(/手柄|gamepad\b/.test(text))found.push('gamepad')
  return found
}
function extension(patch){
  if(patch===undefined)return []
  need(patch?.version===1&&Array.isArray(patch.records)&&patch.records.length<=128,'需要 version=1 和至多 128 条 records')
  const out=[]
  for(const row of patch.records){
    need(validText(row?.repo,180)&&/^[\w.-]+\/[\w.-]+$/.test(row.repo)&&row.repo.split('/').every(p=>p!=='.'&&p!=='..')&&typeof row.commit==='string'&&/^[\da-f]{40}$/i.test(row.commit),'扩展仓名或版本无效')
    need(validText(row.engine,60)&&validText(row.license,160)&&Array.isArray(row.tags)&&row.tags.length<=36&&row.tags.every(t=>validText(t,50)),'扩展引擎、许可或标签无效')
    checkLink(row,row.licenseProof,false)
    need(Array.isArray(row.lessons)&&row.lessons.length&&row.lessons.length<=24,'每仓需 1–24 条原理')
    for(const item of row.lessons){
      checkLink(row,item,true)
      need([item.principle,item.parameter,item.risk].every(v=>validText(v)),'每条需提供原理、参数与风险')
      const tags=uniq(row.tags)
      const text=clean([item.principle,item.parameter,...tags].join(' '))
      const ds=deviceHints(text)
      const tracks=uniq([item.principle,...tags].map(s=>classify(clean(s))).filter(Boolean))
      out.push({id:'extension/'+sameRepo(row)+'/'+row.commit+'/'+out.length,
        repo:row.repo,commit:row.commit.toLowerCase(),engine:row.engine,status:'external',role:'扩展未分类',topic:'扩展',
        tags,tracks,devices:ds.length?ds:['unknown'],title:item.principle,principle:item.principle,
        observation:item.parameter,parameter:'依扩展所述条件做单项对照，见原场景参数。',risk:item.risk,
        check:'先复核原文件与版本，再记录同样输入下改变一项的前后结果。',symbol:'',
        source:item.url,refs:[item.url],digest:item.blob,license:row.license,licenseUrl:row.licenseProof.url,
        licenseDigest:row.licenseProof.blob,licenseStatus:'reported',scope:'扩展提供固定定位，本站未复核实现、许可正文或素材。'})
    }
  }
  return out
}
function planQuery(query){
  const parts=clean(query).split(/\s+/).filter(Boolean)
  const intents=[],ds=[],words=[]
  for(const part of parts){
    // 明确的仓名或代码标识按原文查，中文意图才进入专题。
    const category=part.includes('/')?'':classify(part)
    const hints=part.includes('/')?[]:deviceHints(part)
    if(/^(死区|摇杆|松手|多指|回合|连走|订单|交单|交货|结账|改版|重放)$/.test(part))words.push(part)
    else if(category)intents.push(category)
    else if(!hints.length||!/^(?:手机|触摸|触控|触屏|键盘|手柄|指针|鼠标|touch|keyboard|gamepad|pointer)$/.test(part))words.push(part)
    ds.push(...hints)
  }
  return {intents:uniq(intents),devices:uniq(ds),words}
}
function stats(rows,hasProof){
  const names=new Set(rows.map(sameRepo))
  const n=fn=>new Set(rows.filter(fn).map(sameRepo)).size
  return {repos:names.size,entries:rows.length,fixed:n(e=>e.status==='fixed'),
    leadOnly:n(e=>e.status==='lead'&&!hasProof.has(sameRepo(e))),lead:n(e=>e.status==='lead'),
    external:n(e=>e.status==='external'),pending:n(e=>e.licenseStatus==='pending'),review:n(e=>e.licenseStatus==='review')}
}
export function createIndex(catalog,patch){
  need(catalog?.version===1&&Array.isArray(catalog.entries),'索引结构无效')
  const extra=extension(patch)
  const seen=new Set()
  const rows=freezeDeep([...catalog.entries.map(e=>({...e,tags:[...e.tags],devices:[...e.devices],tracks:[...e.tracks],refs:[...e.refs]})),
    ...extra.filter(e=>{
      const key=JSON.stringify([sameRepo(e),e.commit,e.source.toLowerCase(),e.principle,e.observation,e.risk,e.license,e.tags])
      if(seen.has(key))return false
      seen.add(key);return true
    })])
  const pinned=new Set(rows.filter(e=>e.status!=='lead').map(sameRepo))
  const full=stats(rows,pinned)
  const searchable=rows.map(e=>clean([e.repo,e.commit,e.title,e.principle,e.observation,e.symbol,e.parameter,e.check,e.risk,e.topic,e.engine,e.license,...e.tags,...e.tracks.map(k=>topics[k])].join(' ')))
  const facets=freezeDeep({
    tags:uniq(rows.flatMap(e=>e.tags)).sort(),engines:uniq(rows.map(e=>e.engine)).sort(),
    licenses:uniq(rows.map(e=>e.license)).sort(),roles:uniq(rows.map(e=>e.role)).sort(),topics:uniq(rows.map(e=>e.topic)).sort()
  })
  function search(filter={}){
    if(typeof filter==='string')filter={q:filter}
    const {q='',mechanism='',device='',status='',licenseStatus='',license='',engine='',role='',topic='',offset=0,limit=10,literal=false}=filter
    need(typeof q==='string'&&q.length<=240&&Number.isInteger(offset)&&offset>=0&&Number.isInteger(limit)&&limit>=0&&limit<=500,'查询最长 240 字，分页从 0 开始，每页最多 500 仓')
    const plan=literal?{intents:[],devices:[],words:clean(q).split(/\s+/).filter(Boolean)}:planQuery(q)
    const groups=new Map(),matches=[]
    const category=Object.keys(topics).find(k=>topics[k]===mechanism)||mechanism
    for(let i=0;i<rows.length;i++){
      const e=rows[i]
      if(device&&!e.devices.includes(device)||category&&!e.tags.includes(category)&&!e.tracks.includes(category))continue
      if(status==='leadOnly'?e.status!=='lead'||pinned.has(sameRepo(e)):status&&e.status!==status)continue
      if(licenseStatus&&e.licenseStatus!==licenseStatus||license&&e.license!==license||engine&&e.engine!==engine||role&&e.role!==role||topic&&e.topic!==topic)continue
      if(!plan.devices.every(d=>e.devices.includes(d))||!plan.words.every(w=>searchable[i].includes(w)))continue
      if(plan.intents.some(k=>!e.tracks.includes(k)&&!searchable[i].includes(clean(q))))continue
      matches.push(e)
      const key=sameRepo(e)
      if(!groups.has(key))groups.set(key,{repo:e.repo,entries:[]})
      groups.get(key).entries.push(e)
    }
    const items=[...groups.values()].slice(offset,offset+limit)
    return {summary:stats(matches,pinned),plan,offset,limit,items}
  }
  return Object.freeze({search,summary:Object.freeze(full),facets})
}
