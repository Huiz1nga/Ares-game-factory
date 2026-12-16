// Protect the legibility of game information in the native 960 × 540 renderer. Optional
// readSnapshot() supplies public item positions only for survive. No
// text parsing, network, frame readback or second scene draw. The caller invokes
// capture just before grading, then finish after BOTH the grade and the brush.
export function protect(config,readSnapshot){
  const {engine,look,grade}=config||{}
  if(!look)return null
  // Already subtle without a grade. Do not lighten away their whole identity.
  if(!grade&&['paper','manga','clean'].includes(look))return null
  // These are groups of UI surfaces across variants. They deliberately never
  // depend on a reference title, answer, seed, score or current selection.
  const strip=(y,end=540)=>[0,y,960,end-y]
  const moving=engine==='survive'
  const trust=config.pattern==='sweep'
  // Stay within solid plaque faces. The line at 315 / 358 / 414 starts
  // an actual opaque panel; feather into its lip instead of into scenery.
  const labels={
    deduce:[[233,57,494,216],strip(246)],
    dispatch:[
      ...[157,480,803].map(x=>[x-135,x===480?200:218,270,61,17,6]),
      [28,407,219,63,23,5],[712,407,220,63,23,5],[83,482,794,50,19,6],
      ...config.pattern==='switch'?[[154,12,652,54,22,5]]:[]
    ],
    deck:[
      [49,94,248,58,25,5],[314,94,343,58,25,5],[679,94,231,58,25,5],
      ...[199,480,761].flatMap(x=>[[x-109,192,74,61,16,17],[x-93,361,186,92,20,29]]),
      strip(482)
    ],
    merge:[[0,79,203,195],[749,62,211,423]],
    story:[
      [75,258,212,50,24,3],[673,258,212,50,24,3],
      [trust?384:328,258,trust?192:304,50,24,3],
      [0,317,960,223,1,2]
    ],
    settle:[[676,70,284,470],strip(455)],
    // The order bubble floats ±2 vertically. This inset fits both extrema.
    workshop:[[491,98,204,54,18,4],[0,360,960,180,1,2]],
    idle:[
      ...[132,364,596,828].map(x=>[x-101,94,202,57,23,3]),
      ...(config.pattern==='pulse'?[[535,347,95,42,19,3]]:[]),
      [0,415,960,125,1,2]
    ],
    logic:[strip(478)],circuit:[strip(458)],collect:[strip(461)],
    duel:[[291,5,378,105],strip(451)],quest:[strip(375)],
    pulse:[[0,72,206,84],[730,70,230,88],[325,459,310,81]],
    sport:[strip(440)],aim:[[614,455,346,85]],stealth:[strip(472)]
  }[engine]||[]
  // Only the color-dependent boards need strong hue recovery. Preserve the
  // silhouette and light character of the rest of a monochrome picture.
  const signals={
    merge:[191,65,577,449],circuit:[92,64,776,411],tactics:[102,67,756,450],
    logic:[88,85,784,393],stealth:[40,108,880,375],collect:[65,93,830,371],
    pulse:[248,70,461,409],sport:[115,114,724,337],duel:[0,281,960,188]
  }[engine]
  const dim=look==='deep'||look==='noir'
  const hue=look==='mono'||grade&&(grade[4]<19||grade[4]>47)
  const strong=dim||hue||look==='pixel'||look==='clean'||look==='cosmos'||look==='field'
  const darkGrade=grade&&grade[3]<32
  const ambient=dim?(darkGrade?.44:.31):darkGrade?.12:0
  const ui=look==='spectrum'&&!darkGrade?.35:strong?.88:.68
  const color=hue?.53:dim?.38:.08
  if(!labels.length&&!signals&&!ambient&&!moving)return null
  let plate,mask
  function surface(ctx){
    let surface
    if(typeof OffscreenCanvas==='function')surface=new OffscreenCanvas(960,540)
    else if(ctx.canvas.ownerDocument){
      surface=ctx.canvas.ownerDocument.createElement('canvas')
      surface.width=960;surface.height=540
    }
    return surface?.getContext('2d')
  }
  // Item positions only change on pick-up or reset. Reuse the same mask
  // surface until those coordinates actually change, including disappearance.
  let buffer,lastX,lastY,otherX,otherY
  function maskFor(ctx,snapshot){
    if(!moving&&mask)return mask
    const cores=moving?(snapshot??(typeof readSnapshot==='function'?readSnapshot():null))?.cores:null
    const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&p.x>=0&&p.x<960&&p.y>=0&&p.y<540
    const a=Array.isArray(cores)&&valid(cores[0])?cores[0]:null
    const b=Array.isArray(cores)&&valid(cores[1])?cores[1]:null
    if(moving&&!ambient&&!a&&!b)return null
    if(mask&&lastX===a?.x&&lastY===a?.y&&otherX===b?.x&&otherY===b?.y)return mask
    buffer??=surface(ctx)
    if(!buffer)return null
    lastX=a?.x;lastY=a?.y;otherX=b?.x;otherY=b?.y
    const m=buffer
    m.clearRect(0,0,960,540)
    m.fillStyle='#fff'
    m.globalAlpha=ambient
    m.fillRect(0,0,960,540)
    // Feather the original panel silhouettes, not an opaque straight band
    // across a live object. Cached once when the recipe is first drawn.
    function panel([x,y,w,h,corner=12,spread=0],alpha,r){
      const steps=12
      for(let i=steps;i>=0;i--){
        const d=(spread||r)*i/steps
        const smooth=t=>t*t*(3-2*t)
        const from=smooth((steps-i)/(steps+1))*alpha
        const to=smooth((steps-i+1)/(steps+1))*alpha
        m.globalAlpha=(to-from)/(1-from)
        m.beginPath()
        if(m.roundRect)m.roundRect(x-d,y-d,w+2*d,h+2*d,corner+d)
        else m.rect(x-d,y-d,w+2*d,h+2*d)
        m.fill()
      }
    }
    if(signals)panel(signals,color,21)
    for(const box of labels)panel(box,ui,19)
    // Recover just the existing label, never redraw another copy over
    // the player or a foreground effect. Its local centre is (0,29).
    for(const p of [a,b])if(p)panel([p.x-26,p.y+18,52,22,8,3],.995,3)
    return m.canvas
  }
  let pending=null
  function capture(ctx,snapshot){
    pending=null
    if(!ctx?.canvas||ctx.canvas.width!==960||ctx.canvas.height!==540)return false
    mask=maskFor(ctx,snapshot)
    if(!mask)return false
    plate??=surface(ctx)
    if(!plate)return false
    plate.globalCompositeOperation='copy'
    plate.drawImage(ctx.canvas,0,0)
    plate.globalCompositeOperation='destination-in'
    plate.drawImage(mask,0,0)
    pending=ctx
    return true
  }
  function finish(ctx){
    if(!ctx||ctx!==pending){pending=null;return false}
    pending=null
    ctx.save()
    try{
      ctx.setTransform(1,0,0,1,0,0)
      ctx.globalAlpha=1
      // Keep intentional monochrome on non-color puzzles and portraits.
      ctx.globalCompositeOperation=look==='mono'&&!signals?'luminosity':'source-over'
      ctx.drawImage(plate.canvas,0,0)
    }finally{ctx.restore()}
    return true
  }
  return {capture,finish}
}
