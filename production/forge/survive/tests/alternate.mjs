// 生存 · 审查专用对照。不覆盖原 steer，不将结果合并回原首过率。
// node production/forge/survive/tests/alternate.mjs [--json]
// 单独使用 const control = makeDriver(config) 然后每一逻辑步调用 control(snapshot,tick)。
// makeDriver 不依赖原策略、场景实例或 Node。只有在本机执行 compare() 时载入原代码作对照。
// --json 保留每一条任一策略失利的配置和动作结果，控制台输出不写入原证据。
// fatal.edgeReady 为致命碰撞前保护不足一帧且冷却即将完成或已完成。
// fatal.crowded 为百像素内至少两个活跃影兽，afterBlock 为挡伤后 75 帧内，指标可以相交。
// 这两种走法都会瞄准金光，但途中可能吸到青光，因此同步给出实际全金光局数。

const dt=1/60
const active=f=>f.state!=='stun'&&f.state!=='arrive'
const idle=()=>({left:false,right:false,up:false,down:false,action:false})

// 两者始终朝金光走。仅改变行进时的方向判断和闪避时机，以免把改换路线算成操作改进。
export function makeDriver({feel}){
  const drift={snap:.025,flow:.08,weight:.165}[feel]
  return (s,tick)=>{
    const point=s.cores.find(c=>c.kind==='gold')
    if(!point||s.status!=='playing')return idle()
    const dx=point.x-s.x,dy=point.y-s.y
    const x=dx-drift*s.vx,y=dy-drift*s.vy
    // 先扣除松手后的余势，再在直行和斜行之间选择。反向折返时不追逐横向细小误差。
    const threshold=Math.max(7,.32*Math.max(Math.abs(x),Math.abs(y)))
    const input={left:x< -threshold,right:x>threshold,up:y< -threshold,down:y>threshold,action:false}
    if(s.dash>0||s.cooldown>dt||s.inv>dt)return input
    // 闪避生效前本步的倒计时也会推进。贴身时守住保护消失的第一步。
    // 利用公开速度估计短时最近距离，不向场景发试探按键。
    for(const foe of s.foes){
      if(!active(foe))continue
      const rx=foe.x-s.x,ry=foe.y-s.y
      const vx=foe.vx-s.vx,vy=foe.vy-s.vy
      const horizon=foe.state==='rush'?.115:.085
      const time=Math.max(0,Math.min(horizon,-(rx*vx+ry*vy)/Math.max(1,vx*vx+vy*vy)))
      const near=Math.hypot(rx+vx*time,ry+vy*time)
      if(near<=40){
        input.action=true
        break
      }
    }
    return input
  }
}

function episode(createScene,config,control){
  const game=createScene(config),damage=[]
  let s=game.snapshot(),atBlock=null,tick=0,protectedEdge=0
  while(s.status==='playing'&&tick<2400){
    const before=s
    const input=control(before,++tick)
    game.step(dt,input)
    s=game.snapshot()
    if(s.dashes!==before.dashes&&before.inv>0&&before.inv<=dt)protectedEdge++
    if(s.blocks>before.blocks)atBlock=tick
    if(s.hits>before.hits){
      const close=before.foes.filter(f=>active(f)&&Math.hypot(f.x-before.x,f.y-before.y)<=100)
      damage.push({progress:before.score,close:close.length,edge:before.inv>0&&before.inv<=dt,
        ready:before.cooldown<=dt,shield:before.shield,afterBlock:atBlock!==null&&tick-atBlock<=75,
        rushing:close.some(f=>f.state==='rush')})
    }
  }
  const {status,score,hp,hits,blocks,dashes,dodges,gold,wind}=s
  return {status,score,hp,hits,blocks,dashes,dodges,gold,wind,tick,protectedEdge,damage}
}
const trial=()=>({runs:0,won:0,lost:0,unfinished:0,hits:0,blocks:0,dashes:0,dodges:0,
  protectedEdge:0,fatal:{ready:0,edgeReady:0,crowded:0,afterBlock:0,rushNearby:0,progress:{}},allGold:0})
