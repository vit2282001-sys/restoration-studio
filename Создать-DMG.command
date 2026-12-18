#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
bash Установить.command --build-only
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
ditto -x -k build/Restoration-Studio-macOS.zip "$stage"
codesign --verify --strict "$stage/Restoration Studio.app"
ln -s /Applications "$stage/Applications"
out="$PWD/build/Restoration-Studio-1.7.0-$(uname -m).dmg"
hdiutil create -ov -format UDZO -srcfolder "$stage" -volname "Restoration Studio" "$out"
hdiutil verify "$out"
echo "$out"
if [[ -z "${CI:-}" ]]; then open -R "$out"; fi
