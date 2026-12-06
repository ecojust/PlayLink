#!/usr/bin/env bash
set -euo pipefail

# android-emulator-runner executes each configured script line separately. Keep
# the exit trap inside this one process so diagnostics run before emulator teardown.
collect_failure() {
  local test_status=$?
  if [ "$test_status" -ne 0 ]; then
    python3 android/tests/tv-device-diagnostics.py || true
  fi
  exit "$test_status"
}
trap collect_failure EXIT

adb shell settings put secure show_ime_with_hard_keyboard 1
./android/gradlew --no-daemon -p android :tv:connectedDebugAndroidTest
