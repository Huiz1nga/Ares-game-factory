"""Synthetic negative cases only. These inputs are not performance observations."""
import unittest
from compare import BASE,PAIR,compare

def synthetic(path,seconds=900):
    native=path=='metal'
    count=int(seconds*50)
    loop,tick=divmod(int(seconds*60),568)
    return dict(format='zaochang.interval.v1',pairID=PAIR,platform='iOS' if native else 'web',
                execution='device' if native else 'web',scene='clip-90',mode='replay',path=path,
                event='MTKView.draw' if native else 'requestAnimationFrame',recipe=BASE,stepHz=60,
                callbackLimitHz=60,pixels=[1440,810],first=[0,0],last=[loop,tick],
                p50=20,p95=21,p99=22,over33ms=0,over50ms=0,sampleCount=count,activeSeconds=seconds,
                meanCallbackHz=50,humanEvidence=False,performanceVerdict=None,missingDrawable=0,simulationDiscardMs=0)
class CompareTests(unittest.TestCase):
    def setUp(self):
        self.a=synthetic('gl')
        self.b=dict(self.a,p99=23)
        self.c=synthetic('metal')
    def test_never_certifies_performance(self):
        result=compare(self.a,self.b,self.c)
        self.assertTrue(result['timingCandidate'])
        self.assertIsNone(result['phoneVerdict'])
    def test_mismatches(self):
        for patch in [dict(pairID='other'),dict(mode='handoff'),dict(pixels=[960,540]),dict(path='base'),
                      dict(recipe=dict(BASE,target=3)),dict(sampleCount=1),dict(p95=float('nan')),
                      dict(last=[1,1]),dict(callbackLimitHz=120)]:
            with self.assertRaises(ValueError): compare(dict(self.a,**patch),self.b,self.c)
        with self.assertRaises(ValueError): compare(self.a,self.a,self.c)
    def test_short_and_simulator(self):
        for patch in [dict(execution='simulator'),dict(missingDrawable=1)]:
            self.assertFalse(compare(self.a,self.b,dict(self.c,**patch))['timingCandidate'])
        self.assertFalse(compare(self.a,self.b,synthetic('metal',30))['timingCandidate'])
if __name__=='__main__':unittest.main()
