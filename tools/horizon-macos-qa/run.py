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
native_file=wd/'state.json'
def native():
    try:return json.loads(native_file.read_bytes())
    except (ValueError,OSError):return {}
def cmd(op,**fields):
    target=wd/'command.json'
    for _ in range(100):
        if not target.exists():break
        time.sleep(.05)
    assert not target.exists()
    temp=target.with_suffix('.tmp');temp.write_text(json.dumps(dict(op=op,**fields)));temp.replace(target)
def until(label,fn,seconds=18):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        if p.poll() is not None:raise RuntimeError('Manager exited')
        value=fn()
        if value:return value
        time.sleep(.2)
    print('::error title=Native observer timeout::'+json.dumps(dict(label=label,native=native(),game=game())),flush=True)
    raise RuntimeError(label+' timed out')
def shell():return native().get('page',{})
def game():return states().get('horizon',{})
def foreground(label):
    def front():
        state=native()
        return state.get('key') and state.get('appActive') and state.get('frontPid')==p.pid
    if not front():
        print('::notice title=Restoring foreground '+label+'::'+json.dumps(native()),flush=True)
    for _ in range(4):
        if front():break
        cmd('front');time.sleep(.8)
    until(label+' active key window',front,8)
    until(label+' tauri focus',lambda:shell().get('tauriFocused') is True,8)
def click(key,selector):
    until(key+' exists',lambda:shell().get(key),60)
    cmd('js',js="document.querySelector("+json.dumps(selector)+")?.scrollIntoView({block:'center',inline:'nearest'})")
    until(key,lambda:shell().get(key,{} ) and shell()[key]['hit'])
    item=shell()[key];cmd('click',x=item['x'],y=item['y'])
seq=0
stream=None
def msg(kind,**fields):
    global seq
    seq+=1
    stream.write(json.dumps({'controller_id':'WK-AUDIO-CI','seq':seq,'type':kind,**fields}).encode()+b'\n');stream.flush()
    assert json.loads(stream.readline())['seq']==seq
def button(key,pressed):
    msg('button',key=key,pressed=pressed,action='down' if pressed else 'up',duration_ms=150)
def tap(key):
    button(key,True);time.sleep(.35);button(key,False);time.sleep(.65)
def stamp(): return time.time_ns()//1000000
def observe(label,seconds):
    start=stamp()
    end=time.monotonic()+seconds
    records=[]
    while time.monotonic()<end:
        if not records or records[-1].get('unixMs')!=game().get('unixMs'):
            records.append(game())
        if stream:msg('ping')
        time.sleep(.7)
    intervals.append(dict(label=label,start=start,end=stamp(),pid=p.pid,doc=game().get('documentId'),full=native().get('nativeFullscreen'),native=native(),active=game().get('hostActive'),activity=game().get('activity'),samples=len(records),focus=[s.get('focused') for s in records],paused=[s.get('paused') for s in records],camera=[s.get('camera') for s in records],engine=[round(s.get('enginePeak') or 0,5) for s in records],throttle=[s.get('throttle') for s in records],songAdvanced=[s.get('songAdvanced') for s in records],nonfinite=[s.get('meters',{}).get('engine',{}).get('nonfinite') for s in records]))
    print('::notice title='+label+'::'+json.dumps(intervals[-1]),flush=True)
