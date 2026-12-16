"""Optional title index builder. Dependencies pypinyin==0.55.0 opencc-python-reimplemented==0.1.7."""
import sys,json,pathlib
sys.path.insert(0,'.local/lex')
from pypinyin import lazy_pinyin
from opencc import OpenCC
p=pathlib.Path('library')
rows=json.loads((p/'registry.mjs').read_text(encoding='utf8').split('export const records=',1)[1])
def dump(x):return json.dumps(x,separators=(',',':'),ensure_ascii=False)
trad=OpenCC('s2t')
simp=OpenCC('t2s')
table={}
pins={}
for g in rows:
 t=g['title']
 han=[s for s in [t,*g['aliases']] if any('\u4e00'<=c<='\u9fff' for c in s)][:4]
 if han:
  pins[g['id']]=list(dict.fromkeys(''.join(lazy_pinyin(s)) for s in han))
 for c in set(''.join(han+g['art']+g['play'])):
  if '\u4e00'<=c<='\u9fff':
   tc=trad.convert(c)
   if tc!=c:table[tc]=c
   sc=simp.convert(c)
   if sc!=c:table[c]=sc
(p/'words.mjs').write_text('export const roman='+dump(pins)+'\nexport const simplified='+dump(table)+'\n',encoding='utf8')
print(len(pins),len(table))