function record(acc,run){
  const {status,damage}=run
  acc.runs++
  acc[status==='playing'?'unfinished':status]++
  if(run.gold===run.score&&run.wind===0)acc.allGold++
  for(const key of ['hits','blocks','dashes','dodges','protectedEdge'])acc[key]+=run[key]
  if(status==='lost'){
    const last=damage.at(-1),stats=acc.fatal
    stats.ready+=Number(last.ready)
    stats.edgeReady+=Number(last.edge&&last.ready)
    stats.crowded+=Number(last.close>=2)
    stats.rushNearby+=Number(last.rushing)
    stats.afterBlock+=Number(last.afterBlock)
    stats.progress[last.progress]=(stats.progress[last.progress]||0)+1
  }
}
const pair=()=>({original:trial(),alternate:trial(),gained:0,regressed:0,bothLost:0})
function tally(bucket,a,b){
  record(bucket.original,a)
  record(bucket.alternate,b)
  bucket.gained+=Number(a.status!=='won'&&b.status==='won')
  bucket.regressed+=Number(a.status==='won'&&b.status!=='won')
  bucket.bothLost+=Number(a.status==='lost'&&b.status==='lost')
}

// 均匀分 64 段取中点。两种策略在全部配置各走一次，四景仅轮换，不用重复换色放大分母。
export async function compare(){
  const {createScene}=await import('../index.mjs')
  const {steer}=await import('./replay.mjs')
  const {default:assert}=await import('node:assert/strict')
  const seeds=Array.from({length:64},(_,i)=>1+Math.floor((i+.5)*9999/64))
  const groups={},breakdown={},losses=[]
  const worlds=['ink','alpine','dusk','neon']
  for(const difficulty of ['normal','hard'])for(const pattern of ['sweep','switch','pulse'])
    for(const feel of ['flow','weight','snap'])for(const [i,seed] of seeds.entries()){
      const config={engine:'survive',world:worlds[i%4],pattern,feel,seed,difficulty,target:7}
      const original=episode(createScene,config,steer(config))
      const alternate=episode(createScene,config,makeDriver(config))
      for(const key of [difficulty,difficulty+'.'+pattern])tally(groups[key]??=pair(),original,alternate)
      tally(breakdown[[difficulty,pattern,feel].join('.')]??=pair(),original,alternate)
      if(original.status!=='won'||alternate.status!=='won')losses.push({config,original,alternate})
    }
  for(const group of Object.values(groups)){
    assert.equal(group.original.runs,group.alternate.runs)
    for(const side of [group.original,group.alternate]){
      assert.equal(side.unfinished,0)
      assert.equal(side.won+side.lost,side.runs)
    }
  }
  return {synthetic:true,humanEvidence:false,firstPassReplacement:false,target:7,seeds,groups,breakdown,losses}
}

async function invoked(){
  if(typeof process==='undefined'||!process.versions?.node||!process.argv?.[1])return false
  const {resolve}=await import('node:path')
  const {fileURLToPath}=await import('node:url')
  return resolve(process.argv[1])===fileURLToPath(import.meta.url)
}
if(await invoked()){
  const result=await compare()
  if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
  else{
    console.log('内部配对演练，不能替换首次成绩。目标 7，每套策略各跑一遍。')
    for(const [name,{original:a,alternate:b,gained,regressed,bothLost}] of Object.entries(result.groups)){
      console.log(name,a.runs,'局，原胜',a.won,'备选胜',b.won,'新增胜',gained,'退步',regressed,'都失利',bothLost)
      if(!name.includes('.')){
        console.log('原策略末次受伤前',a.fatal)
        console.log('备选末次受伤前',b.fatal)
        console.log('原/备选受伤',a.hits,b.hits,'护盾抵挡',a.blocks,b.blocks,'闪避次数',a.dashes,b.dashes,
          '保护消失帧闪避',a.protectedEdge,b.protectedEdge,'实际全金光',a.allGold,b.allGold)
      }
    }
  }
}