intervals=[]
rapid_taps={}
scenes=[]
seen=set()
try:
    until('shell',lambda:shell().get('nav'),90)
    foreground('library')
    cmd('js',js='document.querySelector(\'[data-page="games"]\').click()')
    for n in range(1,4):
        foreground(str(n)+' library')
        if n==3 and not native()['nativeFullscreen']:
            cmd('fullscreen');until('fullscreen before third entry',lambda:native()['nativeFullscreen']);time.sleep(1.2)
        click('card','[data-play-game="horizon-drive"]')
        for _ in range(20):
            if shell().get('dialog'):break
            time.sleep(.2)
        if not shell().get('dialog'):
            print('::warning title=Native card click missed::'+json.dumps(native()),flush=True)
            cmd('js',js="document.querySelector('[data-play-game=\"horizon-drive\"]').click()")
        until('player opened',lambda:shell().get('dialog'))
        foreground(str(n)+' player open')
        def started():
            if not native().get('key') or not native().get('appActive'):
                foreground(str(n)+' during game initialization')
            return game().get('ready') and game().get('documentId') not in seen
        until('new game document',started,120)
        seen.add(game()['documentId']);time.sleep(2.4)
        if info['CFBundleShortVersionString']=='0.10.5':
            def first_frame():
                if not native().get('key') or not native().get('appActive'):
                    foreground(str(n)+' during scene startup')
                return shell().get('start',{}).get('puretv:game-first-frame') and shell().get('playerReady')
            until('first visible game frame',first_frame,120)
        scene=dict(round=n,doc=game()['documentId'],shell=shell().get('start'),scene=game().get('scene'),native=native())
        scenes.append(scene)
        print('::notice title=Scene ready '+str(n)+'::'+json.dumps({'shell':scene['shell'],'canvas':(scene['scene'] or {}).get('canvas'),'nativeActive':native()['appActive']}),flush=True)
        foreground(str(n)+' before pad')
        time.sleep(1)
        until('TCP status',lambda:re.search(r'(?:TCP\s+|:)(\d+)\b',shell()['status']),50)
        port=int(re.search(r'(?:TCP\s+|:)(\d+)\b',shell()['status']).group(1))
        sock=socket.create_connection(('127.0.0.1',port),timeout=5);stream=sock.makefile('rwb')
        seq=0
        msg('hello')

        print('::notice title=entry-'+str(n)+'::'+json.dumps({'native':native(),'game':game()},ensure_ascii=False),flush=True)
        if game()['paused']:
            tap('START');time.sleep(1.4)
        if game().get('camera')=='cockpit':tap('Y')
        button('UP',True);observe(f'{n}-motor',8);button('UP',False)
        for _ in range(7):
            previous=game()['camera']
            if previous=='cockpit':break
            tap('Y')
            for _ in range(12):
                time.sleep(.5);msg('ping')
                if game()['camera']!=previous:break
        button('UP',True);observe(f'{n}-cockpit',9);button('UP',False)
        if n==2:
            was=native()['nativeFullscreen'];cmd('fullscreen')
            until('toggled fullscreen',lambda:native()['nativeFullscreen']!=was)
            time.sleep(2.0)
            foreground(str(n)+' fullscreen transition')
            time.sleep(1)
            # Do not focus, click into the game or resume missed events inside the iframe.
            button('UP',True);observe(f'{n}-toggled',8);button('UP',False)
        if n==3:
            modes=['chase','far','hood','cockpit','cinematic','orbit']
            start=game()['camera'];expect=modes[(modes.index(start)+2)%len(modes)]
            for _ in range(2):
                button('Y',True);time.sleep(.035);button('Y',False);time.sleep(.055)
            for _ in range(24):
                if game()['camera']==expect:break
                time.sleep(.35);msg('ping')
            rapid_taps=dict(start=start,expected=expect,observed=game()['camera'],received=game()['controls'])
            rapid_taps['passed']=rapid_taps['observed']==expect
            print('::notice title=Consecutive TCP camera taps::'+json.dumps(rapid_taps),flush=True)
        # Touch the Manager's real native window edge only when returning to its library.
        if not (shell().get('exit') or {}).get('hit'):
            cmd('move',x=shell()['width']/2,y=2)
        time.sleep(.8)
        if not (shell().get('exit') or {}).get('hit') and (shell().get('edge') or {}).get('hit'):
            edge=shell()['edge'];cmd('click',x=edge['x'],y=edge['y'])
        for _ in range(12):
            if (shell().get('exit') or {}).get('hit'):break
            time.sleep(.25)
        if (shell().get('exit') or {}).get('hit'):
            item=shell()['exit'];cmd('click',x=item['x'],y=item['y'])
        else:
            # Record the inaccessible native toolbar before invoking its ordinary action.
            # The capture for this game has ended. Continue collecting the third launch.
            print('::warning title=Library return control::'+json.dumps(native()),flush=True)
            cmd('js',js="document.querySelector('[data-close-game]').click()")
        time.sleep(.8)
        if shell().get('dialog'):
            cmd('js',js="document.querySelector('[data-close-game]').click()")
        until('game closed',lambda:not shell()['dialog'])
        stream.close();sock.close();stream=None
        observe(f'{n}-closed',3)
    (wd/'result.json').write_text(json.dumps(dict(appVersion=info['CFBundleShortVersionString'],revision=revision,rapidTcpCamera=rapid_taps,sceneStartup=scenes,intervals=intervals),indent=2))
finally:
    (wd/'intervals.json').write_text(json.dumps(intervals))
    if stream:stream.close();sock.close()
    p.terminate()
    try:p.wait(8)
    except subprocess.TimeoutExpired:p.kill()
