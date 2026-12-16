// Chromium dispatchTouchEvent accepts the *released* contact identity for touchEnd.
// [] releases every remaining contact. A list of the survivors releases the wrong finger.
import assert from 'node:assert/strict'
export function contacts(cdp) {
  const active=new Map()
  let serial=0
  return {
    get size(){return active.size},
    async down(key,x,y){
      assert(!active.has(key)&&Number.isFinite(x)&&Number.isFinite(y),'bad touch')
      const point={x,y,id:++serial}
      active.set(key,point)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...active.values()]})
    },
    async up(key){
      const contact=active.get(key)
      assert(contact,'inactive touch')
      active.delete(key)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:active.size?[contact]:[]})
    }
  }
}
