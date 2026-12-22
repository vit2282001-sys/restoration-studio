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
mkdir -p "$HOME/Applications"
target="$HOME/Applications/Restoration Studio.app"
if [[ -e "$target" ]]; then
  read -r -p "Приложение уже установлено. Заменить приложение (данные сохранятся)? [y/N] " answer
  [[ "$answer" == y || "$answer" == Y ]] || exit 0
  mv "$target" "$HOME/Applications/Restoration Studio (копия $(date +%Y%m%d-%H%M%S)).app"
fi
mv "$app" "$target"
echo "Готово: $target"
open "$target"
