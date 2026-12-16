import {fixtures,registry,modes} from '../paired-protocol/register.mjs'
import {first} from '../paired-protocol/paired.mjs'
import {router} from '../paired-protocol/assembly.mjs'
import assert from 'node:assert/strict'
// Deterministic factorial wiring only. Three invented roles; no identity list or catalogue access.
// Each group of five has equally many engines and the replacement is a cyclic permutation.
const layouts=[
  ['strong','P--','-P-','--P'],
  ['tail','P--','-CP','-PC'],
  ['front','CP-','PP-','--P'],
  ['all','CPP','PPP','-PC'],
  ['confirm','C--','-P-','--P']
]
export function allocation(){
  const library=fixtures(),driver=router()
  const groups=[]
  for(let g=0;g<25;g++){
    const order=[g,(g+5)%25,(g+11)%25]
    const byRow=order.map((i,j)=>library[3*i+(g+j)%3])
    const row=layouts[g%layouts.length]
    const decisions={}
    for(const mode of modes){
      // Recreate the synthetic catalogue before each branch, including a clean base.
      const {api,ids}=driver.setup(byRow[0],row,byRow)
      const a=first(api,ids,mode,mode!=='original',true)
      const [play,art,feel]=a.order.map(i=>byRow[i])
      assert.equal(a.config?.engine,play.engine)
      assert.equal(a.config.pattern,play.pattern)
      assert.equal(a.config.world,art.world)
      assert.deepEqual(a.config.grade,art.grade)
      assert.equal(a.config.look,art.look)
      assert.equal(a.config.feel,feel.feel)
      assert.equal(a.config.tempo,feel.tempo)
      decisions[mode]=a
    }
    assert.equal(decisions.lockPlay.config.engine,decisions.original.config.engine)
    groups.push(decisions)
  }
  for(const k of modes)assert.deepEqual(groups.map(x=>x[k].config.engine).sort(),Object.keys(registry).sort())
  return {groups,files:driver.files}
}
