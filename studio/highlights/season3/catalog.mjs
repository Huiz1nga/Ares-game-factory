// 第三季为内部编辑选题，署名由外壳统一标明“造场出品”。
export const creators = [
  {id:'beat', name:'慢了半拍', bio:'专盯跳芽的两只脚，顺便看星铃什么时候回来。', color:'#FF856C'},
  {id:'wait', name:'先别按快门', bio:'拍鸟，拍精灵，偶尔只拍到一片叶子。', color:'#88DCC8'},
  {id:'pack', name:'摆件打包站', bio:'台灯跟茶壶老坐错位，收齐一列就下班。', color:'#F7BA68'},
  {id:'move', name:'就差这格', bio:'把棋盘和灯板上的关键一格圈出来，试试这步值几分。', color:'#B4ABFF'},
]

const options=()=>({difficulty:'normal',seed:42,target:5})
export const posts = [
  {
    id:'clip-21', author:'beat',
    ids:['A4','west-cyberpunk-2077','SKY'], options:options(),
    caption:'连跳两格往左，落地喊你往右',
    challenge:'连跳到左边的亮台，再转向右边回弹。', tag:'临时改口',
  },
  {
    id:'clip-22', author:'wait',
    ids:['console-new-pokemon-snap','east-genshin-impact','steam-870780'], options:options(),
    caption:'好家伙，给这片叶子拍了张证件照',
    challenge:'等叶片让开，绿圈亮了再按拍摄。', tag:'叶子抢镜',
  },
  {
    id:'clip-23', author:'pack',
    ids:['G2','steam-866140','steam-1608230'], options:options(),
    caption:'台灯挪一格，怎么打包了两列',
    challenge:'拿起前排台灯和右边的茶壶交换，一次收两列。', tag:'一换两列',
  },
  {
    id:'clip-24', author:'move',
    ids:['D4','phase4c-journey','steam-1924170'], options:options(),
    caption:'一盏灯值两分，隔壁灯知道吗',
    challenge:'在亮灯正下方再放一盏，让上一盏同时照到两只。', tag:'双份照明',
  },
  {
    id:'clip-25', author:'move',
    ids:['west-portal','steam-746850','steam-323190'], options:options(),
    caption:'楼上往右拧，楼下偏要往左拧',
    challenge:'拧上面的齿轮，看下面反着转，接通第二盏灯。', tag:'隔空拧灯',
  },
  {
    id:'clip-26', author:'beat',
    ids:['east-black-myth-wukong','console-ghost-of-tsushima','jp-mh-world'], options:options(),
    caption:'漏一拍扣颗心，下一拍偏要踩正',
    challenge:'漏掉第二拍后，跳到左台再把星铃弹回去。', tag:'找回节拍',
  },
  {
    id:'clip-27', author:'wait',
    ids:['A5','G7','A1'], options:options(),
    caption:'左边快门刚按完，右边又得追',
    challenge:'从左追到右，绿圈亮了再拍，续上四连拍。', tag:'追焦现场',
  },
  {
    id:'clip-28', author:'pack',
    ids:['steam-4380490','GTA','steam-1332010'], options:options(),
    caption:'台灯配茶壶，泡杯光提提神？',
    challenge:'只剩一颗心，把最左和最右的台灯配成一对。', tag:'认错一对',
  },
  {
    id:'clip-29', author:'move',
    ids:['D1','A3','F2'], options:options(),
    caption:'你拆我三格？巧了，原数奉还',
    challenge:'抢占最后一朵花正下方那格，一次截掉三格红藤。', tag:'礼尚往来',
  },
  {
    id:'clip-30', author:'move',
    ids:['steam-1927720','F4','steam-683320'], options:options(),
    caption:'第一盏死活不亮，后三盏赶着下班',
    challenge:'顺着亮起来的线路转动石片，接连点亮三盏灯。', tag:'通电时刻',
  },
]
