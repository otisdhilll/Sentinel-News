"""Offline provider tests; no API keys or external requests needed."""
import unittest
from unittest.mock import patch
import live_video as v

class VideoTests(unittest.TestCase):
    def setUp(self): v._CACHE.clear()
    def test_no_keys(self):
        with patch.object(v,'key',return_value=''):
            self.assertEqual(len(v.broadcasts()['items']),5)
            self.assertTrue(all(x['status']=='unverified' for x in v.broadcasts()['items']))
            self.assertEqual(v.windy_webcams('Global')['items'],[])
    def test_invalid_region(self):
        with self.assertRaises(ValueError):v.windy_webcams('https://example.com')
    def test_windy(self):
        cam=dict(webcamId=42,status='active',title='Example public panorama',categories=[{'id':'city'}],location=dict(latitude=38.7,longitude=-9.1,city='Lisbon',country='Portugal'),player={'live':'https://webcams.windy.com/example-fixture'},images={'current':{'icon':'https://images.example.org/example-fixture.png'}},urls={'detail':'https://www.windy.com/example-fixture'},lastUpdatedOn='2026-01-01T00:00:00Z')
        with patch.object(v,'key',return_value='fixture-only'),patch.object(v,'get_json',return_value={'webcams':[cam,{**cam,'status':'inactive'},{**cam,'categories':[{'id':'traffic'}]}]}) as fetch:
            r=v.windy_webcams('Europe');self.assertEqual(len(r['items']),1);self.assertEqual(r['items'][0]['status'],'live-offered');self.assertEqual(r['items'][0]['lat'],38.7)
            self.assertEqual(fetch.call_args.args[2]['continents'],'EU');self.assertEqual(fetch.call_args.args[3]['X-WINDY-API-KEY'],'fixture-only')
            v.windy_webcams('Europe');self.assertEqual(fetch.call_count,1)
    def test_youtube_seed_validation(self):
        rows=v.base_channels();videos={'items':[{'id':r['videoId'],'snippet':{'channelId':r['channelId'],'liveBroadcastContent':'live'},'status':{'embeddable':True}} for r in rows]}
        with patch.object(v,'key',return_value='fixture-only'),patch.object(v,'get_json',return_value=videos) as fetch:
            self.assertTrue(all(x['status']=='live-confirmed' for x in v.broadcasts()['items']));v.broadcasts();self.assertEqual(fetch.call_count,1)
    def test_failure(self):
        with patch.object(v,'key',return_value='fixture-only'),patch.object(v,'get_json',side_effect=OSError):
            self.assertEqual(v.windy_webcams('Global')['items'],[]);self.assertEqual(v.broadcasts()['items'][0]['status'],'unverified')
if __name__=='__main__':unittest.main()
