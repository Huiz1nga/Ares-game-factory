// Replay independently interprets public notes. No runtime import or seed lookup.
export function makeDriver(config) {
  return (s,tick) => {
    const keys = {left:false,right:false,up:false,down:false,action:false}
    if (s.status!=='playing' || s.held || s.settling) return keys
    const {pattern,clue:c,options:o,proof:p,phase:k} = s
    let pos
    if(pattern==='pulse') {
      if ((k>0 && p[0]<0) || (k===2 && p[1]<0)) {
        keys.up=true
        return keys
      }
      const at = [c.origin,...p][k]
      const route = c.reverse ? [...c.route].reverse() : c.route
      pos = c.reverse ? o.findIndex(stop=>stop.to[route[k]]===at) : o[at].to[route[k]]
    } else {
      const passes = o.map(stop=>pattern==='sweep' ? [
        stop.depart>=c.dial+c.correction && stop.depart<=c.dial+c.correction+c.wait,
        c.arrivalRule==='latest' ? stop.depart+stop.minutes<=c.arrival :
          c.arrivalRule==='earliest' ? stop.depart+stop.minutes>=c.arrival : stop.depart+stop.minutes===c.arrival
      ] : [
        c.shapeRule==='except' ? stop.mark!==c.marks[0] : c.marks.includes(stop.mark),
        c.stripeRule==='odd' ? stop.stripes%2===1 : c.stripeRule==='even' ? stop.stripes%2===0 :
          c.stripeRule==='min' ? stop.stripes>=c.stripes : c.stripeRule==='max' ? stop.stripes<=c.stripes :
          c.stripeRule==='except'?stop.stripes!==c.stripes:c.pair.includes(stop.stripes)
      ])
      if(k===2 && p.includes(-1)) {
        keys[p[0]===-1?'down':'up']=true
        return keys
      }
      pos = passes.findIndex(pair=>k===2 ? pair.every(Boolean) : !pair[k])
      if (k!==2 && p[k]===pos) {
        keys[k===1 && p[0]===-1?'up':'down']=true
        return keys
      }
    }
    const move = (pos-s.selected+3)%3
    keys[['action','right','left'][move]]=true
    return keys
  }
}
