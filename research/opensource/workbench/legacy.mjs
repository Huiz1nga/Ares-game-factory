// 把本窗口已发布的离线 HTML 放进只在测试期间存在的隔离检查页。使用页面 DOM 输入。
import {readFileSync,writeFileSync} from 'node:fs'
import {items,groups} from './catalog.mjs'
const dir=process.argv[2]
if(!/^browser-[a-f0-9]{32}$/.test(dir))throw Error('需要检查目录')
const value=v=>JSON.stringify(v).replaceAll('<','\\u003c')
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const old=groups.map(([folder])=>read('../'+folder+'/lab.html'))
const direct=items.filter(c=>c.g===2).map(c=>read('../modulators/play/'+c.id+'.html'))
for(const s of [...old,...direct]){
  if(/\b(?:fetch|localStorage|XMLHttpRequest|WebSocket|sessionStorage|import|eval)\b|\b(?:src|href)\s*=|url\((?!#)/i.test(s))throw Error('外部依赖需复核')
}
function inspect(d,g,solo,all){
  const $=id=>d.getElementById(id)
  const q=sel=>d.querySelector(sel)
  const click=id=>$(id).click()
  const T=id=>$(id).textContent
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  const set=(el,v)=>{
    if(el.type==='checkbox')el.checked=v
    else el.value=v
    el.dispatchEvent(new d.defaultView.Event('input',{bubbles:true}))
  }
  function choose(k){
    const b=q('[data-key="'+k+'"]')
    check(b&&!b.disabled,'动作 '+k)
    b.click()
  }
  const out=[]
  for(const c of all.filter(x=>x.g===g&&(solo===null||x.n===solo))){
    const tests=[]
    for(let h=0;h<2;h++){
      if(g===4){
        click('restore')
        const head=d.querySelectorAll('section h2')[c.n]
        check(head.textContent.trim()===c.tab+c.title,'分组 '+head.textContent)
      }else if(solo===null){
        const tab=d.querySelectorAll('nav button')[c.n]
        check(tab.textContent===c.tab,'页签 '+tab.textContent)
        tab.click()
      }
      if(g!==4){
        const title=g===0?'name':g===3?'title':null
        check((title?T(title):q('h1').textContent)===c.title,'别名 '+c.id)
      }
      let observed=''
      if(g===0){
        click('reset')
        const path=[['0','1'],['00133','00233'],['300001','200001'],['1','2'],['01333','02333']][c.n][h]
        for(const k of path){choose(k);click('go')}
        const val=q('#score b').textContent
        if(c.n===1)observed='余 '+T('metrics').match(/氧 (\d+)/)[1]+' 氧'
        else if(c.n===3)observed=T('metrics').match(/幼苗 (\d+)/)[1]+' 棵芽'
        else if(c.n===4)observed='收 '+val+' 篮'
        else observed=val+' 币'
      }else if(g===1){
        choose([[0,1],[1,2],[0,1],[3,0],[0,2]][c.n][h])
        const t=T('status'),parts=t.split(' · ')
        observed=[parts.slice(0,2).join(' · '),parts[1]+' · '+parts[2]?.split('/')[0].replace('岛',''),parts[0]+' · '+parts.at(-1),parts[0],parts[0]+' 币'][c.n]
      }else if(g===2){
        check(T('k'+h)===c.choices[h],c.id+' 动作')
        click('k'+h)
        observed=d.querySelectorAll('.lane strong')[1].textContent
      }else if(g===3){
        const fields=d.querySelectorAll('#controls input, #controls select')
        const j=[0,0,1,2,0,0][c.n]
        set(fields[j],[[2,3],['果果纸纸盒盒','果纸盒果纸盒'],[false,true],[80,0],['访验交','验访交'],[6,2]][c.n][h])
        const t=T('result'),r=T('reason')
        observed=[t.replace('本轮 ',''),t.replace('净得 ',''),t,t.split(' · ')[1],r.match(/向导奖励 (\d+) 分/)?.[0].replace('奖励',''),r.match(/耗油 \d+ 格/)?.[0]][c.n]
      }else{
        const k=c.n
        if(k!==1)set($(['order','due','spin','plan','steps','release'][k]),[['a','b'],[3,3],[0,100],['a','b'],[30,60],[1109,1110]][k][h])
        const t=T(['first','second','third','fourth','fifth','sixth'][k])
        observed=k===0?'准时 '+t.match(/接收 (\d+)/)[1]+' 件':
          k===1?'净 '+t.match(/(立即|等满) -?\d+ 币/g)[h].split(' ')[1].replace('-','−')+' 币':
          k===2?t.match(/落点 [\d.]+ 格/)[0].replace('落点','落在'):
          k===3?t.match(/见面 \d+ 次/)[0]:
          k===4?t.match(/转角 ([\d.]+ 弧度)/)[1]:t.match(/连击 \d+/)[0]
      }
      check(observed===c.results[h],c.id+' '+observed+' ≠ '+c.results[h])
      tests.push(observed)
    }
    out.push(c.tab+'　'+tests.join(' / '))
  }
  return out
}
const src=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'self'">
<style>body{margin:0;color:#17344b;background:#f3f1e8;font:16px/1.72 'Microsoft YaHei UI'}header{padding:15px 28px;background:#aa4b32;color:white;font-weight:bold}section{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:15px}article{padding:9px 14px;background:white;border-radius:13px;white-space:pre-wrap}iframe{position:absolute;left:-1600px;top:0;width:1130px;height:810px}</style><body>
<header>交互复核中</header><section></section>
<script>
const pages=${value([...old,...direct])}, groups=${value(groups)}, items=${value(items)}
const inspect=${inspect.toString()}
const statusBar=document.querySelector('header')
let n=0,pass=0
function next(){
  if(n===pages.length){
    statusBar.textContent='原页操作复核　'+pass+' / 11 页　·　5 册 28 项与 6 份独立页　·　每项两种选择'
    if(pass===pages.length)statusBar.style.background='#147256'
    return
  }
  const f=document.createElement('iframe'),a=document.createElement('article')
  document.querySelector('section').append(a)
  document.body.append(f)
  f.onload=()=>{
    const g=n<5?n:2
    a.textContent=groups[g][1]+(n>=5?' · 独立页':'')+'\\n'
    try{a.textContent+=inspect(f.contentDocument,g,n>=5?n-5:null,items).join('\\n');pass++}
    catch(e){a.textContent+=e.message+' '+e.stack.slice(0,120);a.style.color='#a00'}
    f.remove();n++;next()
  }
  f.srcdoc=pages[n]
}
next()
</script></body></html>`
writeFileSync(new URL(dir+'/legacy.html',import.meta.url),src)
