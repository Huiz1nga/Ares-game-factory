// 每行同一局，同列顺序为开场、接手、关键帧和片尾。全部从最终视频解码。
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {writeFileSync} from 'node:fs'
import {clips} from './manifest.mjs'
import {base} from './choreography.mjs'
import {dir} from './browser.mjs'
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y','-threads','1','-filter_threads','1',...args],{cwd:dir,windowsHide:true})
const rows=[]
for(const c of clips){
  const frames=[0,c.handoff.frame,c.hero.frame,c.frames-1]
  const filter='select='+frames.map(f=>'eq(n\\,'+f+')').join('+')+',scale=384:216:flags=lanczos,tile=4x1:padding=5:color=white'
  ff('-i',fileURLToPath(base(c.video)),'-vf',filter,'-frames:v','1','-threads','1','-q:v','2',c.id+'-strip.jpg')
  rows.push('file '+c.id+'-strip.jpg')
}
writeFileSync(join(dir,'strips.txt'),rows.join('\n')+'\n')
ff('-f','concat','-safe','0','-i','strips.txt','-vf','tile=1x6:padding=5:color=white','-frames:v','1','-threads','1','-q:v','2',fileURLToPath(base('./contact.jpg')))
