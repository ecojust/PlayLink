#!/usr/bin/env python3
"""Capture bounded, app-scoped TV input diagnostics before the emulator exits."""
from pathlib import Path
import re
import subprocess

OUTPUT = Path('android/tv/build/reports/device-diagnostics')
PACKAGE = 'com.ecojust.playlink.tv'


def adb(*arguments):
    try:
        result = subprocess.run(['adb', *arguments], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                text=True, errors='replace', timeout=15, check=False)
        return result.stdout
    except (OSError, subprocess.TimeoutExpired) as error:
        return f'Diagnostic unavailable: {type(error).__name__}\n'


def selected(text, pattern, max_lines=90, max_chars=9000):
    lines = [line for line in text.splitlines() if re.search(pattern, line, re.IGNORECASE)]
    return '\n'.join(lines[:max_lines])[:max_chars] + '\n'


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    input_state = selected(adb('shell', 'dumpsys', 'input_method'),
                           r'mCur(Id|Method|Client|FocusedWindow|Attribute)|mServed|mShow|mInputShown|'
                           r'mRequestedShow|mImeWindowVis|mLastIme|mBoundToMethod|mHaveConnection|'
                           r'mCurToken|mDisplayIdToShowIme|mImeInputTarget|showSoftInput|hideSoftInput')
    window_state = selected(adb('shell', 'dumpsys', 'window'),
                            r'mCurrentFocus|mFocusedApp|mIme|ImeInputTarget|ImeLayeringTarget|'
                            r'InputMethod|InsetsSource.*ime|ime.*visible|com\.ecojust\.playlink\.tv')
    packages = adb('shell', 'pm', 'list', 'packages', '-U', PACKAGE)
    uid = re.search(r'^package:' + re.escape(PACKAGE) + r' uid:(\d+)\s*$', packages, re.MULTILINE)
    if uid:
        # Restrict to the app UID, including lines from the process just destroyed by
        # the failing instrumentation's cleanup. Never dump the global log buffer.
        app_log = adb('shell', 'logcat', '-d', '-t', '180', '--uid=' + uid.group(1))[-18000:]
    else:
        app_log = 'Target app UID unavailable; global logcat deliberately omitted.\n'
    sections = {'input-method.txt': input_state, 'window-ime.txt': window_state, 'app-logcat.txt': app_log}
    for name, text in sections.items():
        (OUTPUT / name).write_text(text, encoding='utf-8')
        print(f'--- TV diagnostic: {name} ---\n{text}')


if __name__ == '__main__':
    main()
