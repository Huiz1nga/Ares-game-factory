"""Offline request and decoder boundary tests. No network or image output."""
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import sample

frame = {"file":"steam/apps/77/ss_"+"e"*40+".jpg?t=120", "ordinal":1}
meta = {"state":"ready","id":77,"frames":[frame]}
link = sample.url_for(meta,frame)

class RequestTests(unittest.TestCase):
    def test_public_sources_only(self):
        self.assertTrue(link.endswith(".116x65.jpg?t=120"))
        for invalid in ({**meta,"id":78},{**meta,"state":"unavailable"},{**meta,"frames":[]}):
            with self.assertRaises(ValueError):
                sample.url_for(invalid,frame)
        with patch.object(sample.subprocess,"run") as run:
            for url in (link.replace(".116x65",""),link.replace("https:","http:"),
                        link.replace(sample.HOST,"example.invalid"),link+"&cc=ZZ"):
                with self.assertRaisesRegex(ValueError,"not-public-thumbnail"):
                    sample.get(url)
            run.assert_not_called()

    @patch.object(Path,"exists",return_value=False)
    @patch.object(sample,"save")
    @patch.object(sample.subprocess,"run")
    def test_restricted_stops_before_decode(self,run,save,_):
        cases = ("401|text/html|","403|text/plain|","407|text/html|","429|text/html|45",
                 "451|text/html|","302|image/jpeg|","200|text/html|","503|text/plain|180")
        for tail in cases:
            run.return_value = SimpleNamespace(stdout=b"body\n"+tail.encode(),returncode=0)
            with self.assertRaises(SystemExit):
                sample.get(link)
            self.assertEqual(save.call_args.args[0],sample.STOP)
            self.assertEqual(save.call_args.args[1]["status"],tail[:3])
            self.assertEqual(save.call_args.args[1]["retryAfter"],tail.split("|")[-1])
        self.assertEqual(run.call_count,len(cases))

    @patch.object(Path,"exists",return_value=True)
    @patch.object(sample.subprocess,"run")
    def test_pause_marker_blocks_network(self,run,_):
        with self.assertRaises(SystemExit):
            sample.get(link)
        run.assert_not_called()

    @patch.object(Path,"exists",return_value=False)
    @patch.object(sample.subprocess,"run")
    def test_request_limits_and_failures(self,run,_):
        for tail,code,error in (("200|image/jpeg|",63,ValueError),("200|image/png|",0,ValueError),
                                ("404|text/plain|",0,ValueError),("502|text/plain|",0,ConnectionError)):
            run.return_value = SimpleNamespace(stdout=b"empty\n"+tail.encode(),returncode=code)
            with self.assertRaises(error):
                sample.get(link)
            args = run.call_args.args[0]
            self.assertEqual(args[1],"-q")
            self.assertEqual(args[args.index("--proto")+1],"=https")
            self.assertEqual(args[args.index("--max-filesize")+1],str(128*1024))
            self.assertTrue(set(args).isdisjoint(("-L","--location","-u","--user","--cookie","-k")))
        with self.assertRaises(ValueError):
            sample.sample(b"not an image")

    def test_margins_omit_only_matching_dark_borders(self):
        def stats(bands):
            fake = SimpleNamespace(size=(80,50),mode="RGB",load=lambda:None,get_flattened_data=lambda:bands)
            with patch.object(sample.Image,"open") as decode:
                decode.return_value.__enter__.return_value = fake
                return sample.sample(b"\xff\xd8\xff"+b"x"*400)
        row = [(255,32,10)]*20+[(24,150,3)]*40+[(5,20,205)]*20
        dark = [(0,0,0)]*80
        result = stats(dark*3+row*44+dark*3)
        self.assertEqual(result["edge"],[0,3])
        self.assertEqual(result["n"],80*44)
        self.assertEqual(stats(dark*3+row*47)["edge"],[0,0])
        with self.assertRaisesRegex(ValueError,"blank"):
            stats(dark*50)
        self.assertNotIn("pixels",result)

if __name__ == "__main__":
    unittest.main()
