// Fresh public engines. Tap for one frame then release for 14, "_" waits 15
// frames, integer literals wait the indicated frames. No scene state writes.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const options={seed:271,difficulty:'normal',feel:'flow',target:3,world:'alpine'}
const buttons={L:'left',R:'right',A:'action',U:'up',D:'down'}
const results={}
async function probe(key,inputs,fields){
  const [engine,pattern]=key.split('.')
  const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
  const cases={}
  const states={}
  for(const [branch,sequence] of Object.entries(inputs)){
    const g=createScene({engine,pattern,...options})
    const initial=g.snapshot()
    let tick=0
    function hold(n,button){
      const input=Object.fromEntries(Object.values(buttons).map(k=>[k,k===button]))
      for(let i=0;i<n;i++)g.step(1/60,input)
      tick+=n
    }
    for(const token of sequence.split(' ')){
      if(/^\d+$/.test(token))hold(Number(token))
      else{
        assert.ok(token==='_'||Object.hasOwn(buttons,token))
        hold(1,buttons[token])
        hold(14)
      }
    }
    const s=g.snapshot()
    assert.deepEqual(s.status,'playing')
    cases[branch]={sequence,tick}
    for(const f of fields.split(' ')){
      assert.notEqual(s[f],undefined,f)
      cases[branch][f]=typeof s[f]==='number'?+s[f].toFixed(5):s[f]
    }
    states[branch]=s
    g.reset()
    assert.deepEqual(g.snapshot(),initial)
  }
  results[key]=cases
  return states
}
{
  const p=await probe('workshop.pulse',{
    skipProcessing:'A R _ R D A',small:'A R A R D A',short:'A R A R U A',
    filledSmall:'A R A L 65 A 105 A R A R D A',filledLarge:'A R A L 65 A 105 A R A R U A'
  },'score picked raw produced goods shipped revenue event error')
  assert.ok(!p.skipProcessing.score&&p.skipProcessing.raw===2&&p.skipProcessing.event==='blocked')
  assert.ok(p.small.score===1&&p.small.revenue===4&&p.small.goods===0)
  assert.ok(!p.short.score&&p.short.goods===1&&p.short.event==='blocked')
  assert.ok(p.filledSmall.score===p.filledLarge.score&&p.filledLarge.shipped===2&&p.filledSmall.shipped===1)
  assert.ok(p.filledLarge.revenue===9&&p.filledSmall.revenue===4&&p.filledSmall.goods===1&&!p.filledLarge.goods)
}
{
  const p=await probe('dispatch.sweep',{
    urgent:'L A A 390',parallel:'A R A 390',outOfTime:'250 L A A 140',noHelp:'L A _ 390',idle:'435'
  },'score misses lives assistTicks parallelTicks event')
  assert.ok(p.urgent.score===1&&p.urgent.misses===0&&p.urgent.assistTicks>0)
  assert.ok(p.parallel.score===2&&p.parallel.misses===1&&p.parallel.parallelTicks>0)
  assert.ok(p.outOfTime.misses===1&&!p.outOfTime.score&&p.noHelp.misses===1&&!p.idle.score)
}
{
  const p=await probe('dispatch.switch',{
    balanced:'A L A 190 L D 245',sameStation:'A _ A 190 L L D 245',neverPack:'A L A 190 L _ 245'
  },'score stock harvest used transfers event')
  assert.ok(p.balanced.score===1&&p.balanced.transfers===1)
  assert.deepEqual(p.balanced.used,[1,1])
  assert.ok(!p.sameStation.score&&p.sameStation.harvest[0]===0&&p.sameStation.harvest[1]>0)
  assert.ok(!p.neverPack.score&&p.neverPack.stock.every(n=>n>0))
}
{
  const p=await probe('idle.sweep',{machine:'A 360',refine:'R A 345',idle:'_ 360'},
    'score coins invested mineRate forgeRate mined capacity crystals')
  assert.ok(p.machine.invested>0&&p.machine.coins<p.idle.coins&&p.machine.mined>p.idle.mined)
  assert.ok(p.machine.mineRate>p.refine.mineRate&&p.refine.forgeRate>p.machine.forgeRate)
  assert.ok(p.refine.capacity>p.idle.capacity&&p.idle.score===0)
}
{
  const p=await probe('idle.switch',{
    sell:'420 R R A R A',build:'420 R R _ R A',noBuild:'420 R R _ R _',
    laterBuild:'420 R R _ R A 533',laterSell:'420 R R A R A 533',laterWait:'420 R R _ R _ 533'
  },'score coins crystals consumed sold income passive rentRate event')
  assert.ok(p.sell.sold===1&&p.sell.coins>p.noBuild.coins&&p.sell.event==='blocked'&&p.sell.score===0)
  assert.ok(p.build.score===1&&p.build.consumed===2&&p.build.rentRate>p.noBuild.rentRate)
  assert.ok(p.laterBuild.passive>p.laterWait.passive&&p.laterBuild.passive>p.laterSell.passive)
  assert.ok(!p.laterWait.score&&p.laterBuild.coins<p.laterSell.coins)
}
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
assert.deepEqual(Object.keys(results).sort(),Object.keys(read('coverage.json').added.byVariant).sort())
const output={options,results}
if(process.argv[2]==='--write')writeFileSync(new URL('scene-deltas.json',import.meta.url),JSON.stringify(output,null,2)+'\n')
else assert.deepEqual(read('scene-deltas.json'),output)
console.log('Public 60 Hz scene simulation and reset:',Object.keys(results).length,'variants,',
  Object.values(results).reduce((n,row)=>n+Object.keys(row).length,0),'independent branches')

