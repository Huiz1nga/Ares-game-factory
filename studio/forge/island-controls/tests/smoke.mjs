// Isolated candidate labels on the public player, not a claim of studio integration.
import assert from 'node:assert/strict'
import {launch,output} from './browser.mjs'
import {modes,xy} from './play.mjs'
const report=[]
const photos=[]
await launch(async({call,version,invoke,js,errors,outside,sources})=>{
  const read=()=>js('player.snapshot()')
  async function until(condition){
    const timeout=Date.now()+4500
    while(Date.now()<timeout){
      const s=await read()
      if(condition(s))return s
      await new Promise(r=>setTimeout(r,30))
    }
    const s=await read()
    throw Error(JSON.stringify([condition.toString(),s.engine,s.pattern,s.mode,s.hint,s.tick,s.selected,s.event]))
  }
  const key=(code,on)=>call('Input.dispatchKeyEvent',{type:on?'keyDown':'keyUp',code})
  async function tap(selector,point){
    const {x,y}=await invoke((selector,p)=>{
      const r=document.querySelector(selector).getBoundingClientRect()
      return {x:r.x+(p?p.x/960:.5)*r.width,y:r.y+(p?p.y/540:.5)*r.height}
    },selector,point)
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  async function photo(name){
    const {data}=await call('Page.captureScreenshot',{format:'webp',quality:90,fromSurface:true})
    photos.push([name+'.webp',data])
  }
  for(const [width,height] of [[320,640],[390,760],[1024,850]]){
    const mobile=width<600
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
    for(const [i,mode] of modes.entries()){
      const c={...mode,world:['ink','neon','dusk','alpine'][i%4],feel:['snap','flow','weight'][i%3]}
      const build=c.engine==='construct'
      const info=await invoke(c=>{
        window.player?.destroy()
        document.body.innerHTML='<header></header><main></main><aside></aside>'
        document.body.style.cssText='background:#0a1921;color:#edfff7;font:15px/1.55 "Microsoft YaHei UI",sans-serif;margin:0 auto;width:calc(100% - 16px);max-width:960px'
        const $=q=>document.querySelector(q)
        $('header').style.cssText='padding:12px 0;color:#d9ffb8;font-weight:700'
        $('aside').style.cssText='margin-top:12px;min-height:48px;color:#ffd899'
        window.config=c
        window.player=mountPlayer($('main'),games[c.engine],c,features.createGestures)
        $('header').textContent=features.firstStep(c)
        const touch=matchMedia('(pointer:coarse)').matches
        const inputs=features.inputGuide(c,{direct:$('canvas').dataset.direct==='true'})
        // One relevant line for the input in use, not all input guides.
        $('aside').textContent=touch?inputs.touch:inputs.keyboard
        return {width:innerWidth,touch,button:$('[data-key=action]').textContent,
          control:$('[data-instructions]').textContent,first:$('header').textContent,
          controls:$('aside').textContent,keys:document.querySelectorAll('[data-key]').length,
          firstLines:Math.round(($('header').offsetHeight-24)/parseFloat(getComputedStyle($('header')).lineHeight)),
          overflow:document.documentElement.scrollWidth-innerWidth,
          clipped:$('aside').getBoundingClientRect().bottom>innerHeight}
      },c)
      assert.equal(info.width,width)
      assert.equal(info.touch,mobile)
      assert.equal(info.firstLines,1)
      assert.ok(!info.clipped&&info.overflow<=0,JSON.stringify(info))
      assert.equal(info.button,build?'搭拆':'采集')
      assert.equal(info.keys,5)
      assert.match(info.control,/可直接点选/)
      assert.equal(info.control.includes('空格'),!mobile)
      if(width===320&&[1,5].includes(i))await photo('ready-'+c.engine)
      if(mobile)await tap('[data-start]')
      else await js("document.querySelector('[data-start]').click()")
      const start=await until(s=>s.mode==='playing'&&s.tick>=2)
      let result
      if(mobile){
        const shell=build?null:start.sites.find(p=>!p.deep&&!p.shut)
        await tap('canvas',build?xy(start.selected):shell)
        result=await until(s=>build?s.placed===1:s.load===1)
        if(build){
          await tap('canvas',xy(start.selected))
          await until(s=>s.removed===1)
          await tap('canvas',xy(start.grid.indexOf('goal')))
          result=await until(s=>s.armed>=0)
          assert.equal(start.lives,result.lives)
        }else{
          assert.equal(result.cargo[0].id,shell.id)
          await tap('canvas',result.home)
          result=await until(s=>s.dock>0)
        }
      }else{
        if(build){
          await key('Space',true);await key('Space',false)
          await until(s=>s.placed===1)
        }
        await key('ArrowRight',true)
        result=await until(s=>build?s.selected>start.selected:s.x>start.x+60)
        await key('ArrowRight',false)
      }
      const message=await invoke(s=>{
        const t=features.feedbackFor(config,s)
        document.querySelector('aside').textContent=t||features.decisionFor(config).prompt
        return t
      },result)
      if(mobile)assert.match(message,build?/再按扣心/:/金环/)
      if(width===320||width===390&&[1,5].includes(i)||!mobile&&[2,4].includes(i))
        await photo([width,c.engine,c.pattern].join('-'))
      if(mobile&&!build){
        const bank=await until(s=>s.saved>=1)
        assert.equal(bank.score,c.pattern==='switch'?0:c.pattern==='pulse'?2:1)
      }
      if(mobile&&build){
        await tap(result.selected%7===6?'[data-key=left]':'[data-key=right]')
        await until(s=>s.selected!==result.selected&&s.armed===-1)
      }
      if(!mobile){
        await key('KeyP',true);await key('KeyP',false)
        await until(s=>s.mode==='paused')
      }
      const end=await read()
      report.push({config:c,info,message,score:end.score,mode:end.mode,placed:end.placed,
        removed:end.removed,armed:end.armed,x:end.x,saved:end.saved,cargo:end.load,pried:end.pried})
      await js('player.destroy()')
      console.log(width,c.engine,c.pattern,'ok',message)
    }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(outside,[])
  const save=await output('play')
  for(const [name,data] of photos)await save(name,data)
  await save('results.json',{version,scope:'Local in-memory player with two candidate control labels and one help line. No studio changes.',sources,errors,outside,report})
})
