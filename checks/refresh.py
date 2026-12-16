"""Offline refresh of public game metadata. No user input, secrets, media or store descriptions."""
from pathlib import Path
import time, json, re, html, sys, requests, datetime, random
sys.stdout.reconfigure(encoding='utf-8')
OUT=Path('.local/ingest')
OUT.mkdir(parents=True,exist_ok=True)
STORE='https://store.steampowered.com/'
S=requests.Session()
def pull(name,url,params=None):
 f=OUT/(name+'.json')
 if f.is_file():return json.loads(f.read_bytes())
 for attempt in range(3):
  try:
   time.sleep(3.2+random.random()*.8)
   r=S.get(url,params=params,timeout=20)
   if r.status_code==429:raise SystemExit('Source rate limit; resume later from local cache')
   r.raise_for_status()
   j=r.json()
   if not j:raise ValueError('empty')
   f.write_bytes(r.content)
   return j
  except Exception as e:
   print('source not read',name,str(e)[:90],flush=True)
   time.sleep(2+attempt*4)
 return {}
def dump(name,x): (OUT/name).write_text(json.dumps(x,ensure_ascii=False),encoding='utf-8')
def collect():
 tags=pull('tags',STORE+'tagdata/populartags/schinese')
 ranks=pull('chart','https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/')['response']
 rows={str(r['appid']):dict(id=r['appid'],rank=r['rank']) for r in ranks['ranks']}
 # Bounded search, game category only. Use chart membership and platform IDs to reconcile listings.
 pages=[('cn','schinese','filter=topsellers',i) for i in range(38)]+[('us','english','filter=topsellers',i) for i in range(18)]+[('cn','schinese','sort_by=Reviews_DESC',i) for i in range(14)]
 for cc,lang,order,i in pages:
  k=f'{cc}_{order.split("=")[0]}{i}'
  data=pull(k,STORE+f'search/results/?start={i*100}&count=100&{order}&category1=998&infinite=1&l={lang}&cc={cc}')
  for block in data.get('results_html','').split('<a href=')[1:]:
   entry=re.search(r'/app/(\d+)/',block)
   if not entry:continue
   id=entry[1]
   if 'data-ds-itemkey="App_'+id+'"' not in block:continue
   t=re.search(r'<span class="title">(.*?)</span>',block,re.S)
   if not t:continue
   v=rows.setdefault(id,dict(id=int(id)))
   v['en' if cc=='us' else 'zh']=html.unescape(t[1]).strip()
   v['hot']=v.get('hot',False) or order.startswith('filter')
   v['position']=min(v.get('position',999),i)
  dump('candidates.json',rows)
  print(k,len(rows),flush=True)
 return rows
def details(rows,language='schinese'):
 ids=list(rows.keys());result={}
 for i in range(0,len(ids),80):
  keys=ids[i:i+80]
  import hashlib
  sign=hashlib.sha256(','.join(keys).encode()).hexdigest()[:12]
  p={'ids':[{'appid':int(x)} for x in keys],'context':{'language':language,'country_code':'CN' if language=='schinese' else 'US'},'data_request':{'include_tag_count':25,'include_release':True,'include_platforms':True}}
  items=pull('meta_'+language+sign,'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/',{'input_json':json.dumps(p,separators=(',',':'))}).get('response',{}).get('store_items',[])
  for it in items:
   if it.get('success')!=1 or not it.get('name') or not it.get('appid'):continue
   v={k:it[k] for k in ('appid','name','type','release','platforms','content_descriptorids','tagids','store_url_slug','visible') if k in it}
   result[str(it['appid'])]=v
  if i%400==0 or i+80>=len(ids):
   dump('details-'+language+'.json',result)
   print(language,len(result),'/',i+len(keys),flush=True)
 return result
if __name__=='__main__':
 src=json.loads((OUT/'candidates.json').read_bytes()) if '--resume-metadata' in sys.argv else collect()
 cn=details(src)
 # Request English metadata only for localized names, inaccessible pages or rows missing the canonical title.
 en=details({k:v for k,v in src.items() if k not in cn or (not v.get('en') and re.search('[\u3400-\u9fff]',cn[k]['name']))},'english')
