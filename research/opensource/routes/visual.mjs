import {readFileSync,writeFileSync} from 'node:fs'
import {specs} from './model.mjs'
const dir=process.argv[2]
if(!/^browser-[a-f0-9]{32}$/.test(dir))throw Error('需要本地临时目录')
const src=specs.map(s=>readFileSync(new URL(s.id+'.html',import.meta.url),'utf8'))
const s=`<!doctype html><html lang="zh"><meta charset="utf-8">
<style>body{margin:0;display:flex;align-items:start;gap:8px;background:#acd1c9}output{display:block;color:white;font:14px/32px 'Microsoft YaHei UI';text-align:center;background:#b04029}iframe{height:1440px;display:block;border:0}</style><body><script>
const pages=${JSON.stringify(src).replaceAll('<','\\u003c')}
for(const [i,html] of pages.entries()){
 const article=document.createElement('article'),frame=document.createElement('iframe'),flag=document.createElement('output')
 frame.width=320
 flag.textContent='加载中';article.append(flag,frame);document.body.append(article)
 frame.onload=()=>{
  try{
   const d=frame.contentDocument,by=id=>d.getElementById(id),click=id=>by(id).click()
   const check=(ok,msg)=>{if(!ok)throw Error(msg)}
   const fit=()=>check(d.documentElement.scrollWidth<=320,'页面超宽 '+d.documentElement.scrollWidth)
   const press=k=>{const action=d.querySelector('[data-key="'+k+'"]');check(action&&!action.disabled,'无法执行 '+k);action.click();fit()}
   const score=()=>parseInt(by('done').textContent)
   const sums=[[[4,0],[4,12]],[[10,6],[10,12]],[[11,7],[2,7]]][i]
   check(d.querySelector('#picture svg')&&by('undo').disabled,'首帧或撤步')
   for(const m of [0,1]){
    click('m'+m)
    const init=by('stats').textContent
    for(const j of [0,1]){
     const want=sums[m][j]
     check(parseInt(by('r'+j).querySelector('b').textContent)===want,'对照金额')
     click('try'+j);press(0);press(0)
     check(!by('done').hidden&&score()===want,'回放错误')
     click('undo');press(0)
     check(score()===want,'撤步失效')
     by('history').firstElementChild.click()
     check(by('stats').textContent===init,'起点有误')
     press(j);press(0);press(0)
     check(score()===want,'手动不符')
     click('reset');check(by('stats').textContent===init,'重启未复位')
     fit()
    }
   }
   click('m'+(i===2?1:0))
   for(const k of [[1,1,0],[0,0,1],[0,1,0]][i])press(k)
   check(score()===[8,12,9][i],'补救错误')
   click('undo')
   by('rule').parentNode.open=true; fit();by('rule').parentNode.open=false
   if(i===1){click('reset');press(1);press(0);check(by('buttons').children[1].disabled,'缺料也能拼盘')}
   check(d.documentElement.scrollHeight<=1440,'高度 '+d.documentElement.scrollHeight)
   flag.textContent='320 px · 选择、对照、撤步和补救通过'
   flag.style.background='#147256'
  }catch(e){flag.textContent=e.message}
 }
 frame.srcdoc=html
}
</script></body></html>`
writeFileSync(new URL(dir+'/screens.html',import.meta.url),s)
