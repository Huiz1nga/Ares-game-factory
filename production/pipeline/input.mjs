import {MAX_TEXT} from '../../studio/model.mjs'
import {createHash} from 'node:crypto'

export const maxBytes=256*1024
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const digest=value=>sha(JSON.stringify(value))
export function demand(condition,reason) {
  if(!condition) throw new Error(reason)
}
export function objectKeys(value,allowed,where) {
  demand(value!==null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype,where+'应为 JSON 对象')
  demand(Object.keys(value).every(key=>allowed.includes(key)),where+'含未声明字段')
}

// JSON.parse 默认只保留重复键的最后一项。匿名工单不允许这种隐式更改。
export function parseJSON(bytes,maxDepth=5) {
  demand(bytes.length<=maxBytes,'输入最多 256 KiB')
  const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  let data
  try {data=JSON.parse(raw)} catch {throw new Error('输入必须为有效的 UTF-8 JSON')}
  const stack=[]
  for(const token of raw.matchAll(/"(?:\\.|[^"\\])*"|[{}[\]]/gs)) {
    const word=token[0]
    if(word==='{' || word==='[') {
      demand(stack.length<maxDepth,'输入层级超过工单结构')
      stack.push(new Set())
    } else if(word==='}' || word===']') stack.pop()
    else if(stack.length && /^\s*:/.test(raw.slice(token.index+word.length))) {
      const key=JSON.parse(word)
      demand(!stack.at(-1).has(key),'同一对象含重复字段')
      stack.at(-1).add(key)
    }
  }
  return data
}

const anonymous=/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/
const reference=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/
const contact=/\S+@\S+\.\S+|(?:\+?86[- ]?)?1[3-9](?:[ -]?\d){9}|\d{17}[\dxX]|(?:微信号|手机号|身份证号|电话号码|真实姓名|邮箱)\s*[:：=]|https?:\/\/|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/i

export function validate(data) {
  const list=Array.isArray(data)?data:[data]
  demand(list.length>0 && list.length<=32,'一次接收 1 至 32 条创意')
  const seen=new Set()
  return list.map((item,i)=>{
    const label='第 '+(i+1)+' 条'
    objectKeys(item,['id','text','picks','synthetic'],label)
    if('id' in item) {
      demand(typeof item.id==='string' && anonymous.test(item.id),label+'的匿名编号格式不正确')
      demand(!seen.has(item.id),label+'的匿名编号重复')
      seen.add(item.id)
    }
    demand(!('synthetic' in item) || typeof item.synthetic==='boolean',label+'的 synthetic 应为布尔值')
    demand('text' in item || 'picks' in item,label+'需要 text 或 picks')
    const {text='',picks=[]}=item
    demand(typeof text==='string' && text.length<=MAX_TEXT && text.isWellFormed(),label+'原话应为最多 '+MAX_TEXT+' 字符的字符串')
    demand(!contact.test(text.normalize('NFKC')),label+'含疑似联系方式、链接或控制符，请先脱敏')
    demand(Array.isArray(picks) && picks.length<=24,label+'的 picks 应为最多 24 项的数组')
    const refs=new Set()
    for(const p of picks) {
      objectKeys(p,['gameId','momentId','priority'],label+'参考')
      for(const key of ['gameId','momentId']) {
        demand(typeof p[key]==='string' && reference.test(p[key]),label+'参考编号无效')
      }
      demand(['must','prefer','exclude'].includes(p.priority),label+'参考优先级无效')
      const id=p.gameId+'/'+p.momentId
      demand(!refs.has(id),label+'同一时刻只能选择一次')
      refs.add(id)
    }
    demand(new Set(picks.map(p=>p.gameId)).size<=3,label+'最多参考三款作品')
    return {text,picks:structuredClone(picks),...(item.id?{id:item.id}:{}),synthetic:item.synthetic===true}
  })
}
