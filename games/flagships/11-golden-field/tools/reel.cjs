// Capture the unmodified browser game. Use real DOM buttons and keys only.
// Fixed frame sampling, 30 fps. The simulation and art both run on the game's own clock.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
const base=process.env.TB_BASE||'http://127.0.0.1:47924/play/'
const film=process.argv.includes('--frames'),fps=30,duel=process.argv.includes('--duel')
const audio=process.argv.includes('--sound')?require('./soundtrack.cjs'):null
const mode=duel?'duel':'valley',tag=duel?'duel':'frames'
const root=audio?path.resolve('review/filmed',mode):path.resolve(duel?'review/duel':'review/reel')
const frames=path.resolve(process.env.TB_RECORDINGS||'review/recordings',audio?'sync-'+tag:tag)
fs.mkdirSync(root,{recursive:true});if(film)fs.mkdirSync(frames,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:require('./browser.cjs').options().executablePath,headless:true,args:['--mute-audio']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
 p.setDefaultTimeout(5700)
 const errors=[],log=[],marks=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const epoch=Date.UTC(2026,11,15,4,41,0)
 await p.clock.install({time:new Date(epoch)})
 await p.clock.pauseAt(new Date(epoch+1600))
 if(audio)await audio.install(p,fps)
 await p.goto(base)
 await p.waitForSelector('#start')
 if(audio)await audio.enable(p)
 const view=()=>p.locator('#surface').getAttribute('data-view')
 let n=0
 const save=async file=>p.screenshot({type:'jpeg',quality:96,path:file,timeout:5000})
 const mark=async name=>{
   const mode=await view(),hud=(await p.locator('main').innerText()).replace(/\s+/g,' ').slice(0,183)
   const msg={name,n,sec:+(n/fps).toFixed(2),mode,hud}
   console.log(name,n,mode,hud.slice(0,91));marks.push(msg)
   await save(path.join(root,name+'.jpg'))
   fs.writeFileSync(path.join(root,'run.json'),JSON.stringify({fps,marks,log,errors},null,2))
 }
 const wait=async len=>{
   if(!film){await p.clock.runFor(Math.round((n+len)/fps*1000)-Math.round(n/fps*1000));n+=len;return}
   for(let i=0;i<len;i++){
     const now=Math.round(n/fps*1000),next=Math.round((n+1)/fps*1000)
     await p.clock.runFor(next-now)
     await save(path.join(frames,String(n).padStart(5,'0')+'.jpg'));n++
   }
 }
 const doIt=async(...actions)=>{
   for(const a of actions){
     if(typeof a==='number'){await wait(a);continue}
     if(a[0]==='!'){await mark(a.slice(1));continue}
     log.push({frame:n,action:a})
     if(a[0]==='#'){
       const b=await p.locator(a).boundingBox();if(!b)throw Error('Hidden '+a+' '+await view())
       await p.mouse.click(b.x+b.width*.5,b.y+b.height*.5)
     }else if(a[0]==='+')await p.keyboard.down(a.slice(1))
     else if(a[0]==='-')await p.keyboard.up(a.slice(1))
     else await p.keyboard.press(a)
   }
 }
 if(duel){
   await doIt(16,'!duel-menu','#duel',14,'!duel-open','+KeyJ',28,'-KeyJ',4,'!duel-burst',22,
    'KeyK',7,'!duel-guard','+KeyJ',28,'-KeyJ',6,'!duel-gold',
    '+KeyJ',25,'!duel-target','+KeyD','+Space',4,'-KeyJ',6,'-KeyD',7,'!duel-move','-Space')
   for(let j=0;j<19&&await view()==='play';j++){
     const dir=j%4===0?'KeyA':j%4===2?'KeyD':null
     if(j%3===0)await doIt('KeyK')
     if(dir)await doIt('+'+dir)
     await doIt('+KeyJ',13)
     if(dir)await doIt('-'+dir)
     await doIt(15,'-KeyJ',5,'!duel-hit-'+String(j).padStart(2,'0'))
   }
   await doIt(33,'!duel-outcome')
   if(await view()!=='won'||errors.length)throw Error('duel '+await view()+' '+errors.join(' | '))
   if(audio)await audio.finish(p,mode,n,marks.length,fps,root)
   return
 }
 await doIt(40,'!00-intro',29,'#start',15,'!01-flower','+KeyD','+Space',6,'-KeyD',7,'!02-water',
   '+KeyJ',14,'-Space',14,'!03-aim','-KeyJ',6,'!04-burst',23,'!05-smoke',
   '+KeyA',13,'+KeyJ',12,'-KeyA',17,'-KeyJ',5,'!06-entangle',7,
   '+KeyJ',28,'-KeyJ',8,'!07-mark',
   '+KeyA','+KeyW','Space',9,'-KeyW',16,'-KeyA',42,'!08-boost')
 if(await view()!=='upgrade')throw Error('first relay not active')
 await doIt('Digit1',81,'!09-cross','KeyK',10,'!10-reflect','+KeyJ',28,'-KeyJ',6,'!11-lightning',
   '+KeyD',11,'-KeyD','+KeyJ',28,'-KeyJ',5,'!12-wind','+KeyJ',28,'-KeyJ',11,'!13-clear',
   '+KeyW','+KeyD','Space',28,'-KeyW',6,'-KeyD',43,'!14-boost')
 if(await view()!=='upgrade')throw Error('second relay not active')
 await doIt('Digit1',24,'!15-chief','+KeyJ',24,'-KeyJ',6,'!16-wind','+KeyJ',24,'-KeyJ',9,'+KeyD',13,'-KeyD',
   '+KeyJ',24,'-KeyJ',3,'!17-return',12,'KeyK',13,'!18-evade',
   '+KeyS','Space',14,'-KeyS','+KeyJ',24,'-KeyJ',7,'!19-echo',
   '+KeyJ',24,'-KeyJ',6,'+KeyJ',24,'-KeyJ',5,'!20-surge','KeyK','+KeyJ',24,'-KeyJ',5,
   '!21-crown','+KeyJ',24,'-KeyJ',12,'!22-clear','+KeyJ',26,'-KeyJ',7,'!23-approach',
   '+KeyS','Space',21,'-KeyS',58,'!24-ending',15,'!25-score')
 if(await view()!=='won')throw Error('Run ended before third beacon')
 if(errors.length)throw Error(errors.join(' | '))
 if(audio)await audio.finish(p,mode,n,marks.length,fps,root)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
