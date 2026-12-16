// 每个输出目录共用一个页面和工作台播放器。导出的 JSON 仅包含标准配方、按键及编辑字段。
import {writeFileSync,mkdirSync,mkdtempSync,existsSync,copyFileSync,readdirSync,constants} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {read,url,prepare,digest,code} from './core.mjs'
import {pack,insist} from './select.mjs'
import {isolated,dir} from './browser.mjs'
import {film} from './film.mjs'
export const example=fileURLToPath(url('./example/'))
const data=(path,name,v)=>writeFileSync(join(path,name),JSON.stringify(v,null,2)+'\n',{flag:'wx'})
export async function *resolveTasks(input){
  const tasks=Array.isArray(input)?input:[input]
  insist(tasks.length&&tasks.length<=12,'一次处理 1 到 12 条，按顺序录制')
  for(const task of tasks)yield await prepare(task)
}
export function offlineFiles(records,components){
  const payload={components,items:records}
  return {'index.html':read(url('./template.html')),'viewer.js':read(url('./viewer.js')),
    'game.css':read(url('../../forge/player.css')),
    'library.js':'const library='+JSON.stringify(payload).replaceAll('<','\\u003c')+';\n'}
}
export async function build(input,publishExample=false){
  if(publishExample)insist(!existsSync(example),'已存在示例，使用普通 make 命令另建本地输出')
  const jobs=resolveTasks(input)
  // 先验证第一条，失败时不启动浏览器。
  const first=await jobs.next()
  mkdirSync(dir,{recursive:true})
  const work=mkdtempSync(join(dir,'cut-'))
  const records=[],components={},inputs=[],timelines={}
  await isolated(async browser=>{
    let next=first
    while(!next.done){
      const r=next.value,stem='reel-'+String(records.length+1).padStart(2,'0')
      const media=await film(browser,r,work,stem)
      const {data:d}=r
      for(const src of [r.source,r.runtime])components[digest(src)]=code(src)
      const recipe=stem+'.json'
      data(work,recipe,{...d.recipe,title:d.title,applied:d.config})
      inputs.push({recipe:d.recipe,runs:pack(r.keys),caption:d.caption,hz:60})
      timelines[stem]=d.timeline
      records.push({id:stem,...d,recipeFile:recipe,media,scene:digest(r.source),player:digest(r.runtime)})
      console.log(stem,d.title,media.seconds.toFixed(2)+' 秒','接手 T'+d.cut.handoff,'对照',d.cut.alternate.status)
      next=await jobs.next()
    }
  })
  data(work,'inputs.json',inputs)
  data(work,'timeline.json',timelines)
  data(work,'manifest.json',{schema:'zaochang/reel-maker/1',credit:'造场出品',humanEvidence:false,hz:60,fps:30,items:records})
  for(const [name,content] of Object.entries(offlineFiles(records,components)))writeFileSync(join(work,name),content,{flag:'wx'})
  if(!publishExample)return work
  mkdirSync(example)
  for(const name of readdirSync(work))copyFileSync(join(work,name),join(example,name),constants.COPYFILE_EXCL)
  return example
}
