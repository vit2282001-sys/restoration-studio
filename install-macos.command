#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ "$(uname -s)" != Darwin ]]; then
  echo "Установщик предназначен для macOS 13 Ventura или новее."
  exit 1
fi
if ! xcode-select -p >/dev/null 2>&1 || ! xcrun --find swiftc >/dev/null 2>&1; then
  echo "Установите инструменты разработчика Apple (бесплатно): xcode-select --install"
  xcode-select --install || true
  echo "После установки снова запустите этот файл."
  exit 1
fi
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
app="$tmp/Restoration Studio.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp App/Info.plist "$app/Contents/Info.plist"
if [[ "${STUDIO_WORKING_INSTALLATION:-0}" == 1 ]]; then
  /usr/libexec/PlistBuddy -c "Set CFBundleIdentifier com.restoration.studio.community" "$app/Contents/Info.plist"
fi
commit="$(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
if [[ "$commit" != unknown ]] && ! git diff --quiet HEAD -- App Resources install-macos.command; then commit="$commit+local"; fi
/usr/libexec/PlistBuddy -c "Add StudioCommit string $commit" "$app/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Add StudioBuilt string $(date -u +%FT%TZ)" "$app/Contents/Info.plist"
ditto Resources "$app/Contents/Resources"
if [[ -f Resources/icon.png ]]; then
  mkdir "$tmp/AppIcon.iconset"
  for n in 16 32 128 256 512; do
    sips -z "$n" "$n" Resources/icon.png --out "$tmp/AppIcon.iconset/icon_${n}x${n}.png" >/dev/null
    d=$((n*2))
    sips -z "$d" "$d" Resources/icon.png --out "$tmp/AppIcon.iconset/icon_${n}x${n}@2x.png" >/dev/null
  done
  iconutil -c icns "$tmp/AppIcon.iconset" -o "$app/Contents/Resources/AppIcon.icns"
fi
echo "Сборка приложения для ${STUDIO_ARCH:-$(uname -m)}…"
mkdir -p "$tmp/clang-cache" "$tmp/swift-cache"
xcrun clang++ -std=c++17 -O2 -fmodules-cache-path="$tmp/clang-cache" -target "${STUDIO_ARCH:-$(uname -m)}-apple-macos13.0" App/WordBinary.cpp -o "$app/Contents/MacOS/WordBinary"
codesign --force --sign - "$app/Contents/MacOS/WordBinary"
xcrun swiftc -module-cache-path "$tmp/swift-cache" -swift-version 5 -O -target "${STUDIO_ARCH:-$(uname -m)}-apple-macos13.0" -framework Cocoa -framework WebKit App/main.swift App/SourceImporter.swift App/ProfileFiles.swift -o "$app/Contents/MacOS/RestorationStudio"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
if [[ "${1:-}" == "--build-only" ]]; then
  mkdir -p build
  ditto -c -k --keepParent "$app" "build/Restoration-Studio-macOS.zip"
  exit 0
fi
target="/Applications/Restoration Studio.app"
if [[ -e "$target" ]]; then
  [[ ! -L "$target" && -x "$target/Contents/MacOS/RestorationStudio" ]] || exit 1
  oldID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$target/Contents/Info.plist")
  newID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Contents/Info.plist")
  [[ "$oldID" == "$newID" ]] || { echo "Профили установки различаются"; exit 1; }
  if pgrep -x RestorationStudio >/dev/null; then echo "Закройте Restoration Studio"; exit 1; fi
  read -r -p "Полная копия данных проверена? Заменить приложение? [y/N] " answer
  [[ "$answer" == y || "$answer" == Y ]] || exit 0
  backup=$(mktemp -d "$HOME/Downloads/Studio-Rollback.XXXXXX")
  ditto -c -k --keepParent "$target" "$backup/Previous.zip"
  ditto -x -k "$backup/Previous.zip" "$tmp/check"
  diff -qr "$target" "$tmp/check/Restoration Studio.app"
  mv "$target" "$tmp/previous"
  if ! mv "$app" "$target"; then mv "$tmp/previous" "$target"; exit 1; fi
else
  mv "$app" "$target"
fi
open "$target"
