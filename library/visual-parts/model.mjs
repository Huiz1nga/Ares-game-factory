// Each entry describes one visible shape. The keys are renderer IDs, not styles or light.
export const shapes = {
  snow:    ['alpine', '覆雪山峰', '借雪山的起伏轮廓'],
  ranges:  ['ink', '山峦远近', '借山岭的前后层次'],
  mist:    ['ink', '雾中林谷', '借雾中林木或山谷的前后遮挡'],
  towers:  ['neon', '城市楼群', '借城市楼群的高低轮廓'],
  streets: ['neon', '街巷街区', '借街道两侧的建筑排列'],
  city:    ['neon', '都市轮廓', '借城区的建筑轮廓'],
  sand:    ['dusk', '沙漠地貌', '借沙地的开阔地形'],
  barren:  ['dusk', '荒原地貌', '借荒原的开阔轮廓']
}

// Only to detect changed catalog inputs, never for choosing a shape.
// Archive verification uses SHA-256 separately.
export function stamp(record) {
  const text = JSON.stringify([record.title, record.en, record.art, record.summary, record.url])
  let h = 2166136261
  for (let i=0; i<text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}
