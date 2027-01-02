#!/usr/bin/env bash
# Installs a debug APK on the phone or emulator that adb sees, opens it and tries it
# (app-smoke.mjs): app-smoke.sh <apk> <folder for the screenshots>
set -euo pipefail
apk=$1
shots=$2
mkdir -p "$shots"
trap 'adb logcat -d > "$shots/logcat.txt" || true; adb exec-out screencap -p > "$shots/last.png" || true' EXIT

adb install -r "$apk"
adb shell am start -W -n app.ignitro/.MainActivity
for _ in $(seq 60); do
  pid=$(adb shell pidof app.ignitro | tr -d '\r' || true)
  if [ -n "$pid" ] && adb shell cat /proc/net/unix | grep -q "webview_devtools_remote_$pid"; then break; fi
  sleep 1
done
adb forward tcp:9222 "localabstract:webview_devtools_remote_$pid"
node "$(dirname "$0")/app-smoke.mjs" http://localhost:9222 "$shots"

# The lists that WhatsApp reads to add the stickers (app-smoke.mjs reads the files). Only it may, or
# root, which a phone's adb isn't.
if adb root | grep -qE "restarting adbd as root|already running as root"; then
  adb wait-for-device
  provider=content://app.ignitro.stickers
  adb shell content query --uri "$provider/metadata" | tee "$shots/stickers.txt"
  grep -q "sticker_pack_identifier=signals" "$shots/stickers.txt"
  adb shell content query --uri "$provider/stickers/fire" | grep -q "sticker_file_name=fire.webp"
  echo "the stickers are listed for WhatsApp"
fi
