// Three representative swatches sampled by an offline build. No reference bitmap crosses the boundary.
import {paletteFor} from '../../library/photometry/index.mjs'
const byte=x=>Math.min(100,Math.max(0,Math.round(x*100)))
export function asLighting(q){
  if(!q||q.kind!=='screens'||!Number.isInteger(q.samples)||q.samples<1||!Array.isArray(q.colors)||q.colors.length!==3||
    q.colors.some(c=>typeof c!=='string'||!/^#[\da-f]{6}$/i.test(c))||
    ![q.light,q.contrast,q.chroma].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||
    !Number.isFinite(q.temperature)||Math.abs(q.temperature)>1||
    !/^https:\/\/store\.steampowered\.com\/app\/\d+\/$/.test(q.source)||!/^[a-f0-9]{64}$/i.test(q.digest))return null
  // Reject nearly blank images. Contrast, lightness and temperature all influence the treatment.
  if(q.light<.055||q.light>.942||q.contrast<.045||new Set(q.colors).size<2)return null
  const warmth=q.temperature>.10?'暖':q.temperature<-.10?'冷':'中性'
  const value=q.light<.31?'低调':q.light>.61?'明亮':'中间调'
  const saturation=q.chroma<.12?'低彩':q.chroma>.47?'浓彩':'柔彩'
  const tag=value+' · '+warmth+'光'+saturation
  const world=q.light<.32?(q.chroma<.15?'ink':'neon'):q.temperature>.10?'dusk':q.light>.54?'alpine':'ink'
  const grade=[...q.colors.map(s=>s.toLowerCase()),byte(q.light),byte(q.chroma),byte(q.contrast),Math.round(q.temperature*100)]
  const description='将截图中的暗部、中间调和亮部色彩用于场景照明'
  return {world,look:'spectrum',grade,label:tag,confidence:'measured',field:'商店截图',
    cues:[q.samples+' 张公开截图',tag],rule:'art.measured-lighting',origin:'商店截图',
    reason:'商店截图 · '+tag+' → '+description,description,
    limit:'只依据 '+q.samples+' 张截图的明暗与三组颜色调整光色。镜头和场景取自造场，不表示整款原作的美术风格。',source:q.source,
    measurement:{digest:q.digest,count:q.samples,source:q.source}}
}
export const lighting=r=>asLighting(paletteFor(r))
