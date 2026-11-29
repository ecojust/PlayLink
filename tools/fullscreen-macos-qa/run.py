import hashlib,json,os,plistlib,shutil,subprocess,sys,time
from pathlib import Path
app,library,expected=Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3]
wd=Path.cwd()
info=plistlib.loads((app/'Contents/Info.plist').read_bytes())
profile=Path.home()/'Library/Application Support'/info['CFBundleIdentifier']
assert not profile.exists(),'Expected a fresh runner'
catalog=json.loads((library/'web/catalog.json').read_bytes())
game=next(g for g in catalog['games'] if g['id']=='horizon-drive')
sets=[catalog['shared'],game['files']]
rev=hashlib.sha256(json.dumps(sets,separators=(',',':')).encode()).hexdigest()
cache=profile/'game-library'
cache.mkdir(parents=True)
shutil.copyfile(library/'web/catalog.json',cache/'catalog.json')
for f in sets[0]+sets[1]:
    src=library/f['path'];dst=cache/'games/horizon-drive'/rev/f['path']
    assert hashlib.sha256(src.read_bytes()).hexdigest()==f['sha256'],src
    dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src,dst)
local=wd/'local-jewel'
shutil.copytree(library/'web/jewel',local)
shutil.copyfile(local/'android-entry.html',local/'index.html')
(profile/'local-games.json').write_text(json.dumps([{'id':'test-local-jewel','title':'钻石方块','cover':'thumb.png','directory':str(local.resolve())}]))
env=dict(os.environ,PURETV_FULLSCREEN_QA=str(wd),DYLD_INSERT_LIBRARIES=str(wd/'probe.dylib'))
log=(wd/'app.log').open('w')
proc=subprocess.Popen([app/'Contents/MacOS'/info['CFBundleExecutable'],'-AppleLanguages','(zh-Hans)'],env=env,stdout=log,stderr=log)
result={'appVersion':info['CFBundleShortVersionString'],'expectation':expected,'states':{}}
def states():
    try:return json.loads((wd/'state.json').read_bytes())
    except (OSError,ValueError): return {}
def until(label,pred,seconds=40):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        state=states()
        if proc.poll() is not None: raise RuntimeError('Manager process exited')
        if state and pred(state,state['page']): return state
        time.sleep(.25)
    raise RuntimeError(label+' timed out '+json.dumps(states(),ensure_ascii=False))
def cmd(op,**kwargs):
    f=wd/'command.json'
    for _ in range(45):
        if not f.exists():break
        time.sleep(.12)
    assert not f.exists(),'Probe did not consume command'
    t=f.with_suffix('.tmp');t.write_text(json.dumps(dict(op=op,**kwargs)));t.rename(f)
def click(sel):
    cmd('js',js='document.querySelector('+json.dumps(sel)+')?.click()')
def shot(label):
    state=states();result['states'][label]=state
    (wd/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
    cmd('snapshot',name=label)
    subprocess.run(['screencapture','-x','-o','-l',str(state['window']),str(wd/(label+'-window.png'))],timeout=12,check=False)
def checkRound(source,prior):
    click('[data-play-game="horizon-drive"]' if source=='online' else '[data-play-local]')
    until('entered '+source,lambda s,p:s['nativeFullscreen'] and p['dialog'] and p['frame'] and p.get('child',{} ) and p['child']['ready'],110)
    state=states();w,h=state['page']['viewport'];cmd('move',x=w*.6,y=h*.7)
    time.sleep(5);shot(source+'-idle')
    p=states()['page']
    if expected=='baseline':assert p['frame']['y']>20,(source,p['frame'])
    else:
        assert p['nativeClass'] and p['readyClass'] and p['toolbar']['b']<=1,p
        assert abs(p['frame']['y'])<=1.5 and abs(p['frame']['b']-h)<=2,p
        assert p['innerTop']['tag']=='IFRAME',p
        # Recover controls at the Manager's top edge; probe is positional for both input modes.
        candidates=[b for b in p['reveal'] if 'data-close-game' not in b['html'] and b['rect']['w']>0 and b['rect']['h']>0]
        if candidates:
            rect=candidates[0]['rect']
            x=max(2,min(w-2,rect['x']+rect['w']/2));y=max(1,min(5,rect['y']+rect['h']/2))
        else:x,y=w/2,1
        cmd('move',x=x,y=y)
        until('toolbar revealed',lambda s,p:p['exit'] and p['exit']['pointer']!='none' and p['exit']['b']>8 and p['exit']['visibility']!='hidden',12)
        cmd('move',x=w*.35,y=24)
        time.sleep(1.4)
        shot(source+'-revealed')
    # Exercise the actual return button, and require it be available for pointer hit testing.
    visible=until('exit control hit test',lambda s,p:p['exitHit'])
    e=visible['page']['exit']
    cmd('click',x=e['x']+e['w']/2,y=e['y']+e['h']/2)
    until('return to '+source,lambda s,p:not p['dialog'] and p['activeSource']==source and s['nativeFullscreen']==prior,20)
    time.sleep(1);shot(source+'-returned')
try:
    until('Manager main frame ready',lambda s,p:p['gamesNav'],60)
    cmd('front');click('[data-page="games"]')
    until('Chinese online game library',lambda s,p:p['online'] and p['lang']=='zh-CN',55)
    time.sleep(4);shot('online-library')
    if expected=='reentry':
        from reentry import run_reentry
        run_reentry(cmd,until,states,shot,wd,rev,result,game)
        result['passed']=True
        sys.exit(0)
    checkRound('online',False)
    cmd('fullscreen');until('user entered native fullscreen',lambda s,p:s['nativeFullscreen'] and not p['dialog'])
    time.sleep(1);click('[data-game-source="local"]')
    until('local registry entry',lambda s,p:p['local'] and p['activeSource']=='local')
    shot('local-library');checkRound('local',True)
    result['passed']=True
finally:
    result['final']=states()
    (wd/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
    proc.terminate()
    try:proc.wait(5)
    except subprocess.TimeoutExpired:proc.kill()
    log.close()
