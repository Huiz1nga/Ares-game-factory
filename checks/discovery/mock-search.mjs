// 仅模拟搜索返回的边界条件。故意放入错序、错年和空结果，未列出的词一律返回空数组。
// 这里没有检索算法，也不读取实际目录。所有模拟结果只用于验收程序自检。
const game = (id, title, en, year) => Object.freeze({ id:'mock-'+id, title, en, year, series:'模拟输入' })
const oldMW = game('old','使命召唤 现代战争2','Call of Duty: Modern Warfare 2 (2009)',2009)
const newMW = game('new','使命召唤 现代战争Ⅱ','Call of Duty®: Modern Warfare® II',2022)
const mw = game('mw','使命召唤 现代战争','Call of Duty: Modern Warfare',2019)
const racing = game('racing','极限竞速：地平线 5','Forza Horizon 5',2021)
const racing2 = game('racing2','极限竞速：地平线 2','Forza Horizon 2',2014)
const west = game('west','地平线：西之绝境','Horizon Forbidden West',2022)
const war2 = game('war2','全面战争：战锤Ⅱ','Total War: WARHAMMER II',2017)
const war3 = game('war3','全面战争：战锤Ⅲ','Total War: WARHAMMER III',2022)
const marine = game('marine','战锤40K 星际战士2','Warhammer 40,000: Space Marine 2',2024)
const sky = game('sky','无人深空','No Man’s Sky',2016)
const stars = game('stars','星空','Starfield',2023)
const blue = game('blue','蔚蓝档案','Blue Archive',2021)
const celeste = game('climb','蔚蓝','Celeste',2018)
const city = game('city','都市：天际线Ⅱ','Cities: Skylines II',2023)
const cs = game('cs','反恐精英2','Counter-Strike 2',2023)
const silksong = game('song','空洞骑士：丝之歌','Hollow Knight: Silksong',2025)
const replies = new Map([
  ['cod16 2019版',[mw]],
  ['现代战争2 2009版',[newMW,oldMW]],
  ['COD19 现代战争Ⅱ 2022版',[newMW]],
  ['地平线5',[west,racing]],
  ['地平线 西之绝境',[west]],
  ['地平线2 埃洛伊',[racing2,racing,sky,stars,city,west]],
  ['全战战锤3',[war2,war3]],
  ['战锤40k 星际战士2',[racing,stars,city,sky,marine]],
  ['无人深空',[sky]],
  ['NMS',[stars]],
  ['老头环',[city]],
  ['蔚蓝 celeste',[blue,celeste]],
  ['空洞骑士',[silksong]],
  ['城市天际线2',[city]],
  ['No Man’s Land 无人区',[sky]],
  ['地平线 西之绝境 炙炎海岸',[west]],
  ['CS2 城市建设 天际线',[cs]],
  ['蔚蓝档案 Blue Archive',[blue]],
  ['【】？！…，，。',[racing]]
])
export function search(query) { return [...(replies.get(query) ?? [])] }
