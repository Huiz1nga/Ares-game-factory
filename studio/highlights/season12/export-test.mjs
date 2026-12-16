// 由公开 assemble 生成单文件，在空白浏览器从 T0 实际按键至片尾。
// 这里只保存身份与画布摘要，HTML 本体可随配方重新生成。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {assemble} from '../../forge/export.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {base,read,hash,expand} from './choreography.mjs'
import {isolated} from './browser.mjs'
import {clips} from './manifest.mjs'
const timelines=read('timeline.json'),rows=read('choices.json')
const controls={1:['ArrowLeft',37],2:['ArrowRight',39],4:['ArrowUp',38],8:['ArrowDown',40],16:['Space',32]}
const script=path=>'data:text/javascript;base64,'+readFileSync(base(path)).toString('base64')
const outputs=[]
await isolated(async({request,product,evaluate})=>{
  for(const [i,c] of clips.entries()){
    const {recipe,html,slug}=await assemble(read('./recipes/'+c.id+'.json'),url=>readFileSync(url,'utf8'))
    assert.equal(hash(html),recipe.sha256)
    const resolved=readRecipe(recipe)
    assert.deepEqual(resolved.config,c.config)
    assert.deepEqual(resolved.ids,c.recipe.ids)
    assert.deepEqual(resolved.selections.map(s=>s.key),c.sourceKeys)
    const page=await request('Page.navigate',{url:'data:text/html;base64,'+Buffer.from(html).toString('base64')})
    assert.ok(!page.errorText)
    for(let n=0;n<150;n++){
      if(await evaluate(()=>document.querySelector('#screen .zcplay')?.dataset.state==='ready'))break
      await new Promise(r=>setTimeout(r,40))
    }
    const {id,config}=c,t=timelines[id],expected=rows[i]
    const start=await evaluate(async ({engine,art,finish,config,keys})=>{
      const {createScene}=await import(engine),{withQuestArt}=await import(art),{decorate}=await import(finish)
      let applied=0
      const reference=decorate(withQuestArt(createScene,{onDraw(){applied++}}))(config)
      const cv=document.createElement('canvas');cv.width=960;cv.height=540
      const ctx=cv.getContext('2d',{alpha:false})
      const real=document.querySelector('#screen canvas')
      const check=()=>{
        const before=applied
        reference.draw(ctx)
        if(config.composition&&before===applied)throw Error('缺少指定构图')
        const rgba=real.getContext('2d').getImageData(0,0,960,540).data
        const target=ctx.getImageData(0,0,960,540).data
        let mismatch=0
        for(let k=0;k<target.length;k++)if(rgba[k]!==target[k])mismatch++
        return {mismatch,png:real.toDataURL().split(',')[1],score:parseInt(document.querySelector('[data-score]').textContent),state:document.querySelector('.zcplay').dataset.state}
      }
      const opening=check()
      let now=performance.now(),serial=0,tick=0
      const handles=new Map()
      Object.defineProperty(performance,'now',{value:()=>now})
      window.requestAnimationFrame=fn=>{handles.set(++serial,fn);return serial}
      window.cancelAnimationFrame=id=>handles.delete(id)
      window.advance=(n,view)=>{
        for(let steps=n;steps>0;){
          const inc=Math.min(steps,4)
          now+=inc*1000/60+.0001
          steps-=inc
          const jobs=[...handles.values()]
          handles.clear()
          if(!jobs.length)throw Error('导出游戏停住了')
          for(const fn of jobs)fn(now)
          for(let k=0;k<inc;k++){
            const mask=keys[tick++]
            reference.step(1/60,{left:!!(mask&1),right:!!(mask&2),up:!!(mask&4),down:!!(mask&8),action:!!(mask&16)})
          }
        }
        if(view)return check()
      }
      document.querySelector('[data-start]').click()
      return opening
    },{engine:script('../../../production/forge/'+config.engine+'/index.mjs'),art:script('../../forge/visual-choice/live/draw.mjs'),
        finish:script('../../forge/finish.mjs'),config,keys:expand(t.runs)})
    const frames=[]
    function save(frame,tick,score,state){
      const {mismatch,png}=frame
      assert.deepEqual([mismatch,frame.score,frame.state],[0,score,state],id+' T'+tick)
      frames.push({tick,score,state,mismatch,png:hash(Buffer.from(png,'base64'))})
    }
    save(start,0,0,'ready')
    let tick=0,held=0
    for(const [m,count] of t.runs){
      const diff=m^held
      if(diff){
        const [code,windowsVirtualKeyCode]=controls[diff]
        await request('Input.dispatchKeyEvent',{type:m&diff?'keyDown':'keyUp',code,key:code==='Space'?' ':code,windowsVirtualKeyCode})
      }
      held=m
      const end=tick+count
      const limits=[c.handoff.tick,c.lastTick].filter(x=>x>tick&&x<=end)
      for(const next of [...new Set([...limits,end])]){
        const v=await evaluate(([n,view])=>window.advance(n,view),[next-tick,limits.includes(next)])
        tick=next
        if(v)save(v,tick,tick===c.lastTick?expected.after.score:expected.before.score,'playing')
      }
    }
    assert.equal(frames.length,3)
    outputs.push({id,product,slug,recipe,frames,scriptedInput:true})
    console.log(id,slug,'独立导出 T0、选择点和片尾与正式修饰绘制一致')
  }
})
if(process.argv.includes('--record'))writeFileSync(base('./exports.json'),JSON.stringify(outputs,null,2)+'\n')
else assert.deepEqual(outputs,read('exports.json'))
