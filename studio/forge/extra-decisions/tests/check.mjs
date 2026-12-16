// 只比较玩家能观察到的时机、得分、物件、生命、位置和消耗。没有条件就不记可用。
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {desk,config,engines,modes} from './desk.mjs'
import {motion} from './motion.mjs'
import {board} from './board.mjs'
import {decisionFor} from '../index.mjs'

const examples={...motion,...board}
const extra=new Set(['pulse.pulse','collect.pulse','merge.pulse'])
const compare={
  'drive.sweep':(a,b)=>a.first.frame<b.first.frame&&a.first.speed>b.first.speed&&a.first.maxEdge>b.first.maxEdge,
  'drive.switch':(a,b)=>a.first.frame===b.first.frame&&a.end.peakOffset<b.end.peakOffset&&b.end.score===2,
  'drive.pulse':(a,b)=>a.first.frame>b.first.frame&&a.end.frame-a.first.frame<b.end.frame-b.first.frame&&a.end.score===2&&b.end.score===2,
  'jump.sweep':(a,b)=>a.launch.frame>b.launch.frame&&a.end.score===1&&b.end.score===0&&
    (b.end.status==='lost'||a.land.x>b.land.x),
  'jump.switch':(a,b)=>a.second.type==='ground'&&b.second.type==='buffer'&&a.second.frame>b.second.frame&&a.second.distance<b.second.distance,
  'jump.pulse':(a,b)=>a.second.frame===b.second.frame&&a.end.secondHeight>b.end.secondHeight&&a.end.frame>b.end.frame,
  'fly.sweep':(a,b)=>a.end.frame<b.end.frame&&a.first.frame<b.first.frame&&a.end.score===2&&b.end.score===2,
  'fly.switch':(a,b)=>a.second.travel===b.second.travel&&a.second.aligned>b.second.aligned&&a.end.score===2&&b.end.score===2,
  'fly.pulse':(a,b)=>a.first.frame===b.first.frame&&a.second.travel>b.second.travel&&a.second.aligned>b.second.aligned,
  'aim.sweep':(a,b)=>a.aim.frame===b.aim.frame&&a.click.event==='hit'&&b.click.event==='early'&&a.click.frame>b.click.frame&&b.end.score===2&&a.end.left===b.end.left+1,
  'aim.switch':(a,b)=>a.aim.frame===b.aim.frame&&!a.aim.visible&&a.click.event==='hit'&&b.click.event==='covered'&&a.click.frame>b.click.frame&&b.end.score===2&&a.end.left===b.end.left+1,
  'aim.pulse':(a,b)=>a.end.score===2&&b.end.score===2&&a.end.streak===2&&b.end.streak===1&&a.end.left===b.end.left,
  'pulse.sweep':(a,b)=>a.note.judge==='perfect'&&b.note.judge==='short'&&a.note.lives===b.note.lives+1&&b.end.repairs===1&&b.end.lives===a.end.lives,
  'pulse.switch':(a,b)=>a.note.judge==='perfect'&&b.note.judge==='wrong'&&a.note.lives===b.note.lives+1&&b.end.repairs===1&&b.end.lives===a.end.lives,
  'pulse.pulse':(a,b,c)=>a.note.judge==='perfect'&&b.note.judge==='good'&&c.note.judge==='miss'&&a.end.perfect===b.end.perfect+1&&a.end.combo===b.end.combo&&c.note.lives===a.note.lives-1,
  'stealth.sweep':(a,b)=>a.before.frame===b.before.frame&&a.before.light==='over'&&a.end.score===1&&b.end.score===1&&a.end.lives===b.end.lives+1&&b.end.exposed>a.end.exposed,
  'stealth.switch':(a,b)=>a.stop.stamp&&!b.stop.stamp&&a.stop.anchor.x!==b.stop.anchor.x&&a.end.steps<b.end.steps&&b.end.score===1,
  'stealth.pulse':(a,b)=>a.before.frame===b.before.frame&&a.before.light==='warning'&&a.end.score===1&&b.end.score===1&&a.end.lives===b.end.lives+1&&b.end.exposed>a.end.exposed,
  'collect.sweep':(a,b)=>a.end.cell!==b.end.cell&&b.end.firstOpen&&a.end.hp===b.end.hp&&a.end.score===1&&b.end.score===1&&b.end.turns===a.end.turns+2,
  'collect.switch':(a,b)=>a.placed.event==='swap'&&b.placed.event==='miss'&&a.placed.hp===b.placed.hp+1&&a.end.status==='won'&&
    (b.placed.hp===0?b.end.status==='lost':b.retry?.event==='swap'&&b.end.status==='won'),
  'collect.pulse':(a,b,c)=>a.end.item===b.end.item&&b.putBack.unchanged&&b.putBack.selected===null&&a.end.hp===b.end.hp&&
    a.end.score===1&&b.end.score===1&&b.end.turns===a.end.turns+2&&c.end.hp===a.end.hp-1&&c.end.event==='miss',
  'merge.sweep':(a,b)=>a.end.score>0&&a.end.moves===1&&b.end.moves===0&&b.end.unchanged&&b.end.event==='noMatch',
  'merge.switch':(a,b)=>a.first.moves===b.first.moves&&a.first.dest!==b.first.dest&&a.first.adjacent&&!b.first.adjacent&&a.end.earned===1&&a.end.score===1,
  'merge.pulse':(a,b,c)=>a.end.score===1&&a.end.moves===1&&b.end.moves===0&&b.end.event==='short'&&b.end.score===0&&
    (a.end.visible<5?!c:c.end.moves===1&&c.end.score===2),
  'circuit.sweep':(a,b)=>a.end.powered>b.end.powered&&b.end.powered===1&&b.end.score===0&&b.end.moves===1,
  'circuit.switch':(a,b)=>a.end.moves===1&&b.end.moves===3&&a.end.remaining===b.end.remaining+2&&
    JSON.stringify(a.end.ports)===JSON.stringify(b.end.ports)&&a.end.score===b.end.score&&a.end.powered===b.end.powered,
  'circuit.pulse':(a,b)=>a.end.moves===2&&b.end.moves===3&&a.start.remaining===b.end.remaining+3&&
    a.start.col.every((v,i)=>v===a.one.col[(i+1)%3]&&v===a.two.col[(i+2)%3]&&v===b.end.col[i])
}
const worlds=['ink','alpine','neon','dusk']
const seeds=[1,42,9999,...Array.from({length:6},(_,i)=>Math.round((i+.5)*9999/6))]
const difficulties=['normal','easy','hard'],feels=['flow','snap','weight'],targets=[5,3,7]
const report={synthetic:true,worlds,seeds,difficulties,feels,targets,rows:{}}
const save=process.argv.includes('--record'),quick=process.argv.includes('--quick')
const path=f=>new URL('../evidence/'+f+'.json',import.meta.url)
function run(c){
  const key=c.engine+'.'+c.pattern
  const shots=[]
  for(const side of extra.has(key)?[0,1,2]:[0,1]){
    const d=desk(c)
    examples[c.engine](c,d,side)
    if(side===2&&!d.t)continue
    d.verify()
    shots.push({tape:d.tape,marks:d.marks})
  }
  const [a,b,z]=shots
  assert.notDeepEqual(a.tape,b.tape)
  assert.ok(compare[key](a.marks,b.marks,z?.marks),JSON.stringify(shots.map(d=>d.marks)))
  return shots
}
for(const engine of engines)for(const pattern of modes){
  const key=engine+'.'+pattern
  const row={pairs:0,third:0,replays:0,firstLosses:0,secondLosses:0,scoreDiff:0}
  report.rows[key]=row
  for(const difficulty of difficulties)for(const feel of feels)for(const target of targets)for(const seed of seeds){
    let ref
    for(const world of quick?['ink']:worlds){
      const c=config(engine,pattern,{difficulty,feel,seed,world,target})
      try{
        const shots=run(c),[a,b,z]=shots
        if(ref)assert.deepEqual(shots,ref,'只换世界，操作差异不一致')
        ref=shots
        row.pairs++;row.replays+=shots.length
        if(z)row.third++
        if(a.marks.end.score!==b.marks.end.score)row.scoreDiff++
        if(a.marks.end.status==='lost')row.firstLosses++
        if(b.marks.end.status==='lost')row.secondLosses++
        if(seed===42&&difficulty==='normal'&&target===5&&feel==='flow'&&world==='ink')
          row.example={config:c,advice:decisionFor(c),shots}
        if(key==='merge.pulse'&&z&&!row.bonus)row.bonus={config:c,advice:decisionFor(c),shots}
      }catch(e){
        console.error('失败',JSON.stringify(c),e.message.slice(0,1350))
        process.exit(1)
      }
    }
  }
  console.log(key,row.pairs,row.third,row.secondLosses)
}
assert.ok(report.rows['merge.pulse'].third>0)
if(!quick){
  if(save)await writeFile(path('differences'),JSON.stringify(report,null,2)+'\n')
  else assert.deepEqual(report,JSON.parse(await readFile(path('differences'),'utf8')))
}
