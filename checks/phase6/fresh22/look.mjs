import {visit} from './surface.mjs'
import {createInterface} from 'node:readline'
const rl=createInterface({input:process.stdin,terminal:false})
const {go,view,read,button,btn,txt,tap,keys,pause,shot,dl,close,audit,page,local}=await visit('explore')
const screen=async name=>{const t=await shot(name);console.log('PHOTO',name,t.slice(0,45))}
const hit=async line=>{
 const [action,...params]=line.trim().split(' '),q=params.join(' ')
 if(action==='go')await go(params[0],params[1]!=='pc')
 if(action==='view')await view()
 if(action==='tap')await tap(...params.map(Number))
 if(action==='download'){const [f,x,y]=params;const [d]=await Promise.all([page().waitForEvent('download'),tap(+x,+y)]);await d.saveAs(local(f));console.log(d.suggestedFilename())}
 if(action==='frame'){console.log((await page().frameLocator('iframe:visible').first().locator('body').innerText()).slice(0,680))}
 if(action==='diag'){const [a,b,t]=params;await page().keyboard.down(a);await page().keyboard.press(b,{delay:+t});await page().keyboard.up(a)}
 if(action==='txt')await txt(q)
 if(action==='btn')await btn(q)
 if(action==='b')await btn(new RegExp(q))
 if(action==='dl')await dl(new RegExp(params.slice(1).join(' ')),params[0])
 if(action==='keys')await keys(...params)
 if(action==='pause')await pause(Number(q))
 if(action==='shot')await screen(q)
 if(action==='hold')await page().keyboard.press(params[0],{delay:Number(params[1])})
 if(action==='seek'){await page().mouse.move(+params[0],+params[1]);await page().mouse.down();await page().mouse.move(+params[2],+params[3],{steps:12});await page().mouse.up();await pause(240)}
 if(action==='pages')console.log(page().context().pages().map(x=>decodeURIComponent(x.url()).split('/').at(-1).slice(0,50)))
 if(action==='dltext'){const [d]=await Promise.all([page().waitForEvent('download'),txt(params.slice(1).join(' '))]);await d.saveAs(local(params[0]));console.log(d.suggestedFilename())}
 if(action==='scroll')await page().mouse.wheel(0,Number(q))
 if(action==='text')console.log((await read()).slice(Number(params[0]),Number(params[1])))
 if(action==='opts')console.log((await page().locator('button:visible,a:visible').allInnerTexts()).map(l=>l.trim().slice(0,27)).slice(0,36))
 if(action==='file'){const [f]=await Promise.all([page().waitForEvent('filechooser'),txt(params.slice(1).join(' '))]);await f.setFiles(local(params[0]));await pause(850)}
}
try{
 await go('discover')
 await screen('discovery')
 for await(const line of rl){
   if(line.trim()==='end')break
   try{for(const part of line.split(';'))await hit(part)}catch(e){console.log(e.message.slice(0,205));await screen('stalled')}
   console.log('ready')
 }
}finally{console.log(audit.files,audit.faults,audit.blocked);rl.close();await close()}
