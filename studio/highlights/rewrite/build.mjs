// Reuse only known first-party exports matched to the download and capture receipts.
import {readFileSync as r,writeFileSync as w,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {decodeReturn} from '../portable/return.mjs'
const sha=x=>createHash('sha256').update(x).digest('hex')
const gameDir=process.argv[2]||'.local/p21/kit-c',footage=process.argv[3]||'.local/p21/trailer-c'
const out=process.argv[4]||'.local/p21/club-c'
const shots=JSON.parse(r(join(footage,'report.json'))),downloads=JSON.parse(r(join(gameDir,'report.json')))
for(const a of [downloads,shots])assert.equal(a.errors.length+a.outbound.length+a.offlineRequests,0)
const labels=[
  {id:'traverse',name:'雪峰巡灯',kind:'山地穿行',prompt:'近路还是补给',question:'先点下一盏灯，还是先补油？',
    story:'灯油还剩 51。原片走左边的近路，冲刺点亮第二盏灯。你也可以往右绕，去蓝泉补给。',hint:'按方向移动，空格冲刺。进灯圈后松手。',second:'试试三盏灯版'},
  {id:'survive',name:'霓虹躲闪',kind:'俯视生存',prompt:'闪早了，盾就没了？',question:'这一闪，能把护盾留下吗？',
    story:'从两枚星出发。原片往右冲了一下，再折回左上角，收了两枚星。试试晚一点闪，看看还剩几颗心。',hint:'拖动画面移动，点「闪避」。键盘用方向键和空格。',second:'试试三颗星版'},
  {id:'workshop',name:'沙海果汁铺',kind:'采收经营',prompt:'留一瓶，还是多赚七币',question:'都卖一单，你要存货还是现金？',
    story:'开局有两瓶果汁、五枚币。原片交单再升级，最后还剩一瓶。第一下换个方向，多赚的七枚币值不值？',hint:'试试 ↑、空格、→、空格、←，回到柜台看看还有没有货。',second:'试试三单版'}
]
const records=[]
const cards=labels.map(label=>{
  const {id}=label,video=r(join(footage,id+'.mp4')),poster=r(join(footage,id+'.jpg'))
  const shot=shots.checks.find(s=>s.id===id)
  const get=kind=>{
    const file=id+'-'+kind+'.html',body=r(join(gameDir,file))
    const receipt=downloads.files.find(d=>d.file===file)
    assert.equal(sha(body),receipt.sha)
    const p=decodeReturn(body.toString('utf8'))
    assert(p.take&&!p.point&&!p.ticket&&!p.discarded)
    assert.equal(p.config.engine,id)
    return {body,config:p.config,span:p.take.runs.reduce((a,[,n])=>a+n,0)-p.take.at}
  }
  const first=get('shared'),reply=get('response')
  assert.equal(first.config.target,5);assert.equal(reply.config.target,3)
  assert.deepEqual({...first.config,target:3},reply.config)
  assert.equal(sha(video),shot.video);assert.equal(sha(poster),shot.poster);assert.equal(sha(first.body),shot.source)
  assert.equal(first.span,Number(shot.media.nb_read_frames))
  records.push({id,original:shot.source,reply:sha(reply.body),video:shot.video,frames:first.span})
  return {...label,span:first.span/60,poster:'data:image/jpeg;base64,'+poster.toString('base64'),
    video:'data:video/mp4;base64,'+video.toString('base64'),html:first.body.toString('base64'),reply:reply.body.toString('base64')}
})
const shell=r(new URL('./shell.html',import.meta.url),'utf8')
assert.equal(shell.split('__BUNDLE__').length,2)
const html=shell.replace('__BUNDLE__',()=>JSON.stringify(cards).replaceAll('<','\\u003c'))
mkdirSync(out,{recursive:true})
const file='造场-这几秒换你来.html'
w(join(out,file),html)
const receipt={file,sha:sha(html),bytes:Buffer.byteLength(html),records}
w(join(out,'club.json'),JSON.stringify(receipt,null,2)+'\n')
console.log(file,receipt.sha,receipt.bytes)
