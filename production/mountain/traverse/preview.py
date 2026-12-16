"""Create a phone-friendly preview from the real in-game recording. No synthetic frames or soundtrack."""
from pathlib import Path
from hashlib import sha256
from subprocess import run
import json,sys
here=Path(__file__).resolve().parent
proj=here.parents[2]
folder=proj/'.local/p22'/sys.argv[1]
report=json.loads((folder/'report.json').read_bytes())
source=folder/report['files'][0]['name']
def sha(p):
    return sha256(p.read_bytes()).hexdigest()
assert sha(source)==report['files'][0]['sha']
assert report['sha']==json.loads((folder.parent/'build.json').read_bytes())['sha256']
def check(file):
    info=json.loads(run(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name,width,height,nb_frames,avg_frame_rate,duration','-of','json',file],check=True,capture_output=True).stdout)
    [v]=[x for x in info['streams'] if x['codec_type']=='video']
    [a]=[x for x in info['streams'] if x['codec_type']=='audio']
    assert v['width']>=1440 and v['height']*16==v['width']*9
    assert 21<float(v['duration'])<27 and abs(float(a['duration'])-float(v['duration']))<.14
    return info
def create():
    before=check(source)
    dest=folder/'presentation.mp4'
    run(['ffmpeg','-nostdin','-v','error','-y','-i',source,'-map','0:v:0','-map','0:a:0','-vf','setpts=PTS-STARTPTS,fps=30,format=yuv420p','-c:v','libx264','-threads','7','-crf','16','-preset','fast','-map_metadata','-1','-c:a','aac','-b:a','192k','-movflags','+faststart',dest],check=True)
    after=check(dest)
    a=run(['ffmpeg','-nostdin','-hide_banner','-xerror','-i',dest,'-af','volumedetect','-f','null','-'],capture_output=True,check=True)
    audio=[x.split('] ')[-1] for x in a.stderr.decode(errors='replace').splitlines() if 'volume:' in x]
    assert len(audio)==2 and all('inf' not in x for x in audio)
    result={'from':'game recorder, AI demonstration, no replacement shots or audio','build':report['sha'],'source':{'sha256':sha(source),'streams':before['streams']},'result':{'bytes':dest.stat().st_size,'sha256':sha(dest),'streams':after['streams'],'audio':audio}}
    (folder/'video.json').write_text(json.dumps(result,indent=2)+'\n','utf-8')
    print(result['result'])
if __name__=='__main__':
    create()
