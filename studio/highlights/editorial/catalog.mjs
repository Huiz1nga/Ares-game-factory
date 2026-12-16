// 08 创意内容工作室 · 首批录屏索引已冻结。ids 依次为玩法、画面、手感。
// 栏目由外壳统一标明“造场出品”。每条配方独立，避免一次编辑影响其他短片。
export const creators = [
  { id: 'copilot', name: '副驾闭嘴', bio: '专报废话的路书。弯还没到，副驾先喊上了。', color: '#FF7354' },
  { id: 'steps', name: '落脚点名册', bio: '专管跳台考勤，脚底没沾地也敢来打卡。', color: '#40D3B3' },
  { id: 'tower', name: '散装塔台', bio: '给滑翔机指路，偶尔也给地上的沙子提个醒。', color: '#FFB440' },
  { id: 'scenery', name: '风景受害者', bio: '每期挑一处最容易让人忘了看路的风景。', color: '#99BFFF' },
  { id: 'stars', name: '摘星小卖部', bio: '浮台上摆摊，只收星星。自取，不送。', color: '#F28CD5' },
  { id: 'release', name: '松手研究所', bio: '专挑该松手的那一秒，研究多按一下会怎样。', color: '#BAA1FF' },
]

const settings = () => ({ difficulty: 'normal', seed: 42, target: 5 })

export const posts = [
  {
    id: 'clip-01', author: 'copilot',
    ids: ['F1', 'west-cyberpunk-2077', 'steam-2193540'], options: settings(),
    caption: '往左打！别看月亮，月亮没驾照',
    challenge: '加速进左弯，过门后往右拐，连过两门。', tag: '夜班副驾',
  },
  {
    id: 'clip-02', author: 'steps',
    ids: ['A1', 'A3', 'SKY'], options: settings(),
    caption: '右边摘颗星，左边喊你回去补签',
    challenge: '先往右跳，再折回左边，两跳收两颗星。', tag: '折返打卡',
  },
  {
    id: 'clip-03', author: 'tower',
    ids: ['lore-no-mans-sky', 'F2', 'F4'], options: settings(),
    caption: '穿圈就往左下压，别给沙漠犁地',
    challenge: '穿过第一环就往左下压，第二环也别漏。', tag: '沙海塔台',
  },
  {
    id: 'clip-04', author: 'release',
    ids: ['steam-690790', 'steam-244210', 'GTA'], options: settings(),
    caption: '方向松了，车说再拐一会儿',
    challenge: '左弯里松一次方向，别出路面，穿过第一道门。', tag: '惯性实验',
  },
  {
    id: 'clip-05', author: 'stars',
    ids: ['steam-322170', 'phase4d-mirrors-edge-catalyst', 'phase4c-super-meat-boy'], options: settings(),
    caption: '夜市开张，星星自提，谢绝代跳',
    challenge: '一路往右，三次起跳拿到前三颗星。', tag: '霓虹夜市',
  },
  {
    id: 'clip-06', author: 'scenery',
    ids: ['east-genshin-impact', 'steam-683320', 'steam-1881200'], options: settings(),
    caption: '这圈要是套中那座塔，能带走吗',
    challenge: '全程不按加速，连穿三个环。', tag: '画里穿圈',
  },
  {
    id: 'clip-07', author: 'copilot',
    ids: ['phase4c-art-of-rally', 'G7', 'phase4c-team-sonic-racing'], options: settings(),
    caption: '左转左转左转，仙人掌都会背了',
    challenge: '转向只用点按，沿着左弯过第一道门。', tag: '超长左转',
  },
  {
    id: 'clip-08', author: 'steps',
    ids: ['console-super-mario-world', 'console-astro-bot', 'steam-1458140'], options: settings(),
    caption: '脚还没沾雪，星星先替你打了卡',
    challenge: '往右跳三次，每跳拿一颗星再落地。', tag: '雪山落脚',
  },
  {
    id: 'clip-09', author: 'tower',
    ids: ['steam-2394350', 'lore-elite-dangerous', 'steam-1432320'], options: settings(),
    caption: '右上，左下，谁拿飞机绣十字绣呢',
    challenge: '先往右上穿环，再切到左下穿第二环。', tag: '空中变道',
  },
  {
    id: 'clip-10', author: 'scenery',
    ids: ['steam-2698940', 'phase4d-flower', 'steam-2014780'], options: settings(),
    caption: '山水画里修了条公路，谁批的',
    challenge: '看着路边的箭头，连续过三道门。', tag: '山水公路',
  },
  {
    id: 'clip-11', author: 'stars',
    ids: ['console-super-mario-bros-wonder', 'H4', 'A2'], options: settings(),
    caption: '五颗星五个地址，跑腿费另算啊',
    challenge: '第一跳向右，左右折返五跳收齐五颗星。', tag: '沙海跑腿',
  },
  {
    id: 'clip-12', author: 'release',
    ids: ['steam-2398030', 'console-microsoft-flight-simulator-2024', 'console-zelda-tears-of-the-kingdom'], options: settings(),
    caption: '圈都变青了，你还按着干嘛',
    challenge: '穿过第二环往右上飞，对准第三环再松手。', tag: '松手穿环',
  },
]
