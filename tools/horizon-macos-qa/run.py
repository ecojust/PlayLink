import hashlib,json,os,plistlib,re,shutil,socket,subprocess,sys,time
from pathlib import Path
app,mode,library=Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3])
wd=Path.cwd()
with (app/'Contents/Info.plist').open('rb') as f:
    info=plistlib.load(f)
print('App launched at',time.time(),flush=True)
profile=Path.home()/'Library/Application Support'/info['CFBundleIdentifier']
assert not profile.exists(), 'Expected a fresh CI profile'
catalog=json.loads((library/'web/catalog.json').read_text())
game=next(g for g in catalog['games'] if g['id']=='horizon-drive')
files=[catalog['shared'],game['files']]
cache=profile/'game-library'
cache.mkdir(parents=True)
shutil.copy(library/'web/catalog.json',cache/'catalog.json')
revision=hashlib.sha256(json.dumps(files,separators=(',',':')).encode()).hexdigest()
for f in files[0]+files[1]:
    src=library/f['path']; dst=cache/'games/horizon-drive'/revision/f['path']
    assert hashlib.sha256(src.read_bytes()).hexdigest()==f['sha256'],src
    dst.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy(src,dst)
print('Testing',info['CFBundleShortVersionString'],mode,revision,flush=True)
# Use the verified preloaded revision. The public mirror may still point at an older game.
env=dict(os.environ,PURETV_AUDIO_QA=str(wd),DYLD_INSERT_LIBRARIES=str(wd/'observer.dylib'),
         HTTPS_PROXY='http://127.0.0.1:1',https_proxy='http://127.0.0.1:1',NO_PROXY='localhost,127.0.0.1')
p=subprocess.Popen([app/'Contents/MacOS'/info['CFBundleExecutable']],env=env)
trace=wd/'trace.jsonl'
def states():
    if not trace.exists(): return {}
    last={}
    for line in trace.read_text().splitlines():
        try: s=json.loads(line);last[s['type']]=s
        except (ValueError,KeyError): pass
    return last
sock=None
try:
    for n in range(95):
        time.sleep(1)
        state=states()
        if n%10==0: print(state,flush=True)
        if state.get('horizon',{}).get('ready') and state.get('shell',{}).get('status'): break
        if p.poll() is not None: raise RuntimeError('Manager exited early')
    else: raise RuntimeError(f'Horizon did not start: {states()}')
    print('Input started at',time.time(),flush=True)
    if mode=='keyboard':
        (wd/'key').touch()
    else:
        # Calling .click() on the card did not activate the GUI app. Bring its
        # existing game window forward without sending a keyboard or pointer gesture.
        (wd/'key').write_text('front')
        for _ in range(15):
            time.sleep(1)
            if states().get('horizon',{}).get('focused'): break
        assert states()['horizon']['focused'],states()
        status=state['shell']['status']
        port=int(re.search(r'(?:TCP\s+|:)(\d+)\b',status).group(1))
        sock=socket.create_connection(('127.0.0.1',port),timeout=5)
        stream=sock.makefile('rwb')
        seq=0
        def msg(kind,**fields):
            global seq
            seq+=1
            stream.write(json.dumps({'controller_id':'WK-AUDIO-CI','seq':seq,'type':kind,**fields}).encode()+b'\n');stream.flush()
            assert json.loads(stream.readline())['seq']==seq
        msg('hello')
        def tap(key):
            for press in [True,False]:
                msg('button',key=key,pressed=press,action='down' if press else 'up',duration_ms=150)
                time.sleep(.3)
        time.sleep(1)
        if state['horizon']['paused']: tap('START')
        for _ in range(6):
            prev=states()['horizon']['camera']
            if prev=='cockpit': break
            tap('Y')
            for tick in range(12):
                time.sleep(1)
                if tick%3==0: msg('ping')
                if states()['horizon']['camera']!=prev: break
            if states()['horizon'].get('paused'): tap('START')
    for _ in range(15):
        time.sleep(1)
        if states().get('horizon',{}).get('camera')=='cockpit':break
    assert states()['horizon']['camera']=='cockpit',states()
    if mode=='keyboard':
        (wd/'key').write_text('Wdown')
    else:
        msg('button',key='UP',pressed=True,action='down',duration_ms=0)
    observed=[]
    for tick in range(60):
        time.sleep(1)
        if sock and tick%3==0: msg('ping')
        snap=states().get('horizon',{})
        if not observed or observed[-1].get('unixMs')!=snap.get('unixMs'):
            observed.append(snap)
        audible=[s for s in observed if s.get('camera')=='cockpit' and s.get('audioReady') and not s.get('paused')
                 and s.get('throttle') and s.get('meters',{}).get('engine',{}).get('nonfinite')==0
                 and (s.get('enginePeak') or 0)>.001 and (s.get('songAdvanced') or s.get('musicPeak'))]
        if len(audible)>=6 and audible[-1]['unixMs']-audible[0]['unixMs']>=5500: break
    summary={'sourceRevision':revision,'samples':len(observed),'finiteAudibleSamples':len(audible),
             'invalidSamples':sum(s.get('meters',{}).get('engine',{}).get('nonfinite',0)>0 for s in observed),
             'durationMs':audible[-1]['unixMs']-audible[0]['unixMs'] if audible else 0}
    print('::notice::'+json.dumps(summary),flush=True)
    print('Observed',states(),flush=True)
    (wd/'result.json').write_text(json.dumps(states(),indent=2))
finally:
    print('::notice::'+json.dumps(states(),ensure_ascii=False),flush=True)
    if sock:sock.close()
    p.terminate()
    try:p.wait(8)
    except subprocess.TimeoutExpired:p.kill()
