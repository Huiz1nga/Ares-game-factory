// 公开段落索引，仅保留已核原词和出处。
const spans=new Map([
  ["85z43g-himq7w.1p5ym57-wcyf9k",[0,"burst","https://metroid.nintendo.com/dread/news/metroid-dread-report-vol-11/","2021-12-01","Switch",22,"2180aad1d2e8a8e4340871a9994c84f53f97601a4dd4b13721805dd428680097","1b03a33dd4d2f19e1cf551d72c4e093e828af7afabfc4f1e8d525b0e143cb9d5",53,164,[[53,"move"],[97,"high speed"],[117,"activate"],[132,"tilting"],[144,"Left Stick"],[162,"direction"],[191,"then"],[196,"pressing"],[211,"button"]]]],
  ["6bhkk2-115q6t9.b3ts7p-v40m2w",[1448440,"intercept","https://news.xbox.com/en-us/podcast/wo-long-fallen-dynasty-halo-infinite-season-3-pinball-fx/","2023-03-03","Xbox",225,"c8d164731dfd3bf3443e85f9aa6720fce7a917957588417db80d0324730d121e","a50b73e5275b9e9ffea1c613b85114aebe36dc94cbdf8aaee6cee93e9e8ce987",288,68,[[292,"deflecting"],[321,"deflect"],[329,"prior to"],[342,"attack"],[349,"landing"]]]]
])
export function locationFor(key){
  const row=spans.get(key)
  return row?JSON.parse(JSON.stringify(row)):null
}
