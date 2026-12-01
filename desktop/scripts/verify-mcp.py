#!/usr/bin/env python3
"""Exercise the built GUI's independent game and device stdio MCP services.

Linux CI runs this inside Xvfb. No real TV, network downloads, or user data.
"""
import argparse
import ctypes
import hashlib
import http.client
import io
import json
import os
from pathlib import Path
import queue
import select
import shutil
import subprocess
import tempfile
import threading
import time
from urllib.parse import urlsplit
import zipfile

SMOKE_LOGO = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><path fill="#F4BB48" d="M16 16h32v32H16z"/></svg>'

GAME_TOOLS = {
    'register_local_game', 'list_local_games', 'open_local_game',
    'get_gamepad_protocol', 'get_gamepad_state', 'test_gamepad_button',
}
DEVICE_TOOLS = {
    'close_manager', 'get_local_network', 'get_interface_preferences', 'set_interface_preferences',
    'refresh_system_info', 'get_launcher_covers', 'set_launcher_cover', 'choose_launcher_json',
    'get_launcher_backgrounds', 'get_launcher_layout', 'apply_launcher_layout', 'reset_launcher_layout',
    'get_state', 'get_status', 'set_adb_path', 'connect', 'disconnect', 'scan', 'set_enabled',
    'uninstall', 'restore', 'install', 'get_market_catalog', 'download_market_item',
    'install_market_item', 'set_home', 'restore_home', 'clear_history', 'cancel', 'platform_tools_info',
    'install_platform_tools', 'choose_apks', 'choose_adb', 'open_resource',
}

