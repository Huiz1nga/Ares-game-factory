"""研究库复核工具。仅 Python 标准库。默认离线，在线仅 GET 固定 GitHub、X 官方 oEmbed 文本和 t.co 首跳。"""
from concurrent.futures import ThreadPoolExecutor
import hashlib, json, re, sys, urllib.request, urllib.parse, urllib.error
from pathlib import Path
ROOT = Path(__file__).resolve().parent
def sha(b):
    return hashlib.sha256(b).hexdigest()
def get(url):
    class SameHost(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not newurl.startswith('https://' + urllib.parse.urlsplit(url).netloc + '/'):
                raise ValueError('跨域重定向')
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    client = urllib.request.build_opener(SameHost)
    with client.open(urllib.request.Request(url, headers={'User-Agent':'GameplayNotes/1.0'}),timeout=16) as resp:
        data=resp.read(4_000_001)
        if len(data)>4_000_000 or b'\0' in data: raise ValueError('非小型文本')
        return resp.status, resp.url, data
def raw(repo,oid,path):
    if not re.fullmatch(r'[\w.-]+/[\w.-]+',repo) or not re.fullmatch('[a-f0-9]{40}',oid):
        raise ValueError('缺少固定版本')
    if not path or set(path.split('/')) & {'','..','.'} or '\\' in path:
        raise ValueError('无效路径')
    return 'https://raw.githubusercontent.com/'+repo+'/'+oid+'/'+urllib.parse.quote(path)
def file_at(repo,oid,path):
    http,_,b=get(raw(repo,oid,path))
    lines=b.decode('utf-8-sig',errors='replace').splitlines()
    return dict(path=path,url='https://github.com/'+repo+'/blob/'+oid+'/'+urllib.parse.quote(path),
                http=http,sha256=sha(b),lines=len(lines)),lines
def read(name):
    return json.loads((ROOT/name).read_text(encoding='utf-8-sig'))

import html
def xmeta(url):
    match=re.fullmatch(r'https://x\.com/([A-Za-z0-9_]+)/status/([0-9]{15,23})',url)
    if not match: raise ValueError('必须为 X 原帖')
    handle,number=match.groups()
    endpoint='https://publish.x.com/oembed?url='+urllib.parse.quote('https://twitter.com/'+handle+'/status/'+number,safe='')
    code,_,b=get(endpoint)
    data=json.loads(b)
    fragment=data['html'].split('</blockquote>')[0]
    body=html.unescape(re.sub('<[^>]*>', '', fragment.split('</p>')[0])).strip()
    date=re.findall(r'>([A-Za-z]+ [0-9]+, [0-9]{4})</a>',fragment)
    return dict(url=url,oembed=endpoint,http=code,author=data['author_name'],profile=data['author_url'],
                date=date[-1] if date else None,bodySha256=sha(body.encode())),body

def require(test, message):
    if not test:
        raise ValueError(message)

def validate():
    db=read('records.json')
    recipes=read('recipes.json')
    records=db['candidates']
    jobs={}
    tags=set()
    recipe_ids=set()
    ids=set()
    sources=set()
    seen=set()
    for rec in records:
        rid=rec['id']
        require(rid not in ids and rec['url'] not in sources, '候选重复 '+rid)
        ids.add(rid)
        sources.add(rec['url'])
        require(rec['access'] and rec['focus'] and rec['license']['assets'],rid)
        if rec['stage']=='文档线索':
            require(not rec['recipes'] and rec['url'].startswith('https://dev.epicgames.com/'),rid)
            continue
        repo,oid=rec['source'],rec['version']
        require(rec['url']=='https://github.com/'+repo and re.fullmatch('[a-f0-9]{40}',oid),rid)
        lic=rec['license']['evidence']
        require(lic or (rec['license']['code']=='未确认' and not rec['recipes']),rid)
        for f in rec['files']+([lic] if lic else []):
            p=f['path']
            url=raw(repo,oid,p)
            require(f['url']==rec['url']+'/blob/'+oid+'/'+urllib.parse.quote(p),p)
            require(f['http']==200 and re.fullmatch('[0-9a-f]{64}',f['sha256']) and f['lines']>0,p)
            if url in jobs: require(jobs[url]==f['sha256'],'哈希冲突 '+p)
            jobs[url]=f['sha256']
            if 'ranges' in f:
                require(f['anchors']==['#L'+i.replace('-','-L') for i in f['ranges'].split(',')],p)
                for span in f['ranges'].split(','):
                    t=list(map(int,span.split('-')))
                    require(1<=t[0]<=t[-1]<=f['lines'] and len(t)<=2,p)
        require(bool(rec['recipes'])==(rec['stage']=='深读'),rid)
        for tag in rec['recipes']:
            require(tag not in tags,'配方重复绑定 '+tag)
            tags.add(tag)
    fields=['id','title','source','url','system','observed','proposal','check']
    for item in recipes:
        require(all(isinstance(item.get(k),str) and item[k].strip() for k in fields),str(item))
        tag=item['id']
        require(tag not in recipe_ids and item['observed']!=item['proposal'],tag)
        recipe_ids.add(tag)
        rec=next(r for r in records if tag in r['recipes'])
        require(rec['source']==item['source'] and any(f['url']+a==item['url'] for f in rec['files'] for a in f.get('anchors',[])),tag)
    require(tags==recipe_ids and len(ids)>=30 and sum(bool(r['recipes']) for r in records)>=12,'数量或引用不符')
    for x in db['xPosts']:
        require(x['url'] not in seen and x['http']==200 and x['date'] and x['author'],x['url'])
        require(x['profile'].lower()==x['url'].split('/status/')[0].lower(),x['url'])
        require(x['candidate'] is None or x['candidate'] in ids,x['url'])
        seen.add(x['url'])
    results=read('synthetic-results.json')
    digest=sha(json.dumps(recipes,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode())
    require(digest==results['recipesCanonicalSha256'] and results['passed']==len(results['checks']) and set(results['checks'])<=tags,'合成证据与配方版本不匹配')
    print(f"离线通过 | {len(ids)} 个候选 | {sum(bool(r['recipes']) for r in records)} 个深读来源 | {len(tags)} 条配方 | {len(jobs)} 份固定文本 | {len(seen)} 条 X 记录")
    return jobs,db['xPosts']

def shortlink(d):
    class Stop(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args):return None
    start=d['from']
    if not re.fullmatch('https://t[.]co/[A-Za-z0-9]{6,20}',start):return '短链格式异常'
    try:
        with urllib.request.build_opener(Stop).open(start,timeout=12):
            return '未见首次跳转 '+start
    except urllib.error.HTTPError as err:
        if err.code==d['http'] and err.headers.get('Location')==d['to']:return ''
        return '跳转变化 '+start
    except Exception as err:
        return '短链复核失败 '+start+' '+str(err)

def remote(jobs,posts):
    # 永远不打开记录提供的任意域名，不接受跨域跳转，不执行响应内容。
    def check_one(pair):
        url,want=pair
        try:
            if url.startswith('https://x.com/'):
                live,_=xmeta(url)
                if live['bodySha256']!=want or live['profile'].lower()!=url.split('/status/')[0].lower():
                    return 'X 可见段落或账号变化 '+url
            else:
                if sha(get(url)[2])!=want: return '哈希变化 '+url
        except Exception as e:
            return '复核失败 '+url+' '+str(e)
        return ''
    batch=list(jobs.items())+[(p['url'],p['bodySha256']) for p in posts]
    with ThreadPoolExecutor(4) as pool:
        errors=[e for e in pool.map(check_one,batch) if e]
    jumps=[p['redirect'] for p in posts if 'redirect' in p]
    for d in jumps:
        error=shortlink(d)
        if error:errors.append(error)
    batch.extend(jumps)
    for e in errors: print(e)
    print(f'在线通过 {len(batch)-len(errors)}/{len(batch)}，待核 {len(errors)}。文档及许可范围需人工判读。')
    return int(bool(errors))

if __name__=='__main__':
    import argparse
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--online',action='store_true',help='复查固定 GitHub raw、X 官方 oEmbed 文本与 t.co 首跳')
    args=cli.parse_args()
    jobs,posts=validate()
    if args.online: sys.exit(remote(jobs,posts))
