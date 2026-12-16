// 仅接收本地可信工厂。剪段携带输入前缀与核对摘要，不接受可执行对象或存档补丁。
const MAX=7200, LIMIT=65536, HZ=60
const fields=['engine','world','pattern','feel','difficulty','seed','target']
const names=['left','right','up','down','action']
const ok=(condition,reason)=>{if(!condition)throw new TypeError(reason)}
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const json=JSON.stringify
const clone=x=>JSON.parse(json(x))
function key(value,allowed){
  ok(integer(value,0,31)&&(value&allowed)===value,'未知按键')
  return value
}
async function checksum(text){
  const hash=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
export function rules(config,revision,allowed=31){
  ok(config&&typeof config==='object'&&Object.keys(config).length===fields.length,'配置数量')
  ok(fields.slice(0,5).every(k=>typeof config[k]==='string'&&/^[a-z][a-z0-9-]{0,29}$/.test(config[k])),'配置标识')
  ok(integer(config.seed,1,9999)&&[3,5,7].includes(config.target),'种子或目标')
  ok(typeof revision==='string'&&/^[0-9a-f]{64}$/.test(revision)&&integer(allowed,1,31),'版本或按键范围')
  const cfg=Object.fromEntries(fields.map(k=>[k,config[k]]))
  return Object.freeze({format:'cut21/1',hz:HZ,revision,allowed,config:Object.freeze(cfg)})
}
function checkRules(c){
  ok(Object.isFrozen(c)&&Object.isFrozen(c.config)&&json(c)===json(rules(c.config,c.revision,c.allowed)),'使用规则工厂固定赛制')
}
function begin(factory,c){
  const s=factory({...c.config})
  const p=s.snapshot()
  ok(p.tick===0&&p.status==='playing'&&fields.every(k=>p[k]===c.config[k]),'初始场景不符')
  return s
}
function advance(game,mask,tick){
  const input=Object.fromEntries(names.map((k,i)=>[k,Boolean(mask&(1<<i))]))
  game.step(1/HZ,input)
  const s=game.snapshot()
  ok(s.tick===tick&&['playing','won','lost'].includes(s.status),'模拟步中断')
  return s
}
function compress(masks){
  const runs=[]
  for(const x of masks){
    const last=runs.at(-1)
    if(last&&last[0]===x)last[1]++
    else runs.push([x,1])
  }
  return runs
}
function expand(seq,cut,c){
  ok(Array.isArray(seq)&&seq.length<=cut,'片段格式')
  const masks=[]
  for(const item of seq){
    ok(Array.isArray(item)&&item.length===2,'输入段格式')
    const m=key(item[0],c.allowed)
    ok(m!==masks.at(-1)&&integer(item[1],1,cut-masks.length),'输入段长度或重复')
    for(let i=0;i<item[1];i++)masks.push(m)
  }
  ok(masks.length===cut,'前缀缺步')
  return masks
}
// cut 是最后一个历史步，show 是可见预演的长度。不会序列化 cut 后的原路线。
export async function packCut(factory,c,masks,{cut=masks.length,show=Math.min(cut,45)}={}){
  checkRules(c)
  ok(Array.isArray(masks)||masks instanceof Uint8Array,'需要按步输入')
  ok(integer(cut,1,MAX-1)&&cut<=masks.length&&integer(show,1,Math.min(cut,300)),'剪段范围')
  const frames=Array.from(masks.slice(0,cut),m=>key(m,c.allowed))
  const game=begin(factory,c)
  let end
  try{
    for(let i=0;i<cut;i++){
      end=advance(game,frames[i],i+1)
      ok(end.status==='playing','已结算，不能接管')
    }
    end=json(end)
  }finally{game.dispose?.()}
  const body={rules:c,cut,show,runs:compress(frames),state:await checksum(end)}
  return json({body,digest:await checksum(json(body))})
}
export async function openCut(factory,c,text){
  checkRules(c)
  ok(typeof text==='string'&&text.length>0&&text.length<=LIMIT,'包长度')
  let obj
  try{obj=JSON.parse(text)}catch{throw new TypeError('不是完整 JSON')}
  const b=obj?.body
  ok(b&&json(Object.keys(obj))==='["body","digest"]'&&json(Object.keys(b))==='["rules","cut","show","runs","state"]','包结构')
  ok(json(b.rules)===json(c),'非同版同局')
  ok(integer(b.cut,1,MAX-1)&&integer(b.show,1,Math.min(300,b.cut)),'剪段范围')
  const frames=expand(b.runs,b.cut,c)
  ok(typeof b.state==='string'&&/^[a-f0-9]{64}$/.test(b.state)&&obj.digest===await checksum(json(b)),'包摘要不符')
  const game=begin(factory,c),preview=[]
  let last,ready=false,closed=false
  try{
    for(let i=0;i<frames.length;i++){
      last=advance(game,frames[i],i+1)
      ok(last.status==='playing','历史已结算')
      if(i>=b.cut-b.show)preview.push({mask:frames[i],snapshot:clone(last)})
    }
    ok(await checksum(json(last))===b.state,'重演观测不一致')
  }catch(e){game.dispose?.();throw e}
  const active=()=>ok(!closed,'已释放')
  const state=()=>{active();return {armed:ready,held:frames.at(-1),snapshot:clone(last)}}
  return Object.freeze({
    state,
    preview:()=>{active();return clone(preview)},
    // 只有明确同步电平才能开始。该操作本身永不走时，也不产生新的按键沿。
    arm(mask){
      active()
      ready=last.status==='playing'&&key(mask,c.allowed)===frames.at(-1)
      return ready
    },
    pause(){active();ready=false},
    sample(mask){
      active()
      if(mask==null){ready=false;return state()}
      ok(ready,'请先对齐接手按键')
      ok(frames.length<MAX,'分支超过预算')
      const input=key(mask,c.allowed)
      last=advance(game,input,frames.length+1)
      frames.push(input)
      if(last.status!=='playing')ready=false
      return state()
    },
    // 续玩的每一步均单独写入新序列。原片段字符串不变。
    exportFrames(){active();return frames.slice()},
    close(){if(!closed){closed=true;game.dispose?.()}}
  })
}
