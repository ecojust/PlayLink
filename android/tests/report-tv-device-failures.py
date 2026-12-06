#!/usr/bin/env python3
"""Expose short test failure annotations without needing large CI log downloads."""
from pathlib import Path
import xml.etree.ElementTree as ET


def annotate(message, level='error'):
    # Bound even the escaped workflow-command payload; do not split %0A/%25 tokens.
    escaped = {'%': '%25', '\r': '%0D', '\n': '%0A'}
    chunk = ''
    for character in message:
        token = escaped.get(character, character)
        if len(chunk) + len(token) > 2800:
            print(f'::{level}::' + chunk)
            chunk = ''
        chunk += token
    if chunk:
        print(f'::{level}::' + chunk)


def main():
    failures = 0
    for path in sorted(Path('android/tv/build/outputs/androidTest-results').glob('**/*.xml')):
        try:
            root = ET.parse(path).getroot()
        except (ET.ParseError, OSError):
            continue
        for case in root.iter('testcase'):
            for failure in [*case.findall('failure'), *case.findall('error')]:
                detail = failure.get('message', '') + '\n' + (failure.text or '')
                annotate((case.get('classname', '') + '.' + case.get('name', '') + ':\n' + detail)[:5800])
                failures += 1
                if failures >= 20:
                    break
            if failures >= 20:
                break
        if failures >= 20:
            break
    if not failures:
        annotate('Android TV device check failed before a JUnit failure report was available.')
    for path in sorted(Path('android/tv/build/reports/device-diagnostics').glob('*.txt')):
        annotate(f'TV diagnostic {path.name}:\n' + path.read_text(errors='replace')[:8700], 'warning')


if __name__ == '__main__':
    main()
