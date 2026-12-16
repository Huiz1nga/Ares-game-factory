// 只使用公开库存、工位与价格。输入都是按下和松开的普通五键帧。
export function makeDriver(config){
  return (f,tick)=>{
    const keys={left:false,right:false,up:false,down:false,action:false}
    if(f.status!=='playing'||f.pending||f.move||tick<15||f.age<(f.event==='charge'?.22:.4))return keys
    const room=f.capacity<f.buildCrystals
    const full=f.crystals>=f.capacity
    let goal=-1
    if(f.available[3])goal=3
    else if(config.pattern==='pulse'){
      if((room||f.capacity<f.target+1)&&f.available[2])goal=2
      else if(f.charge===f.chargeLimit&&f.available[1])goal=1
      else if(f.available[0]&&(!full||room))goal=0
    }else if(config.pattern==='sweep'){
      if(!f.quarry&&f.available[0])goal=0
      else if(!f.furnace&&f.available[1])goal=1
      else if(f.target>=5&&!f.double&&f.available[2])goal=2
      else if(room&&f.available[0])goal=0
      else if(room&&f.available[1])goal=1
    }else{
      if(!f.quarry&&f.available[0])goal=0
      else if(!f.furnace&&f.available[1])goal=1
      else if(room&&(f.available[0]||f.available[1]))goal=f.available[0]?0:1
      else if(f.available[2]&&(room||f.coins<f.buildCash||!f.sold)&&
        (f.price>=5||full||f.nextPriceIn>2.6))goal=2
    }
    if(goal>=0){
      const d=(goal-f.selected+4)%4
      keys[d===0?'action':d===3?'left':'right']=true
    }
    return keys
  }
}
