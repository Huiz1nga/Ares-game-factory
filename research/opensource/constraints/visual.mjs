import {writeFileSync, readFileSync} from 'node:fs'
const src=readFileSync(new URL('lab.html',import.meta.url),'utf8')
const shell=`<!doctype html><html lang="zh"><meta charset="utf-8">
<style>
body{margin:0;background:#eee2c3;display:grid;grid-template-columns:repeat(3,332px)}
article{padding:6px}output{display:block;background:#933e32;color:#fff;text-align:center;font:14px/28px 'Microsoft YaHei UI'}
iframe{display:block;width:320px;height:1170px;border:0}
</style><body><script>
const content=${JSON.stringify(src).replaceAll('<','\\u003c')}
const traces=[
  [0,'01210212',3,'邮票 15','空位'],
  [1,'12345',2,'岛印 3','绿泉'],
  [2,'000100011',5,'寄出 3','回流'],
  [3,'012',2,'核验成功','黄格'],
  [4,'0201010',4,'现金 28','现金'],
  [3,'301',3,'剩 2','黄格']
]
for(const [i,path,prefix,end,visibleText] of traces){
  const holder=document.createElement('article'), f=document.createElement('iframe'), msg=document.createElement('output')
  msg.textContent='载入中'
  holder.append(msg,f);document.body.append(holder)
  f.onload=()=>{
    try{
      const d=f.contentDocument, by=id=>d.getElementById(id), click=id=>by(id).click()
      const check=(pass,why)=>{if(!pass)throw Error(why)}
      const fit=()=>check(d.documentElement.scrollWidth<=320,'宽 '+d.documentElement.scrollWidth)
      const select=k=>{
        const b=d.querySelector('#actions [data-key="'+k+'"]')
        check(b&&!b.disabled,'没有动作 '+k);b.click()
      }
      d.querySelectorAll('nav button')[i].click()
      const first=by('status').textContent
      check(d.querySelector('#picture svg')&&by('help').textContent.includes(visibleText)||i===0&&d.querySelector('#picture svg').textContent.includes(visibleText),'画面缺失')
      for(const key of path){select(key);fit()}
      check(by('status').textContent.includes(end),by('status').textContent)
      check(!by('result').hidden,'未结算')
      click('undo');select(path.at(-1))
      check(by('status').textContent.includes(end),'重走无效')
      click('reset');check(first===by('status').textContent,'复位失败')
      click('a');check(!by('result').hidden,'对照 A')
      click('b');check(!by('result').hidden,'对照 B')
      click(i===0?'v0':'v1')
      if(i===0)check(by('callout').textContent.includes('第 2 步'),'未阻断')
      if(i===2)check(by('status').textContent.includes('寄出 3'),'顺序重放')
      click('a')
      if(i===2)check(by('status').textContent.includes('寄出 2'),'改回流后 A 应为 2')
      if(i===4)check(by('status').textContent.includes('现金 45'),'十日双窑结算')
      click('b')
      if(i===0)check(by('callout').textContent.includes('第 2 步'),'小仓对照未阻断')
      if(i===4)check(by('status').textContent.includes('现金 42'),'十日单窑结算')
      if(i===3){
        for(let n=1;n<=6;n++){
          click('new')
          let count=0
          while(by('result').hidden&&count++<4){
            if(by('assist').getAttribute('aria-pressed')!=='true')click('assist')
            d.querySelector('#actions .best').click()
          }
          check(by('status').textContent.includes('核验成功'),'证据交集不唯一')
        }
        if(by('assist').getAttribute('aria-pressed')==='true')click('assist')
      }
      click(i===0?'v1':'v0')
      click('reset');for(const k of path)select(k)
      d.querySelectorAll('#tape button')[prefix-1].click()
      check(by('turn').textContent.startsWith(prefix+' /'),'截断错误')
      click('explain');fit()
      check(f.contentWindow.getComputedStyle(d.querySelector('.rule')).display!=='none','展开规则')
      click('explain')
      d.querySelector('details').open=true
      check(by('ticket').textContent.length>15,'制作单为空');fit()
      d.querySelector('details').open=false
      click('assist');fit()
      check(d.documentElement.scrollHeight<=1170,'高 '+d.documentElement.scrollHeight)
      msg.textContent='320 px · 操作、重放、复位通过'
      msg.style.background='#147256'
    }catch(e){msg.textContent=e.message}
  }
  f.srcdoc=content
}
</script></body></html>`
writeFileSync(new URL('./'+process.argv[2]+'/narrow.html',import.meta.url),shell)
