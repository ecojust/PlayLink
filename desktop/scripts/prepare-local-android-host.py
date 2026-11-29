"""Build the local game WebView + controller host for the desktop's offline APK packager."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[2]
HOST = ROOT / 'desktop/local-game-host'
KIT = ROOT / 'reference/game-kit/android/src/main/java/com/ecojust/gamekit'
DEPS = {
    'org/java-websocket/Java-WebSocket/1.6.0/Java-WebSocket-1.6.0.jar':
        'eae29213e4f16515639c28957200f011b3967fffcada1962cf0255d24919c22f',
    'org/slf4j/slf4j-api/2.0.9/slf4j-api-2.0.9.jar':
        '0818930dc8d7debb403204611691da58e49d42c50b6ffcfdce02dadb7c3c2b6c',
}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--sdk', type=Path, required=True, help='Android SDK with platform 35 and build-tools 34.0.0')
parser.add_argument('--jdk', type=Path, required=True, help='JDK 17')
parser.add_argument('--cache', type=Path, required=True, help='directory for the two SHA-256-pinned Maven jars')
parser.add_argument('--output', type=Path, default=ROOT / 'desktop/web-game-templates/local-android-host.zip')
args = parser.parse_args()
tools = args.sdk / 'build-tools/34.0.0'
android = args.sdk / 'platforms/android-35/android.jar'
env = {**os.environ, 'JAVA_HOME': str(args.jdk), 'PATH': str(args.jdk / 'bin') + os.pathsep + os.environ['PATH']}
args.cache.mkdir(parents=True, exist_ok=True)
jars = []
for source, digest in DEPS.items():
    jar = args.cache / Path(source).name
    data = jar.read_bytes() if jar.is_file() else urllib.request.urlopen(
        'https://repo.maven.apache.org/maven2/' + source, timeout=45).read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'Dependency SHA-256 mismatch: {jar.name}')
    if not jar.is_file():
        jar.write_bytes(data)
    jars.append(jar)


def run(*command):
    subprocess.run(list(map(str, command)), check=True, env=env)


def entry(archive, name, data):
    info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
    info.compress_type = zipfile.ZIP_DEFLATED
    archive.writestr(info, data)


with tempfile.TemporaryDirectory() as temp:
    work = Path(temp)
    res = work / 'res'
    shutil.copytree(HOST / 'res', res)
    drawable = res / 'drawable-nodpi'
    drawable.mkdir()
    for name in ('ic_game', 'banner'):
        shutil.copyfile(ROOT / 'desktop/src-tauri/icons/icon.png', drawable / (name + '.png'))
    run(tools / 'aapt2', 'compile', '--dir', res, '-o', work / 'res.zip')
    run(tools / 'aapt2', 'link', '-o', work / 'skeleton.apk', '-I', android, '--manifest',
        HOST / 'AndroidManifest.xml', '--min-sdk-version', '26', '--target-sdk-version', '35',
        '--version-code', '1', '--version-name', '1.0', work / 'res.zip')
    classes = work / 'classes'
    classes.mkdir()
    run(args.jdk / 'bin/javac', '-proc:none', '-source', '8', '-target', '8', '-encoding', 'UTF-8',
        '-bootclasspath', os.pathsep.join(map(str, [android, tools / 'core-lambda-stubs.jar'])),
        '-classpath', os.pathsep.join(map(str, jars)), '-d', classes,
        KIT / 'LanGameServer.java', KIT / 'WifiControllerServer.java', KIT / 'WifiControllerDiscovery.java', *sorted((HOST / 'java').rglob('*.java')))
    with zipfile.ZipFile(work / 'classes.jar', 'w') as out:
        for f in sorted(classes.rglob('*.class')):
            entry(out, f.relative_to(classes).as_posix(), f.read_bytes())
        for jar in jars:
            with zipfile.ZipFile(jar) as source:
                for name in sorted(source.namelist()):
                    if name.endswith('.class') and not name.startswith('META-INF/') and name != 'module-info.class':
                        entry(out, name, source.read(name))
    dex = work / 'dex'
    dex.mkdir()
    run(tools / 'd8', '--release', '--min-api', '26', '--lib', android, '--output', dex, work / 'classes.jar')
    with zipfile.ZipFile(work / 'skeleton.apk') as shell, zipfile.ZipFile(jars[1]) as slf4j, \
            zipfile.ZipFile(work / 'template.zip', 'w') as out:
        for name in sorted(shell.namelist()):
            entry(out, name, b'' if name.endswith('.png') else shell.read(name))
        entry(out, 'classes.dex', (dex / 'classes.dex').read_bytes())
        entry(out, 'META-INF/puretv/licenses.txt', (ROOT / 'LICENSE').read_bytes() + b'\nJava-WebSocket\n'
              + (HOST / 'java-websocket-LICENSE.txt').read_bytes() + b'\nSLF4J\n' + slf4j.read('META-INF/LICENSE.txt'))
    shutil.copyfile(work / 'template.zip', args.output)
