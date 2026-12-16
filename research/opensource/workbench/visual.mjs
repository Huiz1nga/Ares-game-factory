import {readFileSync,writeFileSync} from 'node:fs'
import {items} from './catalog.mjs'
const dir=process.argv[2]
if(!/^browser-[a-f0-9]{32}$/.test(dir))throw Error('需要本地临时目录')
const value=v=>JSON.stringify(v).replaceAll('<','\\u003c')
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const files=JSON.parse(read('manifest.json'))
function test(d,j,all,entries){
 const q=s=>d.querySelector(s),by=id=>d.getElementById(id),click=id=>by(id).click()
 const check=(ok,t)=>{if(!ok)throw Error(t)}
 const fit=()=>check(d.documentElement.scrollWidth<=d.documentElement.clientWidth,'溢出 '+d.documentElement.scrollWidth)
 const count=()=>by('list').childElementCount
 const set=(id,v)=>{
   by(id).value=v
   by(id).dispatchEvent(new d.defaultView.Event(id==='search'?'input':'change',{bubbles:true}))
 }
 if((d.documentElement.dataset.theme==='dark')!==(j===1))click('theme')
 check(count()===28,'首屏数量')
 fit()
 for(const c of all){
   const btn=q('[data-id="'+c.id+'"]')
   btn.click()
   check(by('question').textContent===c.q,'题名 '+c.id)
   check(by('hint').textContent.includes(c.tab)&&q('#art svg'),'标题或插图 '+c.id)
   const entry=entries.find(e=>e.id===c.id)
   check(by('go').getAttribute('href')===(j===1?entry.bookFile:entry.singleFile),'链接 '+c.id)
   const direct=j!==1&&c.g===2
   check(by('full').hidden===!direct&&by('full').getAttribute('href')===(direct?entry.bookFile:null),'整册 '+c.id)
   check(by('go').target==='_blank'&&by('go').rel.includes('noopener'),'窗口')
   click('a')
   check(q('#a strong').textContent===c.results[0]&&q('#b strong').textContent===c.results[1],'结果')
   click('b');check(by('b').getAttribute('aria-pressed')==='true','选择态')
   fit()
 }
 set('search','  跳跃   离台  ');check(count()===1&&q('[data-id="leap"]'),'交叉关键词')
 set('search','<img src=x>');check(count()===0&&!by('empty').hidden&&!q('img'),'无结果')
 click('reset');check(count()===all.length,'重置')
 set('decision','核对线索');set('effect','候选数量')
 check(count()===2,'两类核对')
 q('[data-action="操控"]').click();check(count()===0,'叠加过滤')
 click('clear')
 for(const btn of d.querySelectorAll('.tabs button')){
   btn.click()
   check(count()===all.filter(e=>!btn.dataset.action||e.action===btn.dataset.action).length,'动作标签')
 }
 click('clear')
 for(const id of ['decision','effect']){
   for(const opt of by(id).options){
     set(id,opt.value);fit()
     check(count()===all.filter(c=>!opt.value||c[id]===opt.value).length,id)
   }
   click('clear')
 }
 set('search',['围塘','双拍','核验'][j]);click('b')
 check(count()===1,'别名 '+count())
 fit()
 d.defaultView.scrollTo(0,0)
}
const page=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<style>body{margin:0;display:flex;align-items:flex-start;background:#ced6dc;gap:6px}article{flex:none}output{display:block;background:#92371f;color:white;line-height:34px;font-size:14px;text-align:center}iframe{border:0;height:1200px;display:block}</style><body>
<script>
const test=${test.toString()},items=${value(items)},files=${value(files.entries)}
const normal=${value(read('index.html'))},lite=${value(read('compact.html'))}
for(const [j,width] of [320,360,412].entries()){
 const box=document.createElement('article'),flag=document.createElement('output'),f=document.createElement('iframe')
 box.style.width=f.style.width=width+'px'
 flag.textContent='等待测试';box.append(flag,f);document.body.append(box)
 f.onload=()=>{
  try{
   test(f.contentDocument,j,items,files)
   flag.textContent=width+' px · '+(j===1?'精简':'标准')+' · 28 项选择与落点通过'
   flag.style.background='#147256'
  }catch(e){flag.textContent=e.message}
 }
 f.srcdoc=j===1?lite:normal
}
</script></body></html>`
writeFileSync(new URL(dir+'/mobile.html',import.meta.url),page)
