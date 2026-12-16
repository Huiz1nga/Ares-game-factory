"""Resolve artwork metadata by exact Steam app ID. No screenshots or images are stored."""
from pathlib import Path
import sys,json,requests,time,re
sys.stdout.reconfigure(encoding='utf8')
games=json.loads(Path('library/registry.mjs').read_text(encoding='utf8').split('export const records=')[1])
cache=Path('.local/covers')
cache.mkdir(exist_ok=True,parents=True)
overrides={'SKY':2325290,'GTA':271590}
def steam(g): return g['steamId'] or overrides.get(g['id'])
ids=list(dict.fromkeys([4384550,1551360,2183900,2420110,275850,1091500,2325290,271590]+[steam(g) for g in games if steam(g)]))
out=Path('library/covers/steam.json')
covers=json.loads(out.read_text(encoding='utf8')) if out.exists() else {}
def save():out.write_text(json.dumps(covers,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def parse(rows):
 for x in rows:
  k=x.get('appid')
  if not k or k not in ids or x.get('success')!=1:continue
  a=x.get('assets_without_overrides') or x.get('assets') or {}
  f=a.get('asset_url_format','')
  if not f.startswith('steam/apps/'+str(k)+'/$'+'{FILENAME}'):continue
  def name(kind):
   v=a.get(kind,'')
   return v if re.fullmatch('(?:[a-f0-9]{32,64}/)?[a-zA-Z0-9_.-]+[.](jpg|png|webp)',v) else ''
  main=name('main_capsule') or name('header') or name('small_capsule')
  if main:covers[str(k)]=[main,name('header'),name('library_capsule'),x.get('name',''),name('small_capsule')]
if (cache/'first.json').exists():parse(json.loads((cache/'first.json').read_text(encoding='utf8')));save()
print('starting',len(covers),len(ids),flush=True)
session=requests.Session()
for language,country in [('schinese','CN'),('english','US')]:
 todo=[k for k in ids if str(k) not in covers]
 for start in range(0,len(todo),80):
  batch=todo[start:start+80]
  query={'ids':[{'appid':i} for i in batch],'context':{'language':language,'country_code':country},'data_request':{'include_assets':True,'include_assets_without_overrides':True}}
  try:
   t=session.get('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/',params={'input_json':json.dumps(query,separators=(',',':'))},timeout=15)
   if t.status_code in (403,429):sys.exit('limit: '+str(t.status_code))
   t.raise_for_status()
   parse(t.json()['response']['store_items']);save()
   print(language,start,len(covers),flush=True)
  except Exception as e:print('error',str(e)[:100],flush=True)
  time.sleep(2.3)
print('missing',[x for x in ids if str(x) not in covers])