FAKE_ADB = r'''#!/usr/bin/env python3
import json, os, sys, time, base64, re
from pathlib import Path
root=Path(os.environ['PLAYLINK_FAKE_ROOT'])
with (root/'adb-calls.jsonl').open('a') as calls:calls.write(json.dumps(sys.argv[1:])+'\n')
p=root/'tv.json';tv=json.loads(p.read_text());args=sys.argv[1:]
def save():
 temp=p.with_suffix('.tmp');temp.write_text(json.dumps(tv));os.replace(temp,p)
if args[0]=='version':print('Android Debug Bridge version 1.0.41')
elif args[0]=='kill-server':print('')
elif args[0]=='devices':print('List of devices attached\n192.168.1.50:5555\tdevice model:TestTV')
elif args[0]=='pair':
 assert sys.stdin.read().strip()=='123456';print('Successfully paired to 192.168.1.50:33111')
elif args[0] in ['connect','disconnect']:print('connected' if args[0]=='connect' else 'disconnected')
elif args[:2]==['-s','192.168.1.50:5555']:
 if args[2]=='exec-out':sys.stdout.buffer.write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZCksAAAAASUVORK5CYII='))
 elif args[2]=='pull':Path(args[-1]).write_bytes(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZCksAAAAASUVORK5CYII='));print('pulled')
 elif args[2]=='install':
  if (root/'fail-market-install').exists():print('Failure [INSTALL_FAILED_INSUFFICIENT_STORAGE]');sys.exit(1)
  tv['installed'].append('com.imported.app');save();print('Success')
 else:
  a=args[3:]
  if a[0]=='am':print('Starting HOME' if a[1]=='start' else '0')
  elif a[0] in ['screencap','rm']:print('')
  elif a[0]=='content':
   method=a[a.index('--method')+1];uri=a[a.index('--uri')+1]
   defaults={'content://com.ecojust.puretv.layout':'default-layout.json','content://com.ecojust.novatv.layout':'nova-layout.json','content://com.example.launcher.layout':'third-party-layout.json'}
   if uri not in defaults:print('No content provider');sys.exit(1)
   layouts=tv.setdefault('layouts',{})
   if method=='apply':layouts[uri]=json.loads(base64.b64decode(a[a.index('--arg')+1]));save()
   elif method=='reset':layouts.pop(uri,None);save()
   else:assert method=='status',method
   default=json.loads((root/defaults[uri]).read_text())
   result={'supported':True,'version':5,'custom':uri in layouts,'layout':layouts.get(uri,default),'systemBasis':{'screen':default['screen'],'home':default['home']['system'],'apps':default['apps']['system']},'apps':[{'packageName':'com.ecojust.puretv','label':'PlayLink'}]}
   print('Bundle[{result='+base64.b64encode(json.dumps(result).encode()).decode()+'}]')
  elif a[0]=='cat':print('MemTotal: 4096 kB\nMemAvailable: 1024 kB' if a[1]=='/proc/meminfo' else '3600.25 20.0')
  elif a[0]=='df':print('Filesystem 1K-blocks Used Available Use% Mounted on\n/dev/data 4096 1024 3072 25% /data')
  elif a[0]=='wm':print('Physical size: 1920x1080')
  elif a[0]=='getprop' and len(a)==1:print('[ro.product.manufacturer]: [Test Maker]\n[ro.build.version.sdk]: [33]\n[ro.product.cpu.abi]: [arm64-v8a]')
  elif a[0]=='getprop':
   if (root/'slow').exists():time.sleep(3)
   print('MCP Test TV' if a[1]=='ro.product.model' else '13')
  elif a[0]=='dumpsys':print('Packages:\n  User 0: installed=true hidden=false enabled=0')
  elif a[0]=='sh':
   script=a[2]
   if 'for p in ' in script:
    names=script.split('for p in ',1)[1].split('; do',1)[0].split()
    for name in names:print('@@playlink@@'+name+'\npackage:/data/app/'+name+'/base.apk')
   else:
    for name in re.findall(r'@@playlink@@([A-Za-z0-9_.]+)',script):print('@@playlink@@'+name+'\n1024')
  elif a[0]=='stat':print('1024')
  elif a[:2]==['pm','path']:print('package:/data/app/example/base.apk')
  elif a[:2]==['pm','list']:
   data=tv['system'] if '-s' in a else tv['disabled'] if '-d' in a else list(set(tv['installed']+tv['system'])) if '-u' in a else tv['installed']
   print('\n'.join('package:'+x for x in data))
  elif a[0]=='pm':
   target=a[-1]
   if a[1]=='disable-user':tv['disabled'].append(target)
   elif a[1] in ['enable','default-state']:tv['disabled']=[p for p in tv['disabled'] if p!=target]
   elif a[1]=='uninstall':tv['installed'].remove(target)
   else:raise AssertionError(a)
   save();print('Success' if a[1]=='uninstall' else 'new state: changed')
  elif a[:2]==['cmd','package']:
   if a[2]=='query-activities':print('com.stock.home/.Main\ncom.ecojust.puretv/.MainActivity\ncom.ecojust.novatv/.MainActivity\ncom.example.launcher/.Home')
   elif a[2]=='resolve-activity':print(tv['home'])
   elif a[2]=='set-home-activity':tv['home']=a[-1].strip("'");save();print('Success')
   elif a[2]=='install-existing':tv['installed'].append(a[-1]);save();print('Package installed for user')
   else:raise AssertionError(a)
  else:raise AssertionError(a)
else:raise AssertionError(args)
'''

