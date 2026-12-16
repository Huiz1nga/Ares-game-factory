// N. Exercise actual on-canvas events through the same createGestures entry as app.mjs.
import {writeFileSync} from 'node:fs'
import {controlScheme,route,before,stable} from './wiring.mjs'
import {playerRun} from './player.mjs'
import {stage,engines,patterns,configs} from './stage.mjs'
import {decode} from './deduce.mjs'

function exercise(config){
  const dispatch=config.engine==='dispatch'
  const evidence={}
  function run(fn){
    const trace=[]
    const result=playerRun(config,'canvas',({point,wait,snapshot,direct,instructions})=>{
      const press=(x,y,frames=22,kind)=>{
        point(x,y,kind)
        wait(frames)
        return snapshot()
      }
      return {direct,instructions,...fn(press,snapshot)}
    },trace)
    return {...result,trace}
  }
  const text=controlScheme(config)[1]
  const promised=/点岛|点票/.test(text)
  const checks={}
  const detail=run((press,snapshot)=>{
    const start=snapshot()
    const same=s=>s.selected===start.selected&&s.score===0&&(dispatch?
      s.transfers===0&&s.dispatches===0&&s.recalls===0:
      s.errors===0&&s.phase===0&&s.proof.every(n=>n===-1))
    const target=dispatch?[157,251]:[170,420]
    checks.cancel=same(press(...target,20,'cancel'))
    checks.drag=same(press(...target,20,'drag'))
    checks.blank=same(press(12,12))
    if(dispatch){
      const first=press(...target,100)
      checks.first=first.dispatches===1&&first.lanes[0].workers===1&&first.transfers===0
      const boat=first.crew.find(x=>x.line===0&&x.mode==='docked')
      checks.recall=!!boat&&press(boat.x,boat.y).recalls===1
    }else{
      // Solve this hand only from the labels emitted by the public draw routine.
      const {answer}=decode(stage(config).view(),config.pattern)
      const ticket=i=>press(170+310*answer[i],420)
      const proof=ticket(0)
      checks.first=proof.proof[0]===answer[0]&&proof.errors===0&&proof.phase===1
      const back=press(480,132),next=press(480,201)
      checks.notes=back.phase===0&&next.phase===1&&next.proof[0]===answer[0]&&next.proof[1]===-1
      const second=ticket(1),final=ticket(2)
      checks.deliver=second.phase===2&&second.score===0&&final.score===1&&final.errors===0
    }
  })
  if(dispatch){
    const handoff=run(press=>{
      press(157,251)
      const busy=press(480,230)
      const confirm=press(803,251)
      const done=press(803,251)
      checks.selectOnly=busy.available===0&&busy.dispatches===2&&confirm.selected===2&&
        confirm.transfers===0&&confirm.lanes[2].assigned===0
      checks.transfer=done.transfers===1&&done.dispatches===2&&done.lanes[2].assigned===1
    })
    evidence.handoff=handoff.trace
  }
  const available=detail.direct
  const failed=Object.keys(checks).filter(k=>!checks[k])
  const status=available?(failed.length?'failed':'verified'):promised?'promisedUnavailable':'notOffered'
  return {engine:config.engine,pattern:config.pattern,feel:config.feel,text,available,promised,status,
    checks,failed:available?failed:[],instructions:detail.instructions,trace:detail.trace,...evidence}
}
const rows=[]
for(const engine of engines)for(const pattern of patterns)for(const feel of ['snap','flow','weight']){
  const config={...configs(engine,pattern).next().value,difficulty:'hard',feel}
  rows.push(exercise(config))
}
stable()
const failed=rows.filter(r=>['failed','promisedUnavailable'].includes(r.status))
console.log('画面直点',route.entry,'逐步生效',rows.filter(r=>r.status==='verified').length,'/',rows.length,
  '未提供',rows.filter(r=>r.status==='notOffered').length,'异常',failed.length)
if(failed.length)console.table(failed.map(({engine,pattern,feel,status,failed})=>({engine,pattern,feel,status,failed:failed.join(',')})))
if(process.argv.includes('--record')){
  const time=new Date().toISOString()
  const file='n-guide-'+time.replace(/[-:.]/g,'')+'.json'
  writeFileSync(new URL(file,import.meta.url),JSON.stringify({time,route,sha256:before,rows},null,2)+'\n',{flag:'wx'})
  console.log(file)
}
if(failed.length)process.exitCode=1
