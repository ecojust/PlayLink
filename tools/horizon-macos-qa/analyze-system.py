"""Match a reference track against the calibrated macOS output captured by CoreAudio."""
import json
from pathlib import Path
import subprocess
import sys
import imageio_ffmpeg
import numpy as np
from scipy import signal


def decode(path, limit=None):
    args=[imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',str(path)]
    if limit:
        args += ['-t', str(limit)]
    args += ['-af','highpass=f=600,lowpass=f=4500','-ac','1','-ar','12000','-f','f32le','-']
    return np.frombuffer(subprocess.check_output(args), '<f4').astype('float64')


reference=decode(sys.argv[1], 12)
for folder in sorted(Path(sys.argv[2]).glob('wk-audio-*')):
    results={'input':folder.name}
    report=json.loads((folder/'coreaudio-report.json').read_text())
    results.update({k:v for k,v in report.items() if k not in ('timeline',)})
    timeline=report.get('timeline',[])
    if timeline:
        game_at=report['managerQaStartedUnixMs']-report['calibrationLaunchedUnixMs']+2000
        results['peakAfterCalibration']=max([e['peak'] for e in timeline if e['tMs']>game_at] or [0])
    if report.get('calibrationDetected'):
        captured=decode(folder/'coreaudio.wav')
        rate=12000
        energy=signal.fftconvolve(captured**2,np.ones(rate),mode='valid')
        matches=[]
        for sec in [.25,1.25,2.25,3.25,4.25,5.25,6.25]:
            start=round(sec*rate)
            part=reference[start:start+rate]
            score=signal.correlate(captured,part,mode='valid',method='fft') / np.sqrt(
                np.maximum(energy,1e-8)*np.dot(part,part))
            at=int(np.argmax(score))
            matches.append([sec,round(float(score[at]),4),round(at/rate,3)])
        results['songSecondsCorrelationAndCaptureTime']=matches
    results['deviceLog']=(folder/'coreaudio-device.log').read_text()[:1500]
    print('::notice title=System output '+folder.name+'::'+json.dumps(results))
