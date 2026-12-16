"""Rebuild a compact offline Steam discovery index from cached public facts; never stores reviews, commercial artwork or descriptions."""
from pathlib import Path
from collections import Counter
from datetime import datetime,timezone
import json, re,sys
sys.stdout.reconfigure(encoding='utf-8')
D=Path('.local/ingest')
def read(k):return json.loads((D/(k+'.json')).read_text(encoding='utf-8'))
def dump(f,data):Path(f).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
tags={r['tagid']:r['name'].strip() for r in read('tags')}
src=read('candidates');CN=read('details-schinese');EN=read('details-english');chart=read('chart')['response']
style=set('2D 3D 氛围 彩色 奇幻 可爱 像素图形 第一人称 风格化 复古 科幻 动漫 俯视 恐怖 黑暗 第三人称 拟真 卡通风格 卡通 中世纪 手绘 老式 极简主义 黑暗奇幻 未来 太空 自然 超现实 温馨惬意 后末日 俯视射击 电影式 2.5D 等角视角 历史 赛博朋克 现代 反乌托邦 抽象 漫画 迷幻 神话 架空历史 治愈系 水下 恐龙 魔法 迷幻 哥特 海盗 独特视觉 未来主义 太空模拟 军事 西部 中世纪 蒸汽朋克 世界大战 中国风 水墨 奇幻世界 开放世界 动作动画 洛夫克拉夫特式 科幻风 暗黑 二战 城市 日本动画 心理恐怖 暗黑奇幻 唯美 风景 恐怖氛围 自然环境 英雄 机器人 等距 海洋 赛博 蒸汽朋克 龙 太空飞船 横向滚屏 像素艺术 魔幻 二次元 基于文字 海军 海战 黑色 恶魔 忍者 武侠 外星人 神秘 僵尸 末日 迷宫 3D平台 体素'.split())
weak=set('单人 多人 独立 免费开玩 抢先体验 动作 冒险 休闲 模拟 策略 欢乐 好评原声音轨 低容错 角色扮演 动作冒险 剧情丰富 在线合作 阖家 女性主角 控制器 喜剧 动作类 线性 生存 第一人称 第三人称'.split())
ban=set('色情内容 裸露 成人 NSFW 动漫色情 性内容 色情 暴力 血腥 鲜血 成人内容 成人向 语言粗俗 自定义音量 网络梗 模组 教程 免费开玩 抢先体验 软件 实用工具 玩家对战环境 女主人翁 女性主角 男性主角 好评原声音轨 硬件'.split())
def detect(t):
 for tag in t[:10]:
  for group,rg in [('F','竞速|驾驶|节奏|体育|足球|赛车|卡丁车|拉力赛|模拟飞行|运动|冰球|音乐|滑雪|篮球|摩托车|高尔夫'),('C','解谜|逻辑|推理|隐藏物体|数独|三消|谜题|寻物'),('D','策略|塔防|即时战略|战术|卡牌|牌组|回合制|棋|自走|战争游戏|4X|桌上游戏'),('E','农场|养成|模拟|沙盒|生存|建造|管理|经营|建设|制作|城市营造|自动化|基地建设|工作'),('G','休闲|装饰|温馨|创作|放松|挂机|治愈|烹饪|绘画'),('H','大逃杀|聚会|多人在线战术|团队竞技|社交推理|派对|非对称|多人在线竞技'),('B','角色扮演|冒险|视觉小说|剧情丰富|叙事|探索|互动小说|日系角色|开放世界|剧情驱动'),('A','动作|平台|射击|格斗|战斗|类魂|弹幕|潜行|砍杀|跑酷')]:
   if re.search(rg,tag):return group
 return 'H' if '多人' in t else 'B'
rows=[];counts=Counter()
for k,v in src.items():
 d=CN.get(k) or EN.get(k)
 if not d or d.get('type')!=0 or d.get('visible') is False: counts['unavailable']+=1;continue
 rel=d.get('release',{});stamp=rel.get('steam_release_date',0)
 if not stamp or rel.get('is_coming_soon') or stamp>1797292799:counts['date']+=1;continue
 t=[tags[i] for i in d.get('tagids',[]) if i in tags]
 zh=(v.get('zh') or CN.get(k,{}).get('name') or d['name']).strip()
 en=(EN.get(k,{}).get('name') or zh).strip()
 if 3 in d.get('content_descriptorids',[]) or 4 in d.get('content_descriptorids',[]) or any(x in t for x in ['动漫色情','成人内容','色情游戏']) or re.search(r'(?i)\b(hentai|xxx|sex|nsfw|stripper|nude|adult only|demo|playtest|beta test|soundtrack|dedicated server|season pass|DLC|test server|prologue)\b|试玩版|序章$|独立测试|抢先体验版|测试服|色情|18禁|成人版|成人限定|^Wallpaper Engine$|^Call of Duty[®™ ]*$',zh+' '+en):counts['excluded']+=1;continue
 if not t:counts['missingTags']+=1;continue
 a=[x for x in t if x in style and x not in ('开放世界','魔法','军事','迷宫')][:4]
 if not a:a=[x for x in t if x in style][:2]
 play=[x for x in t if x not in a and x not in ban and x not in weak]
 play+=( [x for x in t if x in weak and x not in ban and x not in a] )
 play=[x for x in dict.fromkeys(play) if not re.search('控制器|独立|性内容|音轨|抢先|价格|过场|成人|技术|性别|免费|付费|成就|色情|硬件|元素|音乐原声|游戏开发|软件|裸露|工具|枪械改装',x)][:5]
 if not play:counts['missingPlay']+=1;continue
 if not a:counts['artPending']+=1
 p=d.get('platforms') or {}
 platforms=[n for n,f in [('Windows','windows'),('macOS','mac'),('Linux','steamos_linux')] if p.get(f)]
 rows.append([int(k),zh,en if zh!=en else '',datetime.fromtimestamp(stamp,timezone.utc).year,detect(t),a,play,platforms,v.get('rank',0)])
print(len(rows),counts)
dump('library/steam-index.json',rows)
dump('library/chart.json',{'asOf':datetime.fromtimestamp(chart['rollup_date'],timezone.utc).date().isoformat(),'source':'https://store.steampowered.com/charts/mostplayed','games':[[r['appid'],r['rank']] for r in chart['ranks']]})
