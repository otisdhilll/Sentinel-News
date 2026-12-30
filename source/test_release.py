"""Loopback-only contract checks. No requests to external providers."""
import http.client
import importlib.machinery
import importlib.util
from pathlib import Path
import threading
import unittest
from unittest.mock import patch
from urllib.parse import urlencode

loader=importlib.machinery.SourceFileLoader('sentinel',str(Path(__file__).with_name('launcher.pyw')))
app=importlib.util.module_from_spec(importlib.util.spec_from_loader(loader.name,loader))
loader.exec_module(app)

class Contract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=app.Server((app.HOST,0),app.Handler)
        app.PORT=cls.server.server_port
        app.BASE=f'http://{app.HOST}:{app.PORT}'
        cls.worker=threading.Thread(target=cls.server.serve_forever,daemon=True)
        cls.worker.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.worker.join()

    def request(self,path,code,headers=None):
        client=http.client.HTTPConnection(app.HOST,app.PORT,timeout=3)
        try:
            client.request('GET',path,headers={'Sec-Fetch-Site':'same-origin'} if headers is None else headers)
            response=client.getresponse()
            self.assertEqual(response.status,code)
            self.assertIsNone(response.getheader('Access-Control-Allow-Origin'))
            self.assertEqual('no-store',response.getheader('Cache-Control'))
            self.assertEqual('nosniff',response.getheader('X-Content-Type-Options'))
            self.assertIn("frame-ancestors 'none'",response.getheader('Content-Security-Policy'))
            return response.read()
        finally:
            client.close()

    def test_local(self):
        self.assertEqual(app.HOST,'127.0.0.1')
        self.assertEqual(self.request('/health',200),app.HEALTH)
        self.request('/health',403,{'Host':'example.org'})
        self.request('/video-secrets.json',404)
        self.request('/feeds.json',404)

    def test_browser_origin(self):
        path='/api/video/broadcasts'
        self.request(path,403,{})
        self.request(path,403,{'Sec-Fetch-Site':'cross-site'})
        self.request(path,403,{'Sec-Fetch-Site':'same-origin','Origin':'https://example.org'})
        with patch.object(app.live_video,'broadcasts',return_value={'items':[]}):
            self.request(path,200,{'Sec-Fetch-Site':'same-origin','Origin':app.BASE})

    def test_gesture_boundary(self):
        self.request('/api/gesture/status',403,{})
        self.request('/api/gesture/status',200)
        self.request('/gesture-assets/../../feeds.json',404)
        self.request('/gesture-assets/not-allowlisted.js',404)
        with patch.object(app.gesture_runtime,'start',return_value={'phase':'installing'}) as start:
            for site,origin,code in [('cross-site','https://example.org',403),('same-origin',app.BASE,200)]:
                client=http.client.HTTPConnection(app.HOST,app.PORT,timeout=3)
                try:
                    client.request('POST','/api/gesture/setup',body=b'',headers={'Sec-Fetch-Site':site,'Origin':origin})
                    response=client.getresponse();self.assertEqual(response.status,code);response.read()
                finally:client.close()
            start.assert_called_once_with()
        client=http.client.HTTPConnection(app.HOST,app.PORT,timeout=3)
        try:
            client.request('GET','/');response=client.getresponse()
            self.assertEqual(response.getheader('Permissions-Policy'),'camera=(self), microphone=(), geolocation=()');response.read()
        finally:client.close()

    def test_gesture_asset_install_fixture(self):
        import base64, hashlib, io, json, tarfile, tempfile, zipfile
        runtime=app.gesture_runtime
        archive=io.BytesIO()
        with tarfile.open(fileobj=archive,mode='w:gz') as tar:
            for n in runtime.ASSETS:
                if n=='hand_landmarker.task':continue
                data=('fixture '+n).encode();info=tarfile.TarInfo('package/'+n);info.size=len(data);tar.addfile(info,io.BytesIO(data))
        blob=archive.getvalue()
        meta=json.dumps({'version':runtime.VERSION,'dist':{'tarball':runtime.TARBALL,'integrity':'sha512-'+base64.b64encode(hashlib.sha512(blob).digest()).decode()}}).encode()
        modelbuf=io.BytesIO(b'\x00\x00');modelbuf.seek(2)
        with zipfile.ZipFile(modelbuf,'w',compression=zipfile.ZIP_STORED) as modelzip:
            for name in ('hand_detector.tflite','hand_landmarks_detector.tflite'):
                modelzip.writestr(name,b'\x08\x00\x00\x00TFL3'+b'0'*60000)
        model=modelbuf.getvalue();self.assertFalse(model.startswith(b'PK'))
        runtime.validate_model(model)
        for invalid in (b'PK'+b'0'*120000,model[:-40],b'<html>'+b'0'*120000):
            with self.assertRaises(ValueError):runtime.validate_model(invalid)
        with tempfile.TemporaryDirectory() as folder,patch.object(runtime,'ROOT',Path(folder)),patch.object(runtime,'STATE',{'phase':'installing','message':''}),patch.object(runtime,'get',side_effect=[meta,blob,model]):
            runtime.install();self.assertTrue(runtime.ready());self.assertEqual(runtime.status()['phase'],'ready')
            self.assertTrue((Path(folder)/'manifest.json').is_file())
            self.assertEqual(self.request('/gesture-assets/vision_bundle.mjs',200),b'fixture vision_bundle.mjs')
            self.request('/gesture-assets/vision_bundle.mjs',403,{'Sec-Fetch-Site':'cross-site'})
        with tempfile.TemporaryDirectory() as folder,patch.object(runtime,'ROOT',Path(folder)),patch.object(runtime,'STATE',{'phase':'installing','message':''}),patch.object(runtime,'get',side_effect=[meta,blob+b'x']):
            runtime.install();self.assertFalse(runtime.ready());self.assertEqual(runtime.status()['phase'],'error');self.assertIn('npm runtime download',runtime.status()['message'])

    def test_parameter_contract(self):
        with patch.object(app.live_video,'windy_webcams') as provider:
            self.request('/api/video/webcams?region=Unknown',400)
            self.request('/api/video/webcams?region=Europe&region=Global',400)
            self.request('/api/video/webcams?query=Global',400)
            self.request('/api/video/broadcasts?key=fixture',400)
            provider.assert_not_called()
        with patch.object(app,'fetch_article_preview') as preview:
            for url,status in [('https://example.org/',403),('http://bbc.com/',400),
                               ('https://bbc.com:1234/',400),('https://name@bbc.com/',400)]:
                self.request('/api/article-media?'+urlencode({'url':url}),status)
            preview.assert_not_called()

    def test_source_index(self):
        with patch.object(app,'fetch_feed',return_value=b'fixture') as fetch:
            self.request('/api/feed',400)
            self.request('/api/feed?url=https://example.org/',403)
            fetch.assert_not_called()
            for url in app.allowed_urls():
                self.assertEqual(self.request('/api/feed?'+urlencode({'url':url}),200),b'fixture')
            self.assertEqual(fetch.call_count,len(app.allowed_urls()))

    def test_key_format(self):
        with patch.dict(app.os.environ,WINDY_API_KEY='bad\nvalue'):
            self.assertEqual(app.live_video.key('WINDY_API_KEY'),'')
        with patch.dict(app.os.environ,WINDY_API_KEY=''),patch.object(Path,'read_text',return_value='[]'):
            self.assertEqual(app.live_video.file_or_env('WINDY_API_KEY'),'')

    def test_windy_boundary(self):
        route='/api/settings/windy'
        with patch.object(app.live_video,'windy_status',return_value={'source':'none','configured':False}):
            self.request(route,200)
            self.request(route+'?key=fixture',400)
            self.request(route,403,{})
        def post(code,body='{"action":"test"}',**extra):
            client=http.client.HTTPConnection(app.HOST,app.PORT,timeout=3)
            headers={'Sec-Fetch-Site':'same-origin','Origin':app.BASE,'Content-Type':'application/json'}
            try:
                client.request('POST',route,body,{**headers,**extra})
                response=client.getresponse()
                self.assertEqual(response.status,code)
                self.assertNotIn(b'fixture',response.read())
            finally:client.close()
        with patch.object(app.live_video,'windy_settings',return_value={'ok':True}) as configure:
            post(403,Origin='https://example.org')
            post(403,**{'Sec-Fetch-Site':'cross-site'})
            post(415,**{'Content-Type':'text/plain'})
            post(400,'x'*1200)
            post(400,'{"unknown":true}')
            configure.assert_not_called()
            post(200,'{"action":"save","key":"fixture"}')
            configure.assert_called_once_with('save','fixture')

