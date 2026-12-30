"""Windows account-bound credential store. Never serialize a key into a response."""
import ctypes
import os
from pathlib import Path
import tempfile
from ctypes import wintypes

class Blob(ctypes.Structure):
    _fields_ = [('size',wintypes.DWORD),('data',ctypes.c_void_p)]

def protect(data, decrypt=False):
    # DPAPI, current Windows user only. CRYPTPROTECT_UI_FORBIDDEN prevents prompts.
    if os.name!='nt':raise OSError('Settings storage requires Windows')
    buffer=ctypes.create_string_buffer(data)
    src=Blob(len(data),ctypes.addressof(buffer))
    out=Blob()
    crypt=ctypes.WinDLL('crypt32',use_last_error=True)
    call=crypt.CryptUnprotectData if decrypt else crypt.CryptProtectData
    call.argtypes=[ctypes.POINTER(Blob),ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,
                   ctypes.c_void_p,wintypes.DWORD,ctypes.POINTER(Blob)]
    call.restype=wintypes.BOOL
    try:
        if not call(ctypes.byref(src),None,None,None,None,1,ctypes.byref(out)):
            raise OSError('Cannot access credential')
        return ctypes.string_at(out.data,out.size)
    finally:
        ctypes.memset(ctypes.addressof(buffer),0,len(buffer))
        if out.data:
            ctypes.memset(out.data,0,out.size)
            ctypes.windll.kernel32.LocalFree(ctypes.c_void_p(out.data))

def location(preview):
    home=os.environ.get('LOCALAPPDATA')
    if not home:raise OSError('Missing local application folder')
    folder='SentinelNewsPreview' if preview else 'SentinelNewsIntelligence'
    return Path(home)/folder/'windy.dpapi'

def read(preview):
    path=location(preview)
    if not path.exists():return ''
    return protect(path.read_bytes(),True).decode('ascii')

def write(preview,value):
    path=location(preview)
    if not value:
        path.unlink(missing_ok=True)
        return
    payload=protect(value.encode('ascii'))
    path.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent,prefix='windy-',suffix='.tmp',delete=False) as f:
        temp=Path(f.name)
        try:
            f.write(payload)
            f.flush()
        except OSError:
            f.close()
            temp.unlink(missing_ok=True)
            raise
    try:os.replace(temp,path)
    finally:temp.unlink(missing_ok=True)
