"""Generate the on-device test page for the specific, verified creator build."""
from pathlib import Path
import sys
from base64 import b64encode
from versions import branch,TAGS,read,once,digest,write
src=Path(__file__).resolve().parents[1]
def make(stage):
    package=(stage/'versions/alpine-line'/TAGS/'play.json.gz').read_bytes()
    assert digest(package)==read(stage/'page/edition.json')['engine']
    template=(src/'field.html').read_text('utf-8')
    template=once(template,'自由滑行　·　10 分钟','全山接力　·　10 分钟')
    template=once(template,'沿途点“换装备”，飞过冰谷','在同一条线路上依次体验四项运动，飞过冰谷')
    tracker=(src/'field.js').read_text('utf-8')
    tracker=once(tracker,"app:'alpine-line@v1'","app:'alpine-line@"+TAGS+"'")
    tracker=once(tracker,"testMode:'free'","testMode:'tour'")
    tracker=once(tracker,"source.game_config={...source.game_config,course:'free'}","if(source.game_config.course!=='tour'||source.game_metadata.version!=='"+TAGS+"')throw Error()")
    tracker=once(tracker,"game.setAttribute('sandbox','allow-scripts')","game.setAttribute('sandbox','allow-scripts allow-downloads')")
    evidence=src.parents[1]/'docs/pm/evidence/round22/tour'
    pic=(evidence/'screens/lap1-transfer1.jpg').read_bytes()
    assert digest(pic)==read(evidence/'release.json')['evidence']['screens/lap1-transfer1.jpg']
    params={'poster':'data:image/jpeg;base64,'+b64encode(pic).decode(),'engine':b64encode(package).decode(),'probe':(src/'field-probe.js').read_text('utf-8'),'tracker':tracker,'hash':digest(package)}
    for k,v in params.items():template=once(template,'@@'+k+'@@',v)
    assert '@@' not in template and 'window.gameConfig=cfg' in template
    write(stage,{'field.html':template.encode()})
    print('Device page',len(template.encode()),digest(template.encode()))
if __name__=='__main__':make(branch(sys.argv[1]))