def seed_market(root):
    """Seed the current HTTP catalog/APK cache, so native routing stays offline."""
    source='https://apps.b14f.com'
    directory=root/'data/com.ecojust.puretv.manager/market'
    logo=SMOKE_LOGO.encode('utf-8')
    logo_digest=hashlib.sha256(logo).hexdigest()
    items=[];paths={}
    for kind,folder,name in [('app','media/smoke','market-smoke'),('launcher','launcher/smoke','market-launcher')]:
        filename=f'{name}-1.0.apk';item_id=f'{folder}/{filename}'
        output=io.BytesIO()
        with zipfile.ZipFile(output,'w') as archive:
            archive.writestr('AndroidManifest.xml','<manifest package="com.example.marketsmoke"/>')
            if kind=='launcher':archive.writestr('assets/layout.json',(root/'default-layout.json').read_bytes())
        apk=output.getvalue()
        # Match app_store::fingerprint: compact JSON tuple + declared struct field order.
        # This identifies HTTP metadata, not a publisher-supplied content hash.
        metadata={'bytes':len(apk),'etag':f'"mcp-{kind}"','lastModified':'Sun, 15 Nov 2026 09:21:53 GMT'}
        identity=json.dumps([source,item_id,metadata],ensure_ascii=False,separators=(',',':')).encode('utf-8')
        digest=hashlib.sha256(identity).hexdigest()
        path=directory/'apks-http-v1'/digest/filename
        path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(apk)
        receipt={'id':item_id,'identity':digest,'bytes':len(apk),'sha256':hashlib.sha256(apk).hexdigest()}
        path.with_suffix('.receipt.json').write_text(json.dumps(receipt))
        (path.parent/'logo.svg').write_bytes(logo)
        items.append({'id':item_id,'kind':kind,'name':name,'version':'1.0','fileName':filename,'bytes':len(apk),'blobSha':digest,'downloadMetadata':metadata,'folderUrl':f'{source}/{folder}/','coverUrl':None,'logoUrl':f'{source}/{folder}/logo.svg','logoBlobSha':logo_digest,'logoBytes':len(logo)})
        paths[kind]=path
    # Match market::catalog_revision: sorted (id, blobSha) pairs, compact JSON.
    identity=json.dumps(sorted((item['id'],item['blobSha']) for item in items),ensure_ascii=False,separators=(',',':')).encode('utf-8')
    revision=hashlib.sha256(identity).hexdigest()
    catalog={'sourceUrl':source,'revision':revision,'fetchedAt':int(time.time()*1000),'stale':False,'warning':None,'items':items}
    (directory/'catalog-http-v1.json').write_text(json.dumps(catalog))
    # This fixture's APKs deliberately use a text manifest. Real binary-manifest
    # identity/save coverage lives in app_logos.rs against all nine shipped APKs;
    # seed the persisted identity here to exercise the running GUI/MCP read path.
    logos=directory.parent/'application-logos';logos.mkdir(parents=True,exist_ok=True)
    (logos/'com.ecojust.puretv.svg').write_bytes(logo)
    return catalog,paths

