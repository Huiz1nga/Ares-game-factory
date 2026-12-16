// 创建内嵌六个真实离线页的窄屏校验母版。只操纵表单与导航。
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=readFileSync(new URL('lab.html',import.meta.url),'utf8')
const out=new URL('../../../.local/horizons/',import.meta.url)
mkdirSync(out,{recursive:true})
const html=`<!doctype html><meta charset="utf-8"><style>
body{margin:0;display:grid;grid-template-columns:repeat(3,340px);background:#d7d6be}
section{padding:6px}iframe{display:block;border:none;width:328px;height:980px}
output{background:#842c25;padding:6px;color:white;display:block;text-align:center;font:13px/18px 'Microsoft YaHei UI'}
</style><body><script>
const src=${JSON.stringify(read).replaceAll('<','\\u003c')}
const tests=[[1,'3','2 分'],[0,'果纸盒果纸盒','8 分'],[1,true,'成立'],[2,'50','松得太早'],[0,'访访交','未完成'],[0,'3','港→桥→市']]
for(const [index,[k,v,expected]] of tests.entries()){
  const panel=document.createElement('section')
  const frame=document.createElement('iframe')
  const label=document.createElement('output')
  panel.append(label,frame);document.body.append(panel)
  label.textContent='加载'
  frame.onload=()=>{
    const w=frame.contentWindow,d=w.document
    try{
      d.querySelectorAll('nav button')[index].click()
      const first=d.getElementById('result').textContent
      const act=()=>{
        const input=d.querySelectorAll('input, select')[k]
        if(input.type==='checkbox')input.checked=v
        else input.value=v
        input.dispatchEvent(new w.Event('input'))
        if(!d.getElementById('result').textContent.includes(expected))throw Error('结果不同')
      }
      act()
      if(index===3){
        const key=d.getElementById('pulse')
        for(const event of ['keydown','keyup'])key.dispatchEvent(new w.KeyboardEvent(event,{code:'Space',bubbles:true}))
        if(!d.getElementById('live').textContent.includes('实按'))throw Error('试奏按键未响应')
      }
      d.getElementById('reset').click()
      if(d.getElementById('result').textContent!==first)throw Error('重置失败')
      act()
      if(d.documentElement.scrollWidth>328)throw Error('宽度溢出')
      if(d.documentElement.scrollHeight>980)throw Error('高度截断 '+d.documentElement.scrollHeight)
      label.textContent='通过 · 修改 / 重置 / 重放'
      label.style.background='#097067'
    }catch(e){label.textContent=e.message}
  }
  frame.srcdoc=src
}
</script>`
writeFileSync(new URL('narrow.html',out),html)
