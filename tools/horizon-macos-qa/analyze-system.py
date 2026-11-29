"""Measure each round individually against the reference track with calibrated macOS output."""
import json
from pathlib import Path
import re
import subprocess
import sys
import imageio_ffmpeg
import numpy as np
from scipy import signal


def decode(path):
    args=[imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',str(path),
          '-af','highpass=f=600,lowpass=f=4500','-ac','1','-ar','12000','-f','f32le','-']
    return np.frombuffer(subprocess.check_output(args),'<f4').astype('float64')

reference=decode(sys.argv[1])
rate=12000
one_second_energy=signal.fftconvolve(reference**2,np.ones(rate),mode='valid')
raws=list(Path(sys.argv[2]).glob('wk-audio-*'))
assert raws
failures=[]
for folder in raws:
    report=json.loads((folder/'coreaudio-report.json').read_bytes())
    trace=[json.loads(line) for line in (folder/'trace.jsonl').read_text().splitlines()]
    first=int(re.search(r'firstBufferUnixMs=(\d+)',(folder/'coreaudio-device.log').read_text())[1])
    measurements=[]
    intervals=json.loads((folder/'intervals.json').read_text())
    actual=decode(folder/'coreaudio.wav')
    calibration=report['calibrationDetected']
    run_result=folder/'result.json'
    rapid=json.loads(run_result.read_bytes()).get('rapidTcpCamera') if run_result.is_file() else None
    if rapid:
        print('::notice title=Consecutive TCP taps::'+json.dumps(rapid))
        if not rapid['passed']: failures.append('double TCP camera tap')
    print('::notice title=CoreAudio capture::'+json.dumps({'calibration':calibration,'seconds':len(actual)/rate,'intervals':len(intervals)}))
    if not calibration or len(intervals)!=10:failures.append('incomplete capture or missing calibration')
    for sample in intervals:
        a,b=(sample[k]-first for k in ['start','end'])
        bins=[d['rms'] for d in report['timeline'] if a+350 < d['tMs'] < b-350]
        obs=[d for d in trace if d.get('documentId')==sample['doc'] and d.get('unixMs',0) >= sample['start']+350 and d.get('unixMs',0)<=sample['end']]
        label=sample['label']; phase=label.split('-')[1]
        result={'full':sample['full'],'pid':sample['pid'],'doc':sample['doc'],'rms':round(float(np.median(bins)),5) if bins else None}
        if phase=='closed':
            passed=bool(bins) and result['rms']<.0005
        else:
            result.update(focus=sum(d['focused'] for d in obs),samples=len(obs),drive=sum((d['throttle'] or 0)>.85 and not d.get('autopilot') and not d['paused'] for d in obs),finiteEngine=sum(d.get('meters',{}).get('engine',{}).get('nonfinite')==0 and (d.get('enginePeak') or 0)>.001 for d in obs),cockpit=sum(d['camera']=='cockpit' for d in obs),songAdvanced=sum(d['songAdvanced'] for d in obs))
            active=result['drive']>=2 and result['finiteEngine']>=2 and (result['rms'] or 0)>.0005
            if phase=='motor':
                passed=active and result['songAdvanced']==0
            else:
                clips=[]
                for millisecond in range(a+350,b-1050,1000):
                    pos=round(millisecond*rate/1000)
                    part=actual[pos:pos+rate]
                    if len(part)!=rate: continue
                    norm=max(np.dot(part,part),1e-10)
                    scores=signal.correlate(reference,part,mode='valid',method='fft') / np.sqrt(np.maximum(one_second_energy,1e-9)*norm)
                    match=int(np.argmax(scores))
                    clips.append([round(float(scores[match]),3),round(match/rate,2)])
                result['matches']=clips
                linear=sum(l[0]>.5 and r[0]>.5 and abs(r[1]-l[1]-1)<.04 for l,r in zip(clips,clips[1:]))
                passed=active and result['cockpit']>=2 and result['songAdvanced']>=2 and linear>=2
        result['passed']=bool(passed)
        measurements.append({'label':label,**result})
        print('::notice title=Mac system '+label+'::'+json.dumps(result))
        if not passed:failures.append(label)
    (folder/'system-metrics.json').write_text(json.dumps({'calibration':calibration,'rapidTcpCamera':rapid,'measurements':measurements},indent=2))
if failures:
    print('::error title=Failed audio intervals::'+json.dumps(failures))
    sys.exit(1)
