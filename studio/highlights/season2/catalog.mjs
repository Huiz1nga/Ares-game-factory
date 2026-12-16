// 第二季只追加两个编辑栏目。外壳对所有栏目统一显示“造场出品”。
export const creators = [
  {id:'chase', name:'尾巴别跟了', bio:'专替小猫规划逃跑路线，顺便算算这面盾能管几秒。', color:'#FF867B'},
  {id:'wick', name:'灯油报销处', bio:'巡山可以绕远，灯得点亮。跑过站的那段自己掏。', color:'#F8C45B'},
]

const settings = () => ({difficulty:'normal', seed:42, target:5})
export const posts = [
  {
    id:'clip-13', author:'chase',
    ids:['steam-1145350','steam-746850','steam-3808690'], options:settings(),
    caption:'借过！算了，仨一起穿吧',
    challenge:'拿到第三分后，往右一闪穿过三只影兽。', tag:'一闪穿三',
  },
  {
    id:'clip-14', author:'wick',
    ids:['west-ac-origins','phase4c-journey','jp-ds-remastered'], options:settings(),
    caption:'油都见底了，你还敢按冲刺啊',
    challenge:'点亮第四盏灯，赶在油尽前冲到蓝泉。', tag:'油表告急',
  },
  {
    id:'clip-15', author:'chase',
    ids:['steam-1942280','east-where-winds-meet','steam-870780'], options:settings(),
    caption:'一面盾都不拿，拿命提速啊',
    challenge:'只拿青光，靠最后一颗心冲到五分。', tag:'一心提速',
  },
  {
    id:'clip-16', author:'scenery',
    ids:['steam-391220','steam-866140','jp-mh-world'], options:settings(),
    caption:'一脚冲刺，石头教你右转',
    challenge:'绕到岩石右边，先补油再点第三盏灯。', tag:'岩石指路',
  },
  {
    id:'clip-17', author:'chase',
    ids:['steam-2066020','steam-1282150','steam-2163330'], options:settings(),
    caption:'红线都指脸上了，还惦记那面盾',
    challenge:'护盾挡下一次追击后，再捡一枚金光。', tag:'顶着红线',
  },
  {
    id:'clip-18', author:'release',
    ids:['west-watch-dogs-legion','steam-534380','steam-1332010'], options:settings(),
    caption:'灯都跑过了，你搁这儿竞走呢',
    challenge:'跑过第二盏灯，往后退回灯旁再松手。', tag:'过站补票',
  },
  {
    id:'clip-19', author:'chase',
    ids:['lore-survivors','steam-323190','steam-2221920'], options:settings(),
    caption:'金盾刚到手，保修期就过了',
    challenge:'第三分拿盾，盾碎后吃青光再往左上闪。', tag:'盾的保修期',
  },
  {
    id:'clip-20', author:'wick',
    ids:['steam-750920','console-ghost-of-tsushima','steam-1608230'], options:settings(),
    caption:'两口泉夹一盏灯，这趟油钱省了',
    challenge:'先补油，停步点亮第三盏灯，再冲向下一口蓝泉。', tag:'顺路加油',
  },
]
