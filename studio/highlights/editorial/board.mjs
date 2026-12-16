// 审片用。只从相邻的本地实录取帧，文字排在画面外；不改片、不写封面。
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { creators, posts } from './catalog.mjs'
import { shots } from './shots.mjs'
import { digest } from '../../../checks/phase5/common.mjs'

const path = name => fileURLToPath(new URL(name,import.meta.url))
const {clips,fps} = JSON.parse(readFileSync(path('../reels/metadata.json')))
const cells = shots.map(({id,tick},i) => {
  const {cut,media} = clips[i]
  const frame = (tick-cut.firstTick)/cut.stride
  const file = path('../reels/'+id+'.mp4')
  assert.equal(id,posts[i].id)
  assert.equal(id,clips[i].id)
  assert.equal(digest(readFileSync(file)),media[id+'.mp4'].sha256)
  assert.ok(Number.isInteger(frame) && frame>=0 && frame<cut.frames)
  const bytes = execFileSync('ffmpeg',[
    '-nostdin','-v','error','-threads','2','-i',file,
    '-vf','select=eq(n\\,'+frame+'),scale=480:270:flags=area','-frames:v','1','-f','image2pipe','-c:v','png','-'
  ],{windowsHide:true})
  assert.ok(bytes.length)
  const channel = creators.find(c => c.id === posts[i].author)
  return {frame,tick,channel,caption:posts[i].caption,png:bytes.toString('base64')}
})

const temp = path('.local/')
mkdirSync(temp,{recursive:true})
process.env.TEMP = process.env.TMP = process.env.TMPDIR = temp
const {chromium} = createRequire(import.meta.url)(process.env.PW ||
  'playwright')
const browser = await chromium.launch({channel:'msedge',headless:true})
try {
  const page = await browser.newPage({offline:true,serviceWorkers:'block'})
  const external = []
  page.on('request', r => { if (!r.url().startsWith('data:')) external.push(r.url()) })
  const jpeg = await page.evaluate(async ({cells,fps}) => {
    const sheet = document.createElement('canvas')
    sheet.width=1552
    sheet.height=1584
    const g=sheet.getContext('2d')
    const text=(str,x,y,size,color,weight=400,font='"Microsoft YaHei", sans-serif')=>{
      g.fillStyle=color
      g.font=weight+' '+size+'px '+font
      g.fillText(str,x,y)
    }
    const white='#F6F6F5', muted='#AEB5C5'
    g.fillStyle='#10131A'
    g.fillRect(0,0,sheet.width,sheet.height)
    text('造场出品   /   发现页实机选帧',36,58,33,white,700)
    g.textAlign='right'
    text('08 创意内容工作室     /     内部合成回放     ·     F 视频帧（'+fps+' Hz）    T 逻辑步（60 Hz）',1516,55,18,muted)
    g.textAlign='left'
    for (const [i,cell] of cells.entries()) {
      const x=36+(i%3)*500, y=95+Math.floor(i/3)*369
      const img=new Image()
      img.src='data:image/png;base64,'+cell.png
      await img.decode()
      g.drawImage(img,x,y)
      const {name,color}=cell.channel
      text(String(i+1).padStart(2,'0')+'    '+name,x,y+299,17,color,700)
      text('F '+String(cell.frame).padStart(3,'0')+'    T '+String(cell.tick).padStart(3,'0'),x+337,y+299,17,muted,400,'Consolas, monospace')
      text(cell.caption,x,y+335,24,white,700)
    }
    return sheet.toDataURL('image/jpeg',0.93).split(',')[1]
  },{cells,fps})
  assert.deepEqual(external,[])
  writeFileSync(path('contact.jpg'),Buffer.from(jpeg,'base64'))
  console.log('contact.jpg',cells.length,'帧，页面外部请求',external.length)
} finally {
  await browser.close()
}
