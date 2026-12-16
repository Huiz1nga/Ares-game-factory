// 离线构建辅助。白名单只规定本轮可研究的三个公开文章地址，不存项目 ID、游戏名、操作或评级。
import {createHash} from 'node:crypto'
import {extract} from './recognize.mjs'
export const pages=Object.freeze([
  "https://metroid.nintendo.com/dread/news/metroid-dread-report-vol-11/",
  "https://news.xbox.com/en-us/podcast/wo-long-fallen-dynasty-halo-infinite-season-3-pinball-fx/",
  "https://news.xbox.com/en-us/podcast/hi-fi-rush-redfall-and-the-developer_direct/"
])
export const digest=x=>createHash('sha256').update(x).digest('hex')
export const plain=s=>s.replace(/<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>/gi,' ')
  .replace(/<[^>]*>/g,' ').replace(/&(?:amp|nbsp|quot|#39|#8217|#8211);/g,k=>({
    '&amp;':'&','&nbsp;':' ','&quot;':'"','&#39;':"'",'&#8217;':'’','&#8211;':'–'
  })[k]).replace(/\s+/g,' ').trim()
function clean(s){return (s||'').replace(/[™®©]/g,'').toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu,'')}
export function bind(doc,catalog){
  if(!pages.includes(doc.url)||!doc.title||!doc.date||!doc.platform||!doc.topic)return null
  // 版本词和数字全部保留。文档日期须在原作发行年，页面所属平台须在目录中。
  const rows=catalog.filter(r=>clean(r.en)===clean(doc.title)&&String(r.year)===doc.date.slice(0,4)
    &&r.platforms?.includes(doc.platform)&&r.url?.startsWith('https://')
    &&(!r.steamId||r.url==='https://store.steampowered.com/app/'+r.steamId+'/'))
  return rows.length===1?rows[0]:null
}
function topicFor(t,part,index,platform){
  // 访谈合辑必须能在同一话题区间查到完整产品名及发行语境，后半段其他话题不能借证。
  if(platform==='Switch')return !!clean(t)
  const prior=part.slice(Math.max(0,index-31),index).join(' ')
  const mark=clean(prior).lastIndexOf(clean(t))
  return mark>=0&&/\blaunch day\b/iu.test(prior)&&!/switch(?:ing)? (?:to|over to) (?:the )?next game/i.test(prior)
}
export function parse(html,url){
  if(!pages.includes(url)||typeof html!=='string'||html.length>2000000)throw Error('文档不在批准范围')
  const title=plain(html.match(/<title\b[^>]*>([\s\S]{1,350}?)<\/title>/i)?.[1]||'')
  const sw=new URL(url).hostname.endsWith('.nintendo.com')
  const platform=sw?'Switch':'Xbox'
  if(sw&&!/for the Nintendo Switch/i.test(title)||!sw&&!/ - Xbox Wire$/i.test(title))throw Error('站点署名不符')
  const product=sw?title.split(/ for the Nintendo Switch/i)[0].replace(/[™®]/gu,''):title.split(',')[0]
  if(!product||product===title)throw Error('标题不足以核对版本')
  const dateText=sw?html.match(/[\w-]*header-date">([A-Za-z]+ \d{1,2}, 20\d\d)<\//iu)?.[1]:
    html.match(/"datePublished"\s*:\s*"(20\d\d-\d\d-\d\d)T/i)?.[1]
  if(!dateText)throw Error('没有可核日期')
  const date=new Date(dateText+' 00:00:00 UTC').toISOString().slice(0,10)
  if(!sw&&html.match(/rel="canonical"\s+href="([^"]+)"/i)?.[1]!==url)throw Error('主地址不符')
  const text=html.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/ig,' ')
  const part=Array.from(text.matchAll(/<p\b[^>]*>([\s\S]+?)<\/p>/ig),m=>plain(m[1]))
  const items=[]
  for(const [index,p] of part.entries()){
    const [e]=extract(p)
    if(!e)continue
    const fragment=p.slice(e.at,e.at+e.size)
    let last=e.at
    for(const [at,w] of e.terms){
      if(at<last||p.slice(at,at+w.length)!==w||at+w.length>e.at+e.size)throw Error('偏移错误')
      last=at+w.length
    }
    items.push({url,title:product,date,platform,topic:topicFor(product,part,index,platform),
      paragraph:index+1,length:p.length,digest:digest(p),fragment:digest(fragment),...e})
  }
  if(!items.length)throw Error('找不到明确控制关系，隔离 '+url)
  const negative=items.find(x=>x.kind==='autosync')
  if(negative)return negative
  if(items.length!==1)throw Error('同一文档多义，隔离')
  return items[0]
}
