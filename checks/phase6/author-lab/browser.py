"""Headless Chromium over inherited pipes only. No listener, shared profile, driver or server."""
import base64, contextlib, json, msvcrt, os, pathlib, queue, subprocess, tempfile, threading, time

HERE=pathlib.Path(__file__).resolve().parent
BROWSER=next(path for path in [pathlib.Path('C:/Program Files/Google/Chrome/Application/chrome.exe'),
    pathlib.Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')] if path.is_file())
@contextlib.contextmanager
def chromium(handler):
    read,command=os.pipe()
    result,write=os.pipe()
    r,w=(msvcrt.get_osfhandle(fd) for fd in [read,write])
    for h in [r,w]:os.set_handle_inheritable(h,True)
    startup=subprocess.STARTUPINFO()
    startup.lpAttributeList={'handle_list':[r,w]}
    with tempfile.TemporaryDirectory(dir=HERE,prefix='isolated-',ignore_cleanup_errors=True) as profile:
        env={**os.environ,'TEMP':profile,'TMP':profile}
        proc=subprocess.Popen([str(BROWSER),'--headless=new','--remote-debugging-pipe',
          f'--remote-debugging-io-pipes={r},{w}',f'--user-data-dir={profile}','--disable-sync','--disable-extensions',
          '--disable-background-networking','--disable-component-update','--disable-default-apps','--no-first-run',
          '--disable-crash-reporter','--disable-breakpad','--no-default-browser-check','about:blank'],
          env=env,startupinfo=startup,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        os.close(read);os.close(write)
        messages=queue.Queue()
        def listen():
            buf=b''
            while True:
                packet=os.read(result,65536)
                if not packet:break
                buf+=packet
                while b'\0' in buf:
                    line,buf=buf.split(b'\0',1)
                    if line:messages.put(json.loads(line))
        thread=threading.Thread(target=listen,daemon=True)
        thread.start()
        serial=0
        events=[]
        def call(method,params=None,sid=None):
            nonlocal serial
            serial+=1
            msg={'method':method,'params':params or {},'id':serial}
            if sid:msg['sessionId']=sid
            os.write(command,json.dumps(msg).encode()+b'\0')
            while True:
                v=messages.get(timeout=10)
                if v.get('id')==msg['id']:
                    if v.get('error'):raise RuntimeError(v['error'])
                    return v['result']
                if v.get('method')=='Fetch.requestPaused':
                    serial+=1
                    answer=handler(v['params'])
                    os.write(command,json.dumps(dict(id=-serial,method='Fetch.fulfillRequest',params=answer,sessionId=v['sessionId'])).encode()+b'\0')
                if v.get('method') in ['Runtime.exceptionThrown','Network.requestWillBeSent']:events.append(v)
        try:
            yield call,events
        finally:
            if proc.poll() is None:
                with contextlib.suppress(Exception):call('Browser.close')
                try:proc.wait(6)
                except subprocess.TimeoutExpired:
                    proc.terminate();proc.wait(5)
            thread.join(2)
            os.close(command);os.close(result)




