const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
function options(){
 const executablePath=[process.env.GAME_CHROME,...['ProgramFiles(x86)','ProgramFiles','LOCALAPPDATA'].flatMap(key=>['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe'].map(file=>path.join(process.env[key]||'',file)))].find(v=>v&&fs.existsSync(v))
 return {headless:true,executablePath,args:['--mute-audio']}
}
module.exports={options,launch:()=>chromium.launch(options())}
