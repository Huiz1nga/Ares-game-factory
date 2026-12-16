// Hub state is irreversible until a new car is spawned. Loads are resolved
// independently on each end of each axle, including both tandem axles.
// Thresholds are tuning values for these fictional vehicles (impulse in N s).
export const locked=.65
export function hitHub(m,point,iv,t,floor=false){
  const j=Math.hypot(iv.x,iv.y,iv.z)
  if(!(j>1240))return
  const {spec,hubs}=m
  const side=Math.abs(iv.x)/j,vertical=Math.abs(iv.y)/j
  const strength=Math.sqrt(spec.armour)
  // Lower arms are exposed to a transverse strike. A central nose hit
  // goes into the frame; only a corner or an offset blow reaches the hub.
  const demand=j*(.61+.47*side-.12*vertical)/(floor?2.1:1)
  if(demand<1250*strength)return
  for(let i=0;i<hubs.length;i++){
    if(hubs[i]>=1)continue
    const [x,z,radius]=spec.hubs[i]
    const dx=(point.x-x)/(m.brawl?.82:.68),dy=(point.y-radius-m.susp[i])/(m.brawl?.94:.79)
    const dz=(point.z-z)/((m.brawl?.82:.59)+radius*.61)
    const local=demand*Math.exp(-dx*dx-dy*dy-dz*dz)
    const capacity=strength*(i>=2&&hubs.length>4?1.1:1)
    const fatigue=m.brawl?(local/capacity-1110)/5170:(local/capacity-1250)/7000
    if(fatigue<=0)continue
    const before=hubs[i]
    hubs[i]=Math.min(1,before+fatigue**1.22)
    if(before<locked&&hubs[i]>=locked||hubs[i]===1){
      m.hubEvent={t,i,lost:hubs[i]===1}
    }
  }
}
