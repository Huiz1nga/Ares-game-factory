// 在独立页面的真实 DOM 上测试按钮、边界与重置。合成双击使用两次固定事件时间。
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const out=new URL('../../../.local/modulators/',import.meta.url)
mkdirSync(out,{recursive:true})
const specs=[
  ['tide',0,[8,0],[3,3],5,8],
  ['tea',1,[4,10],[6,6],4,4],
  ['leap',1,[0,7],[4,4],2,0],
  ['route',1,[14,2],[11,5],8,8],
  ['snow',0,[6,0],[0,6],1,3],
  ['beat',1,[2,7],[4,4],60,2]
]
const pages=[...specs.map(([id])=>'play/'+id+'.html'),'lab.html'].map(name=>readFileSync(new URL(name,import.meta.url),'utf8'))
const html=`<!doctype html><meta charset="utf-8"><style>
body{margin:0;display:grid;grid-template-columns:repeat(3,332px);background:#dedbd0}
section{padding:6px}iframe{display:block;border:none;width:320px;height:1100px}section:last-child{grid-column:1/4;padding-top:4px}section:last-child iframe{height:1180px}
output{background:#842c25;padding:6px;color:white;display:block;text-align:center;font:13px/18px 'Microsoft YaHei UI'}
</style><body><script>
const pages=${JSON.stringify(pages).replaceAll('<','\\u003c')}
const specs=${JSON.stringify(specs)}
for(const [index,src] of pages.entries()){
  const panel=document.createElement('section')
  const frame=document.createElement('iframe')
  const label=document.createElement('output')
  panel.append(label,frame);document.body.append(panel)
  label.textContent='加载'
  frame.onload=()=>{
    const w=frame.contentWindow,d=w.document,find=k=>d.getElementById(k)
    const check=(x,note)=>{if(!x)throw Error(note)}
    const size=()=>check(d.documentElement.scrollWidth<=320&&d.documentElement.scrollHeight<=(index===6?1180:1100),'尺寸 '+d.documentElement.scrollWidth+'×'+d.documentElement.scrollHeight)
    const scores=()=>Array.from(d.querySelectorAll('footer strong'),e=>parseInt(e.textContent,10))
    const compare=expected=>check(String(scores())===String(expected),'预期 '+expected+' 实际 '+scores())
    const input=find('value')
    const slide=n=>{input.value=n;input.dispatchEvent(new w.Event('input'))}
    try{
      const all=index===6
      for(const [i,[id,choice,initial,alternative,near,bScore]] of specs.entries()){
        if(!all&&i!==index)continue
        if(all)d.querySelectorAll('nav button')[i].click()
        compare(initial);size()
        check(find('brief').textContent.includes('B 得 '+initial[1]+' '),'制作单初始收益')
        d.querySelector('details').open=true
        check(d.documentElement.scrollWidth<=320,'说明超宽')
        d.querySelector('details').open=false
        const first=input.value
        check(find('flip').textContent==='优选反转','缺少反转')
        find('k'+(1-choice)).click();compare(alternative)
        find('k'+choice).click();compare(initial)
        slide(near);compare([initial[0],bScore])
        check(find('brief').textContent.includes('B 得 '+bScore+' '),'制作单调整收益')
        find('plus').click();check(+input.value===near+Number(input.step),'增加')
        find('minus').click();compare([initial[0],bScore])
        check(find('flip').textContent!=='优选反转','边界错')
        for(let k=+input.min;k<=+input.max;k+=+input.step){slide(k);size()}
        if(id==='beat'){
          slide(60)
          const send=(time,type)=>{
            const event=type==='key'?new w.KeyboardEvent('keydown',{code:'Space',bubbles:true,cancelable:true}):
              new w.PointerEvent('pointerdown',{isPrimary:true,button:0,pointerType:'touch',bubbles:true})
            Object.defineProperty(event,'timeStamp',{value:time})
            ;(type==='key'?d.body:find('tap')).dispatchEvent(event)
          }
          send(10,'touch');send(250,'touch');compare([7,7])
          send(1000,'key');send(1400,'key');compare([2,2])
          send(2000,'touch');send(2180,'touch');compare([2,7])
        }
        find('reset').click()
        compare(initial);check(input.value===first,'复位')
        size()
      }
      label.textContent=(all?'合集':'320 px')+' · 换招 / 调参 / 复位通过'
      label.style.background='#097067'
    }catch(e){label.textContent=e.message}
  }
  frame.srcdoc=src
}
</script>`
writeFileSync(new URL('narrow.html',out),html)
