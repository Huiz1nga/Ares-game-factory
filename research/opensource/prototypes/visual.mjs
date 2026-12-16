import {writeFileSync, readFileSync} from 'node:fs'
if(!/^browser-[a-f0-9]{32}$/.test(process.argv[2]))throw Error('仅支持本地临时子目录')
const src=readFileSync(new URL('lab.html',import.meta.url),'utf8')
const shell=`<!doctype html><html lang="zh"><meta charset="utf-8">
<style>
body{margin:0;background:#eee2c3;display:grid;grid-template-columns:repeat(3,332px)}
article{padding:6px}output{display:block;background:#933e32;color:#fff;text-align:center;font:14px/28px 'Microsoft YaHei UI'}
iframe{display:block;width:320px;height:1290px;border:0}
</style><body><script>
const content=${JSON.stringify(src).replaceAll('<','\\u003c')}
const traces=[
  [0,'11000',1,'15','12','架木桥'],
  [1,'00233',2,'5','0','捞大珠'],
  [2,'200001',2,'12','3','开工'],
  [3,'21111',1,'8','6','采两棵'],
  [4,'02333',1,'12','6','堵外口'],
  [1,'01023',3,'5','0','捞大珠']
]
for(const [i,path,prefix,b,a,next] of traces){
  const holder=document.createElement('article'), f=document.createElement('iframe'), msg=document.createElement('output')
  msg.textContent='载入中'
  holder.append(msg,f);document.body.append(holder)
  f.onload=()=>{
    try{
      const d=f.contentDocument, by=id=>d.getElementById(id), click=id=>by(id).click()
      const check=(pass,why)=>{if(!pass)throw Error(why)}
      const fit=()=>check(d.documentElement.scrollWidth<=320,'宽 '+d.documentElement.scrollWidth)
      d.querySelectorAll('nav button')[i].click()

      const score=()=>by('score').querySelector('b').textContent
      const first=score()
      check(by('picture').querySelector('svg'),'画面缺失')
      check(by('go').disabled,'无选择时不能结算')
      const select=k=>{
        const btn=d.querySelector('[data-key="'+k+'"]')
        check(btn&&!btn.disabled,'不可选 '+k)
        btn.click();check(!by('go').disabled,'不能结算');fit()
      }
      const choose=k=>{select(k);click('go');fit()}
      for(const k of path)choose(k)
      check(by('actions').hidden&&score()===(path==='01023'?a:b),'手动路线错误')
      click('undo');choose(path.at(-1))
      check(by('actions').hidden,'重走失败')
      click('reset');check(first===score(),'重置失败')
      for(const id of ['a','b','c']){
        click(id)
        for(let j=0;j<9&&!by('actions').hidden;j++){click('go');fit()}
        check(by('actions').hidden&&score()===(id==='a'?a:id==='b'?b:['13','2','3','6','6'][i]),id+' 结算错误')
      }
      by('trail').querySelector('button').click()
      check(!by('actions').hidden&&score()===first,'回退失败')
      for(const k of path.slice(0,prefix))choose(k)
      d.querySelectorAll('nav button')[(i+1)%5].click()
      d.querySelectorAll('nav button')[i].click()
      check(by('trail').children.length===prefix,'进度遗失')
      select(path[prefix]);click('undo')
      check(by('go').disabled&&by('trail').children.length===prefix,'预览未撤销')
      select(path[prefix])
      check(by('go').textContent.includes(next),'动作错误')
      d.querySelector('details').open=true;fit()
      d.querySelector('details').open=false
      check(d.documentElement.scrollHeight<=1290,'高 '+d.documentElement.scrollHeight)
      msg.textContent='320 px · 操作、重放、复位通过'
      msg.style.background='#147256'
    }catch(e){msg.textContent=e.message}
  }
  f.srcdoc=content
}
</script></body></html>`
writeFileSync(new URL('./'+process.argv[2]+'/narrow.html',import.meta.url),shell)
