"""Isolated Win32 credential tests and Windy response fixtures."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from urllib.error import HTTPError
from unittest.mock import patch
import live_video as video
import windy_config

class WindyTests(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root=Path(folder.name)
        for ctx in (patch.dict(os.environ,LOCALAPPDATA=str(self.root),WINDY_API_KEY=''),
                    patch.object(video,'PREVIEW',True),patch.object(video,'TEST_MODE',False),
                    patch.object(video,'ROOT',self.root),patch.object(video,'_CACHE',{})):
            ctx.start()
            self.addCleanup(ctx.stop)

    @unittest.skipUnless(os.name=='nt','DPAPI requires Windows')
    def test_settings(self):
        path=self.root/'video-secrets.json'
        path.write_text(json.dumps({'WINDY_API_KEY':'file-test','YOUTUBE_API_KEY':'youtube-test'}))
        self.assertEqual(video.windy_status(),{'source':'file','configured':True})
        with patch.object(video,'get_json',return_value={'webcams':[]}) as fetch:
            trial=video.windy_settings('test','trial-test')
            self.assertTrue(trial['ok'])
            self.assertNotIn('trial-test',json.dumps(trial))
            self.assertFalse(windy_config.location(True).exists())
            self.assertEqual(fetch.call_args.args[3],{'X-WINDY-API-KEY':'trial-test'})
            saved=video.windy_settings('save','windows-test')
            self.assertTrue(saved['ok'])
            self.assertEqual(saved['source'],'settings')
            self.assertNotIn('windows-test',json.dumps(saved))
            self.assertNotIn(b'windows-test',windy_config.location(True).read_bytes())
            self.assertFalse(windy_config.location(False).exists())
            self.assertEqual(video.key('WINDY_API_KEY'),'windows-test')
            self.assertEqual(video.key('YOUTUBE_API_KEY'),'youtube-test')
            with patch.dict(os.environ,WINDY_API_KEY='env-test'):
                self.assertEqual(video.windy_status()['source'],'environment')
                self.assertTrue(video.windy_settings('test')['ok'])
                self.assertEqual(fetch.call_args.args[3]['X-WINDY-API-KEY'],'env-test')
                self.assertFalse(video.windy_settings('save','other-test')['ok'])
            for code in [401,403,429,500]:
                fetch.side_effect=HTTPError('https://api.windy.com',code,'rejected-test',{},None)
                denied=video.windy_settings('save','rejected-test')
                self.assertFalse(denied['ok'])
                self.assertNotIn('rejected-test',json.dumps(denied))
                self.assertEqual(video.key('WINDY_API_KEY'),'windows-test')
            self.assertTrue(video.windy_settings('remove')['ok'])
            self.assertEqual(video.key('WINDY_API_KEY'),'file-test')
            self.assertFalse(windy_config.location(True).exists())

    def test_validation(self):
        for action,value in [('save','a\nb'),('save','a'*513),('remove','payload'),('invalid','')]:
            with self.assertRaises(ValueError):video.windy_settings(action,value)
        self.assertFalse(video.windy_settings('test')['ok'])

    def test_signed_refresh(self):
        def response(i):
            row=dict(webcamId=123,status='active',categories=[{'id':'beach'}],
                player={'day':'https://webcams.windy.com/embed/example'},
                location={'latitude':38,'longitude':-9},
                images={'current':{'preview':'https://example.org/'+str(i)}},
                urls={'detail':'https://www.windy.com/webcams/123'})
            return {'webcams':[None,{'status':'active'},dict(row,location=None),row]}
        with patch.object(video,'key',return_value='sample') as key,patch.object(video,'get_json',
             side_effect=[response(1),response(2),response(3),TimeoutError()]) as fetch,patch.object(video.time,'monotonic',return_value=10) as clock:
            def image():return video.windy_webcams('Europe')['items'][0]['image']
            self.assertEqual(image(),'https://example.org/1')
            clock.return_value=150
            self.assertEqual(image(),'https://example.org/1')
            clock.return_value=250
            self.assertEqual(image(),'https://example.org/2')
            key.return_value='new-sample'
            self.assertEqual(image(),'https://example.org/3')
            clock.return_value=600
            self.assertEqual(video.windy_webcams('Europe')['items'],[])
            self.assertEqual(fetch.call_count,4)

