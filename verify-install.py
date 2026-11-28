"""Per-install handling for a disposable TV QA runner; uses the dialog observation
approach in reference/joystick-games/qa/android/install_confirmation.py."""
import hashlib
import json
from pathlib import Path
import re
import subprocess as sp
import time
import xml.etree.ElementTree as ET

APK=Path('horizon-drive-puretv.apk')
SHA='f03f42fcb72436b245760f33e7d98f68b21d47cb614a861c36ce62a2b9a1ee54'
CERT='536338676007c0f6c27ca0ee570a67116fa0164cd0e57c0c26b7abc2e5604a91'
PKG='com.puretv.g546dcb567a'
LABEL='Horizon Drive'
ACTIVITY='com.android.vending/com.google.android.finsky.protectdialogs.activity.PlayProtectDialogsActivity'
REASON="This app was built for an older version of Android and doesn't include the latest privacy protections."
ADB=['adb','-s','emulator-5554']
actions=[]
def adb(*args, timeout=16):
    return sp.check_output(ADB+list(args),timeout=timeout)
def shelf(*args):
    return adb('shell',*args).decode(errors='replace').strip()
def focused():
    text=shelf('dumpsys','activity','activities')
    return any(ACTIVITY in line for line in text.splitlines() if 'topResumedActivity=' in line)
def hierarchy(prefix):
    assert focused(), 'Unexpected foreground activity'
    adb('shell','uiautomator','dump','/sdcard/horizon-install-verify.xml')
    data=adb('shell','cat','/sdcard/horizon-install-verify.xml')
    Path(prefix+'.xml').write_bytes(data)
    Path(prefix+'.png').write_bytes(adb('exec-out','screencap','-p'))
    root=ET.fromstring(data)
    return root,[n for n in root.iter('node') if n.get('package')=='com.android.vending']
def labels(node):
    return [node.get('text','').strip(), node.get('content-desc','').strip()]
def matches(nodes,label):
    return [n for n in nodes if label.casefold() in [a.casefold() for a in labels(n)]]
def bounds(node):
    v=re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]',node.get('bounds',''))
    assert v,'Invalid control bounds'
    a,b,c,d=map(int,v.groups()); assert 0<=a<c<=768 and 0<=b<d<=432,'Control not visible'
    return a,b,c,d
def tap(root,nodes,label):
    targets=matches(nodes,label);assert len(targets)==1, 'Required action not unique: '+label
    node=targets[0];parents={c:p for p in root.iter() for c in p}
    while node.get('clickable')!='true':
        node=parents[node]
    assert node.get('enabled')=='true' and node.get('package')=='com.android.vending'
    x1,y1,x2,y2=bounds(node);assert (x2-x1)*(y2-y1)<768*432//2
    assert focused() and shelf('sha256sum','/data/local/tmp/horizon.apk').split()[0]==SHA
    adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));actions.append(label)

import os
sdk=Path(os.environ['ANDROID_HOME'])/'build-tools/34.0.0'
assert hashlib.sha256(APK.read_bytes()).hexdigest()==SHA and APK.stat().st_size==1646856
assert ('Signer #1 certificate SHA-256 digest: '+CERT) in sp.check_output([sdk/'apksigner','verify','--print-certs',APK]).decode()
assert ("package: name='"+PKG+"'") in sp.check_output([sdk/'aapt','dump','badging',APK]).decode()
assert shelf('sha256sum','/data/local/tmp/horizon.apk').split()[0]==SHA
proc=sp.Popen(ADB+['shell','pm','install','-r','/data/local/tmp/horizon.apk'],stdout=sp.PIPE,stderr=sp.STDOUT)
try:
    deadline=time.monotonic()+155
    while proc.poll() is None and time.monotonic()<deadline:
        if focused():
            root,nodes=hierarchy('install-' + ('expanded' if actions else 'notice'))
            if not actions:
                for word in ('Google Play Protect','Unsafe app blocked',LABEL,REASON):
                    assert matches(nodes,word),'Unexpected notice; missing '+word
                tap(root,nodes,'More details')
            elif actions==['More details']:
                if not matches(nodes,'Install anyway'):
                    for i in range(2):
                        scroll=[n for n in nodes if n.get('scrollable')=='true']
                        if len(scroll)!=1:break
                        x1,y1,x2,y2=bounds(scroll[0]);x=str((x1+x2)//2)
                        adb('shell','input','swipe',x,str(y2-8),x,str(y1+8),'350');time.sleep(.8)
                        root,nodes=hierarchy('install-scroll-'+str(i))
                        if matches(nodes,'Install anyway'):break
                tap(root,nodes,'Install anyway')
            else:
                time.sleep(1)
        time.sleep(2)
    out=proc.communicate(timeout=10)[0].decode(errors='replace')
    Path('install.txt').write_text(out)
    print(out)
    assert proc.returncode==0 and 'Success' in out,'Install failed'
    apk_path=shelf('pm','path',PKG).removeprefix('package:')
    assert apk_path.startswith('/data/app/') and apk_path.endswith('/base.apk')
    assert shelf('sha256sum',apk_path).split()[0]==SHA, 'Installed bytes differ'
    Path('install-confirmation.json').write_text(json.dumps({'apkSha256':SHA,'package':PKG,'promptActions':actions,'installedBytesVerified':True,'verifierSettingsChanged':False},indent=2))
finally:
    if proc.poll() is None:proc.kill();proc.wait()
