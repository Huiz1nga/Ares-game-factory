import {spawn} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
const home='http://127.0.0.1:'+(process.env.ZAOCHANG_PORT||47461)+'/'
async function ready(){
 try{return await (await fetch(home+'health',{signal:AbortSignal.timeout(900)})).text()==='zaochang-phase1'}catch{return false}
}
if(!await ready()){
 const child=spawn(process.execPath,['tools/start.mjs'],{cwd:new URL('.',import.meta.url),detached:true,windowsHide:true,stdio:'ignore'})
 child.unref()
 for(let i=0;i<20&&!await ready();i++)await sleep(200)
}
if(!await ready())throw Error('Check Node 24+ and whether the address is available: '+home)
if(!process.argv.includes('--quiet'))spawn('explorer.exe',[home],{windowsHide:true,stdio:'ignore'}).unref()
