"""Materialize the Horizon runtime inside the standalone Lujiazui web package."""
import argparse
from pathlib import Path
from shutil import copyfile

WEB = Path(__file__).resolve().parents[2] / 'game-library' / 'web'
SHARED_FILES = (
    'horizon-drive.js', 'horizon-drive.css', 'engine-worklet.js', 'tv-controls.js',
    'input.js', 'manager-bridge.js', 'controller-clients.js', 'controller.html',
    'controller.js', 'controller.css', 'traveling-light.mp3', 'THIRD-PARTY-NOTICES.txt',
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='report files that need syncing')
    args = parser.parse_args()
    target = WEB / 'lujiazui-drive'
    target.mkdir(exist_ok=True)
    stale = []
    for name in SHARED_FILES:
        source = WEB / 'horizon-drive' / name
        destination = target / name
        if destination.is_file() and destination.read_bytes() == source.read_bytes():
            continue
        if args.check:
            stale.append(name)
        else:
            copyfile(source, destination)
    if stale:
        parser.exit(1, 'City runtime differs from Horizon: ' + ', '.join(stale) + '\n')


if __name__ == '__main__':
    main()
