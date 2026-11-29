import hashlib
import io
import json
import math
import re
import subprocess
import threading
import time
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageStat

def run_reentry(cmd, until, states, shot, wd, revision, result, game):
    seq = wd/'sequence'
    seq.mkdir(exist_ok=True)
    result['reentry'] = []
    result['catalogRevision'] = revision
    epochs = set()
    def write():
        (wd/'result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2))

    def capture(name, state, stop, frames, started):
        n = 0
        measured_asset=False
        while not stop.is_set() and time.monotonic()-started < 115:
            arrival = time.monotonic()-started
            cadence=.14
            f = seq/f'{name}-{n:03}.jpg'
            try:
                subprocess.run(['screencapture','-x','-o','-l',str(state['window']),'-t','jpg',str(f)],
                       timeout=5,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
                with Image.open(f) as raw:
                    w,h = raw.size
                    sample=raw.convert('RGB').resize((192,128))
                    crop=sample.crop((18,22,174,110))
                    stat=ImageStat.Stat(crop)
                    info=states() or {}
                    child=(info.get('page',{}).get('child') or {})
                    pg=info.get('page',{})
                    status=(pg.get('paints') or [{}])[-1]
                    if arrival>5 and status.get('waiting') and not child.get('ready'):
                        cadence=.5
                    if arrival>30 and not measured_asset and child.get('url') and not child.get('ready'):
                        measured_asset=True
                        checktime=time.monotonic()
                        try:
                            with urllib.request.urlopen(urllib.parse.urljoin(child['url'],'horizon-drive.js'),timeout=8) as resp:
                                payload=resp.read()
                            receipt={'bytes':len(payload),'hash':hashlib.sha256(payload).hexdigest(),'duration':time.monotonic()-checktime}
                        except Exception as error: receipt={'error':str(error)}
                        processes=subprocess.run(['ps','-axo','pid,pcpu,rss,command'],capture_output=True,text=True,timeout=4)
                        (seq/(name+'-pending.json')).write_text(json.dumps({'t':arrival,'localFetch':receipt,'child':child,
                           'processes':[line[:230] for line in processes.stdout.splitlines() if 'WebKit' in line or 'Manager.app' in line][:25]}))

                    rendering='渲染' in (status.get('loadingText','')+status.get('status','')+pg.get('status',''))
                    if name=='windowed-first' and rendering and status.get('waiting') and not (seq/'track-loading.jpg').exists():
                        raw.convert('RGB').save(seq/'track-loading.jpg',quality=90)
                    frames.append({'t':round(arrival,2),'duration':round(time.monotonic()-started-arrival,2),
                        'file':f.name,'windowPixels':[w,h], 'nativeFullscreen':info.get('nativeFullscreen'),
                        'windowFrame':info.get('windowFrame'),'frontApp':info.get('frontApp'),'windowKey':info.get('key'),'viewport':info.get('page',{}).get('viewport'),
                        'state':child.get('state'), 'gameFrame':child.get('frame'),'hostCover':status.get('waiting'),'hostStatus':status.get('status'),
                        'mean':[round(v,1) for v in stat.mean],'std':[round(v,1) for v in stat.stddev]})
                    sample.save(f, quality=88)
                n+=1
            except (OSError, subprocess.SubprocessError):
                pass
            stop.wait(max(0,cadence-(time.monotonic()-started-arrival)))
    def sheet(name, frames):
        if not frames: return
        count=min(len(frames),72)
        # Dense sampling across startup, then keep a visible sample of the road.
        focus=[f for f in frames if f['t']<=8]
        chosen=focus if len(focus)<=count-6 else [focus[round(i*(len(focus)-1)/(count-7))] for i in range(count-6)]
        tail=[f for f in frames if f['t']>8]
        if tail:chosen += [tail[round(i*(len(tail)-1)/5)] for i in range(6)]
        board=Image.new('RGB',(6*192,math.ceil(len(chosen)/6)*148),'#232323')
        pen=ImageDraw.Draw(board)
        for i,f in enumerate(chosen):
            img=Image.open(seq/f['file']);x=(i%6)*192;y=(i//6)*148;board.paste(img,(x,y))
            pen.text((x+4,y+129),f"{f['t']:.2f}s  {f['windowPixels']}  F{f['gameFrame']}",fill='white')
        board.save(seq/(name+'-contact.jpg'),quality=86)
        milestones=[('First sample',frames[0])]
        checks=[('First dark view',lambda f: max(f['mean'])<23 and max(f['std'])<15),
                ('Rendering status',lambda f:'渲染' in (f.get('hostStatus') or '')),
                ('First visible game',lambda f:(f.get('gameFrame') or 0)>0 and not f.get('hostCover') and max(f['std'])>25),
                ('Settled road',lambda f:(f.get('gameFrame') or 0)>8 and max(f['std'])>25)]
        for label,predicate in checks:
            match=next((f for f in frames if predicate(f)),None)
            if match:milestones.append((label,match))
        milestones.append(('Final sample',frames[-1]))
        stripe=Image.new('RGB',(3*256,math.ceil(len(milestones)/3)*201),'#25272a')
        pen=ImageDraw.Draw(stripe)
        for i,(label,f) in enumerate(milestones):
            img=Image.open(seq/f['file']).resize((256,170));x=i%3*256;y=i//3*201;stripe.paste(img,(x,y))
            pen.text((x+5,y+175),f"{label}   {f['t']:.2f}s",fill='white')
        stripe.save(seq/(name+'-milestones.jpg'),quality=90)
    def foreground(label):
        if states().get('key') and states().get('appActive'):return
        cmd('front')
        until(label+' foreground window',lambda s,p:s['key'] and s['appActive'],12)
        time.sleep(.3)
    def delivered(attribute, since):
        return any(e['type']=='click' and e['wall']>=since and attribute in (e.get('button') or '')
                   for e in states()['page']['pointerEvents'])
    source_file=next(a for a in game['files'] if a['path'].endswith('/horizon-drive.js'))
    for name, prior, change in [('windowed-first', False, False),('windowed-reentry-toggle',False,True),
                                 ('already-fullscreen',True,False),('windowed-return',False,False)]:
        before=until(name+' library',lambda s,p:not p['dialog'] and p['card'] and p['online'])
        if before['nativeFullscreen']!=prior:
            cmd('fullscreen')
            before=until(name+' library window state',lambda s,p:s['nativeFullscreen']==prior)
            time.sleep(1.2)
        cmd("js",js='document.querySelector(\'[data-play-game="horizon-drive"]\')?.scrollIntoView({block:"center",behavior:"instant"})')
        before=until(name+' card visible',lambda s,p:p['card'] and p['card']['y']>=-3 and
                0<p['card']['y']+min(p['card']['h']*.3,70)<p['viewport'][1])
        time.sleep(.3)
        before=states()
        frames=[];start=time.monotonic();stop=threading.Event()
        t=threading.Thread(target=capture,args=(name,before,stop,frames,start),daemon=True);t.start()
        pocket={'name':name,'before':before['windowFrame'],'initialFullscreen':prior,'frames':frames}
        result['reentry'].append(pocket)
        try:
            foreground(name+' library')
            open_requested=time.time()*1000
            b=before['page']['card'];cmd('systemClick',x=b['x']+min(b['w']*.3,90),y=b['y']+min(b['h']*.3,70))
            try:
                until(name+' card activated',lambda s,p:p['dialog'],5)
                pocket['openMethod']='native pointer'
            except RuntimeError:
                if delivered('data-play-game',open_requested):raise
                cmd('js',js="document.querySelector('[data-play-game=horizon-drive]').click()")
                pocket['openMethod']='DOM button after no native click delivery'
            active=until(name+' fresh road',lambda s,p:p['dialog'] and p.get('child') and
                  p['child'].get('frame',0)>8 and p['child']['epoch'] not in epochs,240)
            child=active['page']['child'];epochs.add(child['epoch'])
            with urllib.request.urlopen(urllib.parse.urljoin(child['url'],'horizon-drive.js'),timeout=15) as resp:
                actual=hashlib.sha256(resp.read()).hexdigest()
            pocket['servedGameSHA']=actual
            assert actual==source_file['sha256'],(actual,source_file)
            loaded_hashes={}
            for filename in child.get('resources',[]):
                asset=next(a for a in game['files'] if a['path'].endswith('/'+filename))
                with urllib.request.urlopen(urllib.parse.urljoin(child['url'],filename),timeout=15) as resp:
                    digest=hashlib.sha256(resp.read()).hexdigest()
                assert digest==asset['sha256'],(filename,digest,asset)
                loaded_hashes[filename]=digest
            pocket['servedModuleSHA256']=loaded_hashes
            if active['page'].get('toggle'):assert 'manager-bridge.js' in loaded_hashes,loaded_hashes
            pocket['playingFullscreen']=active['nativeFullscreen']
            if active['page'].get('toggle'):
                assert active['nativeFullscreen']==prior,(name,prior,active['nativeFullscreen'])
            settled=until(name+' loading complete',lambda s,p:p.get('child') and
                not p['child']['state']['load'] and p['child'].get('frame',0)>15,65)
            w,h=settled['page']['viewport']; cmd('move',x=w*.6,y=h*.75)
            time.sleep(.9)
            if change:
                native=states()['nativeFullscreen']
                foreground(name+' manual mode switch')
                toggle=states()['page'].get('toggle')
                toggle_requested=time.time()*1000
                if toggle:
                    cmd('move',x=w/2,y=2)
                    toggle=until(name+' manual fullscreen button',lambda s,p:p['toggle']['b']>10)['page']['toggle']
                    cmd('systemClick',x=toggle['x']+toggle['w']/2,y=toggle['y']+toggle['h']/2)
                else: cmd('fullscreen')
                try:
                    post=until(name+' user changed fullscreen',lambda s,p:s['nativeFullscreen']!=native,8)
                    pocket['manualMethod']='native pointer' if toggle else 'AppKit'
                except RuntimeError:
                    if not toggle or delivered('data-toggle-game-fullscreen',toggle_requested):raise
                    cmd('js',js="document.querySelector('[data-toggle-game-fullscreen]').click()")
                    post=until(name+' fullscreen control activation',lambda s,p:s['nativeFullscreen']!=native,12)
                    pocket['manualMethod']='DOM button after no native click delivery'
                time.sleep(1.4)
                toggled=until(name+' game after manual toggle',lambda s,p:p.get('child') and p['child']['frame']>settled['page']['child']['frame'])
                pocket['manuallyToggledFullscreen']=toggled['nativeFullscreen']
                pocket['manualFrame']=toggled['windowFrame']
                w,h=toggled['page']['viewport']
            if name=='already-fullscreen' and active['page'].get('toggle'):
                external=[]
                for target in (False,True):
                    requested=time.time()*1000
                    note='NSWindowDidEnterFullScreenNotification' if target else 'NSWindowDidExitFullScreenNotification'
                    cmd('fullscreen')
                    until(name+' AppKit mode switch',lambda s,p:s['nativeFullscreen']==target)
                    synchronized=until(name+' Manager recognizes AppKit mode',lambda s,p:
                        s['nativeFullscreen']==target and p['nativeClass']==target and
                        p['fullscreenQueries'] and p['fullscreenQueries'][-1].get('tauri')==target,8)
                    transitioned=until(name+' completed AppKit animation',lambda s,p:any(
                        n['type']==note and n['wall']>=requested for n in s['nativeEvents']),16)
                    frame_before=transitioned['page']['child']['frame']
                    synchronized=until(name+' resumed visible game rendering',lambda s,p:
                        s['nativeFullscreen']==target and p['nativeClass']==target and p.get('child') and
                        not p['child']['state']['hidden'] and p['child']['frame']>=frame_before+3 and
                        p['child']['state']['size']==[round(p['frame']['w']),round(p['frame']['h'])],22)
                    external.append({'actual':synchronized['nativeFullscreen'],'attribute':synchronized['page']['nativeClass'],
                        'tauri':next(z.get('tauri') for z in reversed(synchronized['page']['fullscreenQueries']) if 'tauri' in z),
                        'rect':synchronized['windowFrame'],'frameBefore':frame_before,'resumedFrame':synchronized['page']['child']['frame'],'child':synchronized['page']['child']['state']})
                pocket['externalToggles']=external
            pocket['timeline']=states()['page']['child']['timeline']
            p=states()['page']
            pocket['frameCount']=p['child']['frame']
            pocket['hostPaints']=p.get('paints',[])
            pocket['bridgeEvents']=p.get('events',[])
            pocket['tauriFullscreenQueries']=p.get('fullscreenQueries',[])
            pocket['nativeEvents']=states().get('nativeEvents',[])
            if p.get('toggle'):
                assert any(event['type']=='puretv:game-first-frame' for event in p['events']),p['events']
                first=next(e['t'] for e in p['events'] if e['type']=='puretv:game-first-frame')
                assert not any(evt['t']<first and evt['iframeVisible']=='visible' and not evt['waiting']
                               for evt in p['paints']), p['paints']
            shot(name+'-road')
        finally:
            stop.set();t.join(timeout=8)
            pending=seq/(name+'-pending.json')
            if pending.exists():pocket['coldStartup']=json.loads(pending.read_text())
            sheet(name,frames)
            write()
        foreground(name+' controls')
        w,h=states()['page']['viewport']
        cmd('move',x=w/2,y=2)
        try:
            exit_state=until(name+' exit by hover',lambda s,p:p['exitHit'],3)
            pocket['revealMethod']='pointer'
        except RuntimeError:
            handle=next((b['rect'] for b in states()['page']['reveal']
                    if b['aria'] and '显示' in b['aria'] and b['rect']['h']>0), None)
            if handle:cmd('click',x=handle['x']+handle['w']/2,y=handle['y']+min(5,handle['h']/2))
            try:
                exit_state=until(name+' exit by handle click',lambda s,p:p['exitHit'],3)
                pocket['revealMethod']='handle click'
            except RuntimeError:
                # Retain the failing baseline in the report and recover focus to collect later trials.
                if states()['page'].get('toggle'): raise
                cmd('js',js="document.querySelector('[data-reveal-game-controls]')?.click()")
                exit_state=until(name+' recover baseline toolbar',lambda s,p:p['exitHit'],8)
                pocket['revealMethod']='baseline recovery using accessible handle'
        e=exit_state['page']['exit']
        cmd('move',x=e['x']+e['w']/2,y=e['y']+e['h']/2)
        time.sleep(.25)
        close_requested=time.time()*1000
        cmd('systemClick',x=e['x']+e['w']/2,y=e['y']+e['h']/2)
        try:
            returned=until(name+' returned to library',lambda s,p:not p['dialog'] and p['online'],6)
            pocket['returnMethod']='native pointer'
        except RuntimeError:
            if delivered('data-close-game',close_requested): raise
            cmd('escape')
            try:
                returned=until(name+' legacy Escape',lambda s,p:not p['dialog'] and p['online'],4)
                pocket['returnMethod']='native Escape'
            except RuntimeError:
                cmd('js',js="document.querySelector('[data-close-game]')?.click()")
                returned=until(name+' legacy return recovery',lambda s,p:not p['dialog'] and p['online'],12)
                pocket['returnMethod']='DOM button after no native click delivery'
        time.sleep(1.6)
        returned=states()
        pocket.update(returnedFullscreen=returned['nativeFullscreen'],returnedFrame=returned['windowFrame'],returnedToLibrary=True)
        if p.get('toggle'):
            assert returned['nativeFullscreen']==prior,(name,prior,returned['nativeFullscreen'])
        write()
    print('REENTRY',[(r['name'],len(r['frames']),r['before'],r['playingFullscreen'],r['returnedFrame']) for r in result['reentry']])