class Client:
    def __init__(self, binary, flag, session, env):
        self.process = subprocess.Popen([str(binary), flag, str(session)], env=env,
                                        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.messages = queue.Queue()
        self.saved = {}
        self.serial = 0
        def read():
            for line in self.process.stdout:
                try: self.messages.put(json.loads(line))
                except Exception as e: self.messages.put(e)
        threading.Thread(target=read, daemon=True).start()
    def send(self, method, params=None):
        self.serial += 1
        self.process.stdin.write(json.dumps({'jsonrpc':'2.0','id':self.serial,'method':method,'params':params or {}})+'\n')
        self.process.stdin.flush()
        return self.serial
    def receive(self, request_id):
        end = time.monotonic()+30
        while request_id not in self.saved:
            value = self.messages.get(timeout=max(0.01,end-time.monotonic()))
            assert isinstance(value,dict), value
            self.saved[value['id']] = value
        return self.saved.pop(request_id)
    def rpc(self, method, params=None): return self.receive(self.send(method,params))
    def initialize(self, name):
        init = self.rpc('initialize', {'protocolVersion': '2025-06-18', 'capabilities': {},
                                      'clientInfo': {'name': 'playlink-smoke', 'version': '1'}})['result']
        assert init['protocolVersion'] == '2025-06-18' and init['serverInfo']['name'] == name, init
        assert 'tools' in init['capabilities'], init
        notification = {'jsonrpc': '2.0', 'method': 'notifications/initialized'}
        self.process.stdin.write(json.dumps(notification) + '\n')
        self.process.stdin.flush()
    def catalog(self, expected):
        tools = self.rpc('tools/list')['result']['tools']
        names = [tool['name'] for tool in tools]
        assert sorted(names) == sorted(expected), names
        return {tool['name']: tool for tool in tools}
    def rejects_tool(self, name, arguments):
        rejected = self.rpc('tools/call', {'name': name, 'arguments': arguments})
        assert rejected['error'] == {'code': -32602, 'message': 'Unknown tool'}, (name, rejected)
    def call(self, name, arguments=None, failure=False):
        response = self.rpc('tools/call', {'name':name,'arguments':arguments or {}})
        assert 'error' not in response, response
        result = response['result']
        assert result['isError'] == failure, response
        print('PASS MCP:', name, '(expected failure)' if failure else '', flush=True)
        return result.get('structuredContent',{}).get('result')
    def close(self):
        self.process.stdin.close()
        try: self.process.wait(timeout=10)
        except subprocess.TimeoutExpired: self.process.kill(); self.process.wait()



def verify_session_isolation(binary, env, device_path, game_path):
    device = json.loads(device_path.read_text())
    games = json.loads(game_path.read_text())
    assert device['token'] != games['token'], 'Services share a bearer token'
    for path, endpoint, other, route, wrong_flag in [
        (device_path, device, games, '/mcp', '--game-mcp'),
        (game_path, games, device, '/game-mcp', '--mcp'),
    ]:
        url = urlsplit(endpoint['url'])
        assert (url.scheme, url.hostname, url.path) == ('http', '127.0.0.1', route)
        assert path.stat().st_mode & 0o077 == 0, path
        ping = json.dumps({'jsonrpc': '2.0', 'id': 1, 'method': 'ping'})
        wrong = subprocess.run([str(binary), wrong_flag, str(path)], input=ping+'\n',
                               env=env, capture_output=True, text=True, timeout=10)
        assert wrong.returncode != 0 and not wrong.stdout.strip(), (wrong_flag, path)
        connection = http.client.HTTPConnection(url.hostname, url.port, timeout=5)
        try:
            connection.request('POST', route, body=ping, headers={'Authorization': 'Bearer ' + other['token']})
            assert connection.getresponse().status == 403, route
        finally:
            connection.close()
    print('PASS: scoped session files, stdio flags and HTTP credentials cannot be interchanged', flush=True)


def verify_local_game(client, root):
    folder = root / 'Local game 本地'
    example = Path(__file__).resolve().parents[1] / 'docs/examples/button-race'
    shutil.copytree(example, folder)
    game_html = (folder / 'index.html').read_text()
    # A browser-side observer requests a same-origin asset only after the sample
    # actually advances. This checks rendering in the real management window.
    observer = """
    <script>
      const progress = document.getElementById('track');
      new MutationObserver(() => {
        if (progress.value === 1) fetch('first-step.txt');
      }).observe(progress, {attributes: true, attributeFilter: ['value']});
    </script>
    """
    (folder / 'index.html').write_text(game_html.replace('</html>', observer + '</html>'))
    marker = folder / 'first-step.txt'
    marker.write_text('step')
    assert client.call('get_gamepad_state') == {'active': False}

    # Linux CI runs the WebKit GUI in Xvfb. Observe the fixture file being
    # opened by the built-in HTTP server without exposing another network API.
    libc = ctypes.CDLL(None, use_errno=True)
    watch = libc.inotify_init1(os.O_CLOEXEC)
    assert watch >= 0, os.strerror(ctypes.get_errno())
    try:
        assert libc.inotify_add_watch(watch, os.fsencode(marker), 0x20) >= 0, os.strerror(ctypes.get_errno())  # IN_OPEN
        game = client.call('register_local_game', {'directory': str(folder), 'title': 'Button race'})
        opened = client.call('open_local_game', {'id': game['id']})
        assert opened['requested'] and opened['id'] == game['id']
        manifest = json.loads((folder / 'game.json').read_text())
        assert game['title'] == 'Button race' and Path(game['directory']) == folder
        assert game['cover'] == manifest['cover'] and 'coverUrl' not in game
        deadline = time.monotonic() + 20
        while time.monotonic() < deadline:
            state = client.call('get_gamepad_state')
            if state.get('webSocketClients') and state.get('localGameId') == game['id']:
                break
            time.sleep(.2)
        else:
            raise AssertionError(f'Game did not subscribe to its controller socket: {state}')
        assert client.call('open_local_game', {'id': game['id']})['alreadyOpen']
        protocol = client.call('get_gamepad_protocol')
        assert protocol['urlParameter'] == 'puretvSocket' and 'A' in protocol['buttons']
        empty = root / 'Empty game'
        empty.mkdir()
        client.call('register_local_game', {'directory': str(empty)}, failure=True)
        incomplete = root / 'Incomplete project'
        incomplete.mkdir()
        (incomplete / 'index.html').write_text('<!doctype html><title>Game</title>')
        bad_manifest = incomplete / 'game.json'
        cover = folder / manifest['cover']
        shutil.copyfile(cover, incomplete / cover.name)
        for metadata in [{'title': 'Missing cover'}, {'cover': cover.name},
                         {'title': 'Broken cover', 'cover': 'broken.png'}]:
            bad_manifest.write_text(json.dumps(metadata))
            (incomplete / 'broken.png').write_bytes(b'This is not an image')
            client.call('register_local_game', {'directory': str(incomplete)}, failure=True)
        client.call('open_local_game', {'id': 'missing'}, failure=True)
        assert client.call('list_local_games') == [game]
        client.call('test_gamepad_button', {'session': 'expired', 'key': 'A'}, failure=True)
        assert not select.select([watch], [], [], 0)[0], 'Game advanced without a valid press'
        result = client.call('test_gamepad_button', {'session': state['session'], 'key': 'A'})
        for field, held in [('afterPress', True), ('afterRelease', False)]:
            player = next(p for p in result[field]['players'] if p['controllerId'] == result['controllerId'])
            assert player['buttons']['A'] is held and player['buttonCounters']['A'] == 1, player
        assert select.select([watch], [], [], 5)[0], 'Browser game did not advance after the MCP test press'
    finally:
        os.close(watch)
    print('PASS: registered local HTML game advanced inside WebKit from a stdio MCP test button via WebSocket', flush=True)
    return game


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--binary',required=True)
    binary=Path(parser.parse_args().binary).resolve()
    with tempfile.TemporaryDirectory(prefix='playlink-mcp-smoke-') as temp:
        root=Path(temp);adb=root/'adb'
        (root/'tv.json').write_text(json.dumps({'installed':['android','com.android.systemui','com.stock.home','com.ecojust.puretv','com.ecojust.novatv','com.example.launcher','com.vendor.ads'], 'system':['android','com.android.systemui','com.stock.home','com.vendor.ads','com.vendor.removed'],'disabled':[],'home':'com.stock.home/.Main'}))
        (root/'default-layout.json').write_text(Path('../tv-apps/launcher/puretv/app/src/main/assets/layout.json').read_text())
        (root/'nova-layout.json').write_text(Path('../tv-apps/launcher/nova/app/src/main/assets/layout.json').read_text())
        third_party=json.loads((root/'nova-layout.json').read_text());third_party['home']['background']['color']='#171923'
        (root/'third-party-layout.json').write_text(json.dumps(third_party))
        market_fixture,market_paths=seed_market(root)
        data_dir = root / 'data/com.ecojust.puretv.manager'
        # A missing configured path also prevents fallback to a host Android SDK.
        (data_dir / 'state.json').write_text(json.dumps({'adb_path': str(adb)}))
        env={**os.environ,'XDG_DATA_HOME':str(root/'data'),'XDG_CONFIG_HOME':str(root/'config'),'XDG_CACHE_HOME':str(root/'cache'),'PLAYLINK_ADB':str(adb),'PLAYLINK_FAKE_ROOT':str(root)}
        with (root/'gui.log').open('w') as log:
            gui=subprocess.Popen([str(binary)],env=env,stdout=log,stderr=log)
            client=None
            games=None
            try:
                session = data_dir / 'mcp-session.json'
                games_session = data_dir / 'game-mcp-session.json'
                for _ in range(200):
                    if gui.poll() is not None: raise RuntimeError((root/'gui.log').read_text())
                    if games_session.exists():break
                    time.sleep(.05)
                assert games_session.exists(), (root/'gui.log').read_text()
                games = Client(binary, '--game-mcp', games_session, env)
                games.initialize('PlayLink Games')
                # Cold launch through the game service alone, before attaching the device proxy.
                game = verify_local_game(games, root)
                game_catalog = games.catalog(GAME_TOOLS)
                verify_session_isolation(binary, env, session, games_session)
                client = Client(binary, '--mcp', session, env)
                client.initialize('PlayLink')
                catalog = client.catalog(DEVICE_TOOLS)
                assert game_catalog.keys().isdisjoint(catalog)
                disconnected = client.call('get_state')
                assert not disconnected['adbAvailable'] and disconnected['device'] is None
                assert not (root / 'adb-calls.jsonl').exists()

                preferences = client.call('get_interface_preferences')
                theme = 'graphite' if preferences['theme'] != 'graphite' else 'emerald'
                games.rejects_tool('set_interface_preferences', {'theme': theme})
                games.rejects_tool('close_manager', {'confirmShutdown': True})
                assert client.call('get_interface_preferences') == preferences and gui.poll() is None
                example = Path(__file__).resolve().parents[1] / 'docs/examples/button-race'
                client.rejects_tool('register_local_game', {'directory': str(example)})
                assert games.call('list_local_games') == [game]
                print('PASS: isolated catalogs (6 game and 34 device tools); out-of-scope actions leave both services unchanged', flush=True)
                for name in ['get_market_catalog','download_market_item','install_market_item']:
                    assert catalog[name]['annotations']['openWorldHint'],name
                assert not catalog['download_market_item']['annotations']['destructiveHint']
                for name in ['download_market_item','install_market_item']:
                    revision_schema=catalog[name]['inputSchema']['properties']['revision']
                    assert revision_schema['minLength']==64 and revision_schema['maxLength']==64
                assert 'market' in catalog['open_resource']['inputSchema']['properties']['resource']['enum']
                assert 'client' in catalog['open_resource']['inputSchema']['properties']['resource']['enum']
                assert 'marketProgress' in client.call('get_status')
                # Reject unsupported market arguments before any server request.
                for name,args in [
                    ('get_market_catalog',{'refresh':'true'}),
                    ('download_market_item',{'id':''}),
                    ('download_market_item',{'id':'media/music/music.apk','url':'https://example.com/apk'}),
                    ('install_market_item',{'id':'media/music/music.apk','revision':'master'}),
                ]:
                    rejected=client.rpc('tools/call',{'name':name,'arguments':args})
                    assert rejected['error']['code']==-32602,(name,rejected)
                # Valid JSON shapes still cannot bypass the backend's path/revision
                # checks. These fail before reading the cache or contacting the application server.
                client.call('download_market_item',{'id':'../bad.apk'},failure=True)
                client.call('install_market_item',{'id':'https://example.com/bad.apk'},failure=True)
                client.call('download_market_item',{'id':'media/music/music.apk','revision':'g'*64},failure=True)
                market=client.call('get_market_catalog')
                assert market['revision']==market_fixture['revision'] and market['items']==market_fixture['items'],market
                assert market['stale'] is False
                app_item,launcher_item=market['items']
                downloaded=client.call('download_market_item',{'id':app_item['id'],'revision':market['revision']})
                assert downloaded['operation']=='download' and downloaded['installed'] is False,downloaded
                assert downloaded['download']['item']==app_item and Path(downloaded['download']['path'])==market_paths['app'],downloaded
                assert (market_paths['app'].parent/'logo.svg').read_text()==SMOKE_LOGO
                progress=client.call('get_status')['marketProgress']
                assert progress['itemId']==app_item['id'] and progress['downloaded']==app_item['bytes'],progress
                client.call('download_market_item',{'id':app_item['id'],'revision':'a'*64},failure=True)
                network=client.call('get_local_network')['localNetwork']
                assert isinstance(network['addresses'],list)
                for row in network['addresses']:assert row['interfaceName'] and not row['ip'].startswith('127.') and 0<=row['prefixLength']<=32
                client.call('set_interface_preferences',{'locale':'en','theme':'ocean'})
                assert client.call('get_interface_preferences')['theme']=='ocean'
                adb.write_text(FAKE_ADB)
                adb.chmod(0o755)
                client.call('set_adb_path',{'path':str(adb)})
                assert client.call('get_state')['adbAvailable']
                state=client.call('connect',{'host':'192.168.1.50','port':5555})
                assert state['device']['model']=='MCP Test TV'
                assert state['systemInfo']['memoryTotalBytes']==4194304
                home_before_market=state['defaultHome']
                installed=client.call('install_market_item',{'id':launcher_item['id'],'revision':market['revision']})
                assert installed['operation']=='install' and installed['installed'] is True,installed
                assert installed['download']['item']==launcher_item and Path(installed['download']['path'])==market_paths['launcher'],installed
                assert installed['snapshot']['defaultHome']==home_before_market
                assert any(row['path']==str(market_paths['launcher']) and row['success'] for row in installed['snapshot']['installResults']),installed
                assert 'homeBackground' not in installed['download']
                (root/'fail-market-install').touch()
                try:
                    failed_market=client.call('install_market_item',{'id':app_item['id'],'revision':market['revision']},failure=True)
                finally:(root/'fail-market-install').unlink()
                assert failed_market['operation']=='install' and failed_market['installed'] is False and failed_market['error'],failed_market
                assert Path(failed_market['download']['path'])==market_paths['app'] and market_paths['app'].exists(),failed_market
                assert any(row['path']==str(market_paths['app']) and not row['success'] for row in failed_market['snapshot']['installResults']),failed_market
                assert failed_market['snapshot']['defaultHome']==home_before_market
                assert client.call('get_state')['defaultHome']==home_before_market
                client.call('refresh_system_info')
                assert next(p for p in state['packages'] if p['packageName']=='com.ecojust.puretv')['apkSizeBytes']==1024
                client.call('set_enabled',{'packages':['com.vendor.ads'],'enabled':False})
                assert next(p for p in client.call('get_state')['packages'] if p['packageName']=='com.vendor.ads')['enabled'] is False
                client.call('set_enabled',{'packages':['com.vendor.ads'],'enabled':True})
                protected=client.call('uninstall',{'packages':['com.android.systemui']},failure=True)
                assert protected['failedTargets'] and protected['snapshot']['history'][0]['success'] is False
                client.call('uninstall',{'packages':['com.vendor.ads']})
                client.call('restore',{'packages':['com.vendor.ads']})
                apk=root/'example.apk';apk.write_bytes(b'fake APK for simulated ADB')
                client.call('install',{'paths':[str(apk)]})
                before_home=client.call('get_state')['defaultHome'];assert isinstance(client.call('get_launcher_backgrounds')['backgrounds'],dict);assert client.call('get_state')['defaultHome']==before_home
                assert client.call('get_launcher_layout')['supported'] is False
                client.call('apply_launcher_layout',{'layoutJson':(root/'default-layout.json').read_text()},failure=True)
                client.call('set_home',{'component':'com.ecojust.puretv/.MainActivity'})
                layout=client.call('get_launcher_layout');assert layout['supported'] is True,layout
                cached_logo=next(app for app in layout['apps'] if app['packageName']=='com.ecojust.puretv')
                assert cached_logo['logoSvg']==SMOKE_LOGO,cached_logo
                print('PASS: persisted application SVG reaches launcher layout through the running MCP bridge',flush=True)
                draft=layout['layout']
                draft['home']['users']=[{'id':'user-playlink','name':'PlayLink','text':'Open PlayLink','action':'com.ecojust.puretv','frame':{'x':48,'y':220,'width':200,'height':150},'visible':True,'icon':cached_logo['logoSvg'],'textColor':'#FFFFFF','iconColor':'#C6DDCF','backgroundColor':'#374959'}]
                tampered=json.loads(json.dumps(draft));tampered['home']['system'][0]['frame']['x']+=1
                client.call('apply_launcher_layout',{'layoutJson':json.dumps(tampered)},failure=True)
                assert client.call('apply_launcher_layout',{'layoutJson':json.dumps(draft)})['layout']==draft
                assert client.call('get_launcher_layout')['layout']['home']['users'][0]['action']=='com.ecojust.puretv'
                assert client.call('reset_launcher_layout')['custom'] is False
                # Exercise the second package through the actual GUI + stdio bridge.
                # Each provider owns its state; an incorrect URI must fail these comparisons.
                pure_default=json.loads((root/'default-layout.json').read_text())
                nova_default=json.loads((root/'nova-layout.json').read_text())
                assert nova_default!=pure_default
                client.call('set_home',{'component':'com.ecojust.novatv/.MainActivity'})
                nova=client.call('get_launcher_layout')
                assert nova['supported'] is True and nova['layout']==nova_default,nova
                assert nova['component'].split('/')[0]=='com.ecojust.novatv'
                nova_draft=json.loads(json.dumps(nova_default));nova_draft['home']['users']=draft['home']['users']
                nova_draft['home']['background']['color']='#142334'
                tampered=json.loads(json.dumps(nova_draft));tampered['home']['system'][0]['frame']['x']+=1
                client.call('apply_launcher_layout',{'layoutJson':json.dumps(tampered)},failure=True)
                assert client.call('apply_launcher_layout',{'layoutJson':json.dumps(nova_draft)})['layout']==nova_draft
                assert client.call('get_launcher_layout')['layout']==nova_draft
                saved_tv=json.loads((root/'tv.json').read_text())
                assert saved_tv['layouts']['content://com.ecojust.novatv.layout']==nova_draft
                assert 'content://com.ecojust.puretv.layout' not in saved_tv['layouts']
                backgrounds=client.call('get_launcher_backgrounds')['backgrounds']
                if 'image' in nova_default['home']['background']:
                    assert backgrounds[nova['component']]==nova_default['home']['background']['image']
                assert client.call('get_state')['defaultHome']==nova['component']
                reset=client.call('reset_launcher_layout');assert reset['custom'] is False and reset['layout']==nova_default
                assert client.call('get_launcher_layout')['layout']==nova_default
                client.call('set_home',{'component':'com.ecojust.puretv/.MainActivity'})
                assert client.call('get_launcher_layout')['layout']==pure_default
                print('PASS: independent Nova and PlayLink providers, v5 editing, system lock, covers and reset',flush=True)
                # No manager package registry: an unrelated installed HOME with the protocol works.
                client.call('set_home',{'component':'com.example.launcher/.Home'})
                discovered=client.call('get_launcher_layout');assert discovered['supported'] and discovered['layout']==third_party
                third_draft=json.loads(json.dumps(third_party));third_draft['home']['background']['color']='#334455'
                assert client.call('apply_launcher_layout',{'layoutJson':json.dumps(third_draft)})['layout']==third_draft
                assert client.call('get_launcher_layout')['layout']==third_draft
                assert client.call('reset_launcher_layout')['layout']==third_party
                client.call('set_home',{'component':'com.ecojust.puretv/.MainActivity'})
                assert client.call('get_launcher_layout')['layout']==pure_default
                print('PASS: third-party layout provider discovered dynamically without a package allowlist',flush=True)
                assert client.call('get_launcher_covers')=={}
                assert client.call('get_state')['originalHome']=='com.stock.home/com.stock.home.Main'
                client.call('restore_home')
                assert client.call('get_state')['defaultHome']=='com.stock.home/com.stock.home.Main'
                assert client.call('platform_tools_info')['version']=='37.0.1'
                client.call('install_platform_tools',{'acceptedLicense':True},failure=True) # TV is connected: never downloads.
                client.call('install_platform_tools',{'acceptedLicense':True,'forceDownload':True},failure=True) # Same connected-TV guard for forced replacement.
                invalid=client.rpc('tools/call',{'name':'install_platform_tools','arguments':{'acceptedLicense':False}})
                assert invalid['error']['code']==-32602
                (root/'slow').touch()
                pending=client.send('tools/call',{'name':'scan','arguments':{}})
                for _ in range(50):
                    if client.call('get_status')['running']:break
                    time.sleep(.05)
                else: raise AssertionError('Scan never became busy')
                assert games.call('list_local_games') == [game]
                games.rejects_tool('cancel', {})
                client.call('clear_history',failure=True) # GUI and MCP share the busy gate.
                client.call('cancel')
                assert client.receive(pending)['result']['isError']
                (root/'slow').unlink()
                client.call('scan')
                client.call('clear_history')
                assert client.call('get_state')['history']==[]
                client.call('disconnect')
                assert client.call('get_state')['device'] is None
                # Pairing code never reaches saved state.
                saved=(session.parent/'state.json').read_text();assert '123456' not in saved
                denied=client.rpc('tools/call',{'name':'close_manager','arguments':{'confirmShutdown':False}})
                assert denied['error']['code']==-32602 and gui.poll() is None
                client.call('connect',{'host':'192.168.1.50','port':5555})
                (root/'slow').touch()
                client.send('tools/call',{'name':'scan','arguments':{}})
                for _ in range(50):
                    if client.call('get_status')['running']:break
                    time.sleep(.05)
                else: raise AssertionError('Shutdown scan never became busy')
                client.send('tools/call',{'name':'close_manager','arguments':{'confirmShutdown':True}})
                client.send('tools/call',{'name':'close_manager','arguments':{'confirmShutdown':True}})
                gui.wait(timeout=20);assert gui.returncode==0
                calls=[json.loads(line) for line in (root/'adb-calls.jsonl').read_text().splitlines()]
                assert calls[-1]==['kill-server'] and calls.count(['kill-server'])==1,calls[-4:]
                print('PASS: normal shutdown stops ADB exactly once before exiting',flush=True)
                closed=client.rpc('tools/call',{'name':'get_state'})
                assert closed['error']['code']==-32603
                closed_games=games.rpc('tools/call',{'name':'get_gamepad_state'})
                assert closed_games['error']['code']==-32603
                print('PASS: real GUI, MCP stdio, all device actions, protection, cancellation, and closed-window errors',flush=True)
            finally:
                if games:games.close()
                if client:client.close()
                if gui.poll() is None:gui.terminate();gui.wait(timeout=10)

if __name__=='__main__': main()
