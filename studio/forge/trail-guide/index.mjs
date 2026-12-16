// Pass a single public traverse snapshot. No scene, input dispatch, map or timer.
// "near" is an explicit opt-in for this fork. With no preference, teach the spring.
export function trailGuide(s,via='spring'){
  if(!['spring','near'].includes(via)||s?.status!=='playing'||s.mode&&!['playing','ready'].includes(s.mode)||
    !Number.isInteger(s.score)||s.score<0||![3,5,7].includes(s.target)||s.score>=s.target||
    ![s.x,s.z,s.vx,s.vz,s.fuel,s.capacity,s.capture,s.chargeRadius,s.dash,s.cooldown,s.charging].every(Number.isFinite)||
    s.fuel<=0||s.fuel>s.capacity||s.capture<=0||s.chargeRadius<=0||
    typeof s.springs?.[s.score]!=='boolean'||typeof s.onPath!=='boolean')return null
  const {goal,spring,near,rock}=s.next||{}
  if(![goal,spring,near,rock].every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z))||
    !Number.isFinite(rock.radius)||rock.radius<=0||goal.z<=Math.max(spring.z,near.z,rock.z))return null
  const distance=p=>Math.hypot(p.x-s.x,p.z-s.z)
  const side=p=>p.x<rock.x?'左':'右'
  const supplied=s.springs[s.score],d=distance(goal),speed=Math.hypot(s.vx,s.vz)
  const over=s.z>goal.z+s.capture*.45
  const passed=s.z>=rock.z+.55
  // A missed spring is worth a short turn only on the same side of the rock.
  const missed=passed&&!supplied&&via==='spring'&&distance(spring)<2*s.chargeRadius&&
    (spring.x-rock.x)*(s.x-rock.x)>0&&distance(spring)<d
  const refill=!supplied&&(!passed||missed)&&via==='spring'
  const toLamp=supplied||passed&&!missed||s.charging>0||d<=s.capture
  const route=toLamp?'goal':refill?'spring':'near'
  const point=toLamp?goal:refill?spring:near
  const name=toLamp?'金灯':side(point)+'侧'+(refill?'蓝泉':'近路')
  const fuel='灯油 '+Math.ceil(s.fuel)+'/'+s.capacity
  const low=s.fuel<d+2*s.capture||s.fuel<s.capacity*.3
  const alternative=toLamp?
    supplied?'这段已补过油，不必折返。':s.score+1===s.target?'最后一盏灯，先停稳。':'这段没补油，下一段看准蓝泉再走。':
    refill?side(near)+'侧近路较短，省路但少一次补油。':side(spring)+'侧蓝泉要绕路，经过就补油。'
  const cost=low?'油少，别冲刺。'+(refill?'先去蓝泉。':toLamp?'少绕路，留意余量。':'近路不补油。'):
    !s.onPath?'偏出小径会更费油，先回到路上。':
    refill?'绕远补油，油满后多的存不下。':toLamp?'灯圈里停稳才计分。':'近路省脚程，但不补油。'
  const dash=s.dash>0?'冲刺中，提前松开方向，留出滑行距离。':
    s.cooldown>0?'冲刺冷却中，先走。':
    low||d<=s.capture*3||s.blocked||!s.onPath?'这时先别冲刺。':'直路可按方向再点冲刺，省时但费油。'
  function hint(phase,keys,move){
    const stop=keys.length===0
    return {phase,route,keys,move:s.mode==='ready'?'开始后'+move:move,
      cost:stop?'继续走可能错过点灯，停稳再出发。':cost,alternative,
      dash:stop?'点灯时别按冲刺。':dash,fuel}
  }
  if(s.charging>0)return hint('lighting',[],'正在点灯，保持松手，等分数增加。')
  // Use the actual velocity and lamp radius. A conservative margin leaves
  // room for a slow stop. Re-evaluate after release, including an overshoot.
  // At peak dash speed, even the shortest coast observed covers about
  // 0.37 units. Only advise early release if both short and long coasts fit.
  const coastsInside=k=>Math.hypot(goal.x-s.x-k*s.vx*speed,goal.z-s.z-k*s.vz*speed)<s.capture*.96
  if(d>s.capture&&speed>0&&coastsInside(1/116)&&coastsInside(1/27))
    return hint('stop',[],'现在松开方向和冲刺，借余速滑进灯圈。')
  if(d<=s.capture)
    return hint('stop',[],speed>.3?'松开方向和冲刺，等滑行停下。':'已进灯圈，保持松手等点亮。')

  const dx=point.x-s.x
  let dz=point.z-s.z+(route==='near'? .8:0)
  const byRock=distance(rock)<rock.radius+.65&&s.z<=rock.z+.1
  if(byRock&&!toLamp&&Math.abs(s.x-rock.x)<rock.radius+.36){
    // Move laterally out of the rock's face before pressing forward again.
    dz=0
  }
  const keys=[],arrows=[]
  function aim(delta,neg,pos,a,b){
    if(Math.abs(delta)<.62)return
    keys.push(delta<0?neg:pos)
    arrows.push(delta<0?a:b)
  }
  aim(dz,'down','up','↓','↑')
  aim(dx,'left','right','←','→')
  if(!keys.length){keys.push('up');arrows.push('↑')}
  const press='按'+arrows.join('＋')
  if(s.blocked||byRock)return hint('recover',keys,press+'，绕开阻挡，再往'+name+'走。')
  if(missed)return hint('refill',keys,'擦过蓝泉了，'+press+'回到蓝圈补油。')
  if(toLamp&&over)return hint('return',keys,'走过了，'+press+'回灯圈，进去就松手。')
  if(toLamp&&speed>4&&d<=s.capture*3)return hint('approach',keys,'别再冲刺，'+press+'靠近，进圈就松手。')
  if(!keys.includes('left')&&!keys.includes('right')&&Math.abs(s.vx)>.4)
    return hint('straighten',keys,'松开左右，只'+press+'往'+name+'走。')
  if(toLamp&&d<=s.capture*2)return hint('approach',keys,press+'靠近金灯，进圈就松手。')
  if(toLamp)return hint('goal',keys,press+'往金灯走，进圈就松手。')
  return hint(route,keys,press+'走'+name+'，'+(refill?'经过泉水就转向金灯。':'绕过石头再转向金灯。'))
}
