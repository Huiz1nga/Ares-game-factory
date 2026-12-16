#!/bin/bash
# Local Xcode build + existing iPhone simulator. No signing or network setup.
set -euo pipefail
cd "$(dirname "$0")"
if [ "$(uname -s)" != "Darwin" ]; then echo "此检查只在 Mac 上运行。"; exit 2; fi
if [ ! -f ZaochangPocket.xcodeproj/project.pbxproj ]; then echo "请先完整解压工程。"; exit 2; fi
out="$PWD/MacChecks/$(date +%Y%m%d-%H%M%S)-$$"
mkdir -p "$out"
printf '%s\n' "$out"
trap 's=$?; printf "exit=%s\\n" "$s" >> "$out/status.txt"; exit "$s"' EXIT
if [ -f SHA256SUMS ]; then
  if shasum -a 256 -c SHA256SUMS > "$out/input-check.txt" 2>&1; then
    echo "收到的文件与交接摘要一致"
  else
    echo "发现本地改动，见 input-check.txt。实测记录只归当前副本。"
  fi
fi
{
  echo "Zaochang iOS local lab"
  date -u
  sw_vers
  uname -m
  xcode-select -p
  xcodebuild -version
  xcodebuild -showsdks
} | tee "$out/environment.txt"
plutil -lint ZaochangPocket.xcodeproj/project.pbxproj
xcrun simctl list devices available -j > "$out/devices.json"
id="$(/usr/bin/python3 - "$out/devices.json" <<'PY'
import json,sys,re
devices=json.load(open(sys.argv[1]))['devices']
options=[]
for runtime,items in devices.items():
    vers=re.search(r'iOS-(\d+)-(\d+)',runtime)
    if not vers or int(vers[1])<17: continue
    for item in items:
        if not item.get('isAvailable') or not item['name'].startswith('iPhone'): continue
        options.append((item.get('state')=='Booted',int(vers[1]),int(vers[2]), item['name'],item['udid']))
print(max(options)[-1] if options else '')
PY
)"
args=(-project ZaochangPocket.xcodeproj -scheme ZaochangPocket -configuration Debug -derivedDataPath "$PWD/.derived" -disableAutomaticPackageResolution CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO)
if [ -z "$id" ]; then
  echo "未找到 iOS 17 以上 iPhone 模拟器，仅试编译。" | tee "$out/no-simulator.txt"
  xcodebuild "${args[@]}" -destination 'generic/platform=iOS Simulator' build 2>&1 | tee "$out/build.log"
  exit 3
fi
destination="platform=iOS Simulator,id=$id"
xcodebuild "${args[@]}" -destination "$destination" -parallel-testing-enabled NO -resultBundlePath "$out/Tests.xcresult" test 2>&1 | tee "$out/test.log"
# Only a virtual iPhone is selected above. Preserve the user's device and signing settings.
xcrun simctl bootstatus "$id" -b
xcrun simctl install "$id" "$PWD/.derived/Build/Products/Debug-iphonesimulator/ZaochangPocket.app"
xcrun simctl launch "$id" com.zaochang.internal.pocket | tee "$out/launch.txt"
sleep 3
xcrun simctl io "$id" screenshot "$out/home.png"
echo "请在模拟器查看首页实拍，并亲手验证接手、改成 3 盏、二次导出。真机性能仍待实测。" | tee "$out/next.txt"
