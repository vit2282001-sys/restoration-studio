#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
bash install-macos.command --build-only
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
ditto -x -k build/Restoration-Studio-macOS.zip "$stage"
codesign --verify --strict "$stage/Restoration Studio.app"
if [[ "${CI:-}" == "true" && "${GITHUB_ACTIONS:-}" == "true" ]]; then
  "$stage/Restoration Studio.app/Contents/MacOS/RestorationStudio" --test-reference | tee "$stage-check.log"
  grep -q 'Reference search OK' "$stage-check.log"
  grep -q 'Reference menu OK' "$stage-check.log"
  rm -f "$stage-check.log"
fi
ln -s /Applications "$stage/Applications"
out="$PWD/build/Restoration-Studio-2.4.4-$(uname -m).dmg"
hdiutil create -ov -format UDZO -srcfolder "$stage" -volname "Restoration Studio" "$out"
hdiutil verify "$out"
echo "$out"
if [[ -z "${CI:-}" ]]; then open -R "$out"; fi
