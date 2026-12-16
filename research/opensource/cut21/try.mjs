// 从已经保存的短片恢复原组件，显式发出新输入，不读取页面结果。
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {rules,openCut} from './index.mjs'
import {createScene,base,revision,A} from './examples.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const engine=read('../../../production/forge/pulse/index.mjs')
if(createHash('sha256').update(engine).digest('hex')!==revision)throw Error('组件已更新，需要另做复核')
const session=await openCut(createScene,rules(base,revision,A),read('./clip.json'))
try{
  const before=session.state()
  const start=before.snapshot.tick+1,end=before.snapshot.next.end+before.snapshot.lateTicks+1
  const t=Number(process.argv[2]??before.snapshot.next.end)
  if(!Number.isInteger(t)||t<start||t>end||process.argv.length>3)throw Error('请指定 '+start+' 至 '+end+' 的一个松键步号')
  if(session.arm(0)||!session.arm(A))throw Error('交接点不符')
  for(let i=start;i<t;i++)session.sample(A)
  const s=session.sample(0).snapshot
  console.log('原局第 '+before.snapshot.tick+' 步接手，预览 '+session.preview().length+' 步。')
  console.log('第 '+s.tick+' 步松手，'+({short:'松早了',good:'命中',perfect:'完美',over:'松晚了'})[s.last]+'，'+(s.status==='won'?'完成':'中断')+'。')
  console.log('命中 '+s.hits+' / '+s.goal+'，得分 '+s.score+' / '+s.target+'，剩余机会 '+s.lives+'。')
}finally{session.close()}
