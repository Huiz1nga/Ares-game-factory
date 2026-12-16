"""Side-by-side or stacked review of two real-time browser captures.
Requires Pillow, ffmpeg, and the v11-*/v12-* folders output by live.cjs --match.
Frames are selected from source timestamps. Only the marked replay is slowed.
"""
from pathlib import Path
from bisect import bisect_right
from PIL import Image,ImageFont,ImageDraw
import json,sys,subprocess
root=Path('review')
wide='--wide' in sys.argv
W,H,B=1024,576,86
size=(W*2,H+B) if wide else (W,(H+B)*2)
name='Duel-Wide' if wide else 'Duel'
# scene, t after clicking sortie, frames at 30Hz, playback rate, caption
parts=[
 ('clash',.53,108,1.,'迎面贴身'),
 ('north',.63,126,1.,'格挡反制'),
 ('north',1.59,96,.5,'重击回看'),
 ('wind',.00,123,1.,'麦浪与压痕'),
]
font=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',35)
mono=ImageFont.truetype('C:/Windows/Fonts/consolab.ttf',31)
sub=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',28)
class Take:
 def __init__(self,version,scene):
  self.path=root/(version+'-'+scene)
  self.data=json.loads((self.path/'run.json').read_text(encoding='utf-8'))
  assert self.data['realTime'] and self.data['match'] and not self.data['errors']
  frames=json.loads((self.path/'timestamps.json').read_text())
  self.t=[x[0]-self.data['wallStart'] for x in frames]
  self.file=[self.path/x[1] for x in frames]
 def get(self,t,zoom):
  j=max(0,bisect_right(self.t,t+.006)-1)
  with Image.open(self.file[j]) as image:
   if zoom:return image.crop((128,46,1152,622))
   return image.resize((W,H),Image.Resampling.BILINEAR)
takes={key:Take(*key) for key in [(v,scene) for v in ['v11','v12'] for scene in ['clash','north','wind']]}
cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','%dx%d'%size,'-r','30','-i','-']
filters=[]
for i,(scene,t,frames,speed,title) in enumerate(parts):
 take=takes['v12',scene]
 cmd.extend(['-i',str(take.path/'audio.webm')])
 start=take.data['wallStart']-take.data['audioStart']+t
 dur=frames/30
 filters.append(f'[{i+1}:a]asetpts=PTS-STARTPTS,atrim=start={start}:duration={dur*speed},asetpts=PTS-STARTPTS,atempo={speed},apad,atrim=duration={dur},afade=t=in:d=0.025,afade=t=out:st={dur-.060}:d=0.06[a{i}]')
filters.append(''.join(f'[a{i}]' for i in range(len(parts)))+f'concat=n={len(parts)}:v=0:a=1[s]')
cmd+=['-filter_complex',';'.join(filters),'-map','0:v','-map','[s]','-c:v','libx264','-threads','8','-crf','17','-maxrate','26M','-bufsize','39M','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',str(root/(name+'.mp4'))]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i,(scene,t,frames,speed,title) in enumerate(parts):
 image=Image.new('RGB',size,'#0e1420')
 draw=ImageDraw.Draw(image)
 for j,v in enumerate(['v11','v12']):
  x,y=(W*j,0) if wide else (0,(H+B)*j)
  c='#ffc951' if j else '#a4b3c9'
  draw.rectangle((x+21,y+23,x+29,y+63),fill=c)
  draw.text((x+48,y+40),'新版' if j else '旧版',font=font,fill=c,anchor='lm')
  draw.text((x+139,y+46),'1.2' if j else '1.1',font=mono,fill=c,anchor='lm')
  draw.text((x+W//2,y+40),title,font=font,fill='#ffffff',anchor='mm')
  speed_label='局部  0.5×' if speed<1 else '原速  1×'
  draw.text((x+W-27,y+41),speed_label,font=sub,fill='#e0e9f9',anchor='rm')
 for f in range(frames):
  for j,v in enumerate(['v11','v12']):
   x,y=(W*j,0) if wide else (0,(H+B)*j)
   image.paste(takes[v,scene].get(t+f/30*speed,speed<1),(x,y+B))
   draw.rectangle((x,y+B-4,x+int(W*(f+1)/frames),y+B-1),fill='#ffc951' if j else '#a4b3c9')
  if f==[44,57,61,71][i]:image.save(root/(name+'-'+scene+'-'+str(i)+'.jpg'),quality=96)
  p.stdin.write(image.tobytes())
 print(title,frames,flush=True)
p.stdin.close()
sys.exit(p.wait())

