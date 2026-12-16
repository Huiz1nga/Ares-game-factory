"""Decode only the requested official JPEG in memory. Emit unpositioned counts."""
from collections import Counter
from hashlib import sha256
from io import BytesIO
import json
import sys
from PIL import Image

data=sys.stdin.buffer.read(131073)
if not 400<=len(data)<=131072 or data[:3]!=b'\xff\xd8\xff':
    raise ValueError('jpeg')
with Image.open(BytesIO(data),formats=['JPEG']) as im:
    x,y=im.size
    if im.mode!='RGB':
        raise ValueError('RGB required')
    if sys.argv[1]=='store-inset':
        if not (300<=x<=313 and 136<=y<=141):
            raise ValueError('inset source size')
        # 该版商店图左上棋盘内侧。按原始像素逐点取数，不含标题、边框与右侧立绘。
        x0,y0,w,h=49,22,116,60
    elif sys.argv[1]=='screens' and 60<=x<=116 and 36<=y<=66:
        x0,y0,w,h=0,0,x,y
    else:
        raise ValueError('thumbnail')
    bins=Counter()
    hist=[0]*256
    light=chroma=warm=0
    for j in range(y0,y0+h):
        for i in range(x0,x0+w):
            r,g,b=im.getpixel((i,j))
            v=2126*r+7152*g+722*b
            hist[(v+5000)//10000]+=1
            light+=v
            chroma+=max(r,g,b)-min(r,g,b)
            warm+=r-b
            bins[(r>>3)*1024+(g>>3)*32+(b>>3)]+=1
    stats=dict(width=w,height=h,n=w*h,edge=[0,0],light=light,chroma=chroma,warm=warm,
        histogram=hist,bins=[e for a in sorted(bins.items()) for e in a])
    print(json.dumps(dict(digest=sha256(data).hexdigest(),bytes=len(data),size=[x,y],box=[x0,y0,w,h],stats=stats)))
