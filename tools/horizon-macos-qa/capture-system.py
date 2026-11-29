"""Run the Manager observer and record its macOS output on an ephemeral runner."""
import array
import hashlib
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import time
import wave

RATE = 48000
BLOCK = RATE // 4
report = {"device": "BlackHole 2ch", "sampleRate": RATE, "channels": 2}
now = lambda: time.time_ns() // 1_000_000


def prepare():
    pkg = Path(os.environ['RUNNER_TEMP']) / 'BlackHole2ch-0.7.1.pkg'
    subprocess.run(['curl', '-fsSL', '--retry', '2', '--max-time', '60', '-o', pkg,
                    'https://existential.audio/downloads/BlackHole2ch-0.7.1.pkg'], check=True)
    expected = '57b540f27a3e29c37e310e01bee0fdfab76733087e47f997ef9dccf851400dcf'
    assert hashlib.sha256(pkg.read_bytes()).hexdigest() == expected
    subprocess.run(['sudo', 'installer', '-pkg', pkg, '-target', '/'], check=True, timeout=75)
    subprocess.run(['sudo', 'killall', 'coreaudiod'], check=False)
    subprocess.run(['clang', 'record-output.c', '-framework', 'AudioToolbox', '-framework',
                    'CoreAudio', '-framework', 'CoreFoundation', '-o', 'record-output'], check=True)
    time.sleep(2)


def write_calibration():
    samples = array.array('h', (round(8192 * math.sin(2 * math.pi * 997 * n / RATE))
                                for n in range(RATE)))
    with wave.open('calibration.wav', 'wb') as out:
        out.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        out.writeframes(samples.tobytes())


def describe_audio():
    phase = 2 * math.pi * 997 / RATE
    cosine = [math.cos(n * phase) for n in range(BLOCK)]
    sine = [math.sin(n * phase) for n in range(BLOCK)]
    timeline = []
    with Path('coreaudio.s16le').open('rb') as inp, wave.open('coreaudio.wav', 'wb') as out:
        out.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
        while raw := inp.read(BLOCK * 4):
            out.writeframesraw(raw)
            pcm = array.array('h', raw)[::2]
            peak = max(map(abs, pcm)) / 32768
            rms = math.sqrt(sum(x*x for x in pcm) / len(pcm)) / 32768
            magnitude = 2 * math.hypot(sum(x*y for x,y in zip(pcm, cosine)),
                                       sum(x*y for x,y in zip(pcm, sine))) / (32768 * len(pcm))
            timeline.append({'tMs':250*len(timeline), 'peak':round(peak,6),
                             'rms':round(rms,6),'calibration997Hz':round(magnitude,6)})
    report['timeline'] = timeline
    report['calibrationDetected'] = any(x['calibration997Hz'] > .025 for x in timeline[:80])
    report['waveFrames'] = Path('coreaudio.s16le').stat().st_size // 4
    print('CoreAudio output frames:',report['waveFrames'],'calibration tone:',report['calibrationDetected'])


recorder = None
with open('coreaudio-device.log', 'w') as log:
    try:
        prepare()
        for _ in range(4):
            recorder = subprocess.Popen(['./record-output'], stdout=log, stderr=log)
            time.sleep(1.5)
            if recorder.poll() is None:
                break
            time.sleep(2)
        if recorder.poll() is not None:
            raise RuntimeError('Failed to open the virtual device')
        write_calibration()
        report['calibrationLaunchedUnixMs'] = now()
        subprocess.run(['afplay', 'calibration.wav'], timeout=6, check=True)
        time.sleep(.4)
    except Exception as e:
        report['captureSetupError'] = repr(e)
        print('System capture setup:', e, flush=True)
    try:
        report['managerQaStartedUnixMs'] = now()
        outcome = subprocess.run(sys.argv[1:]).returncode
        report['managerQaEndedUnixMs'] = now()
    finally:
        if recorder and recorder.poll() is None:
            recorder.terminate()
            try:
                recorder.wait(timeout=8)
            except subprocess.TimeoutExpired:
                recorder.kill()
                recorder.wait()
        if Path('coreaudio.s16le').exists():
            describe_audio()
        Path('coreaudio-report.json').write_text(json.dumps(report))
sys.exit(outcome)
