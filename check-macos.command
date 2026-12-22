#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ "$(uname -s)" != Darwin ]]; then echo "Нужна macOS 13 или новее."; exit 1; fi
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
echo "Компиляция нативного теста импорта…"
mkdir -p "$tmp/clang-cache" "$tmp/swift-cache"
xcrun clang++ -std=c++17 -O2 -fmodules-cache-path="$tmp/clang-cache" App/WordBinary.cpp -o "$tmp/WordBinary"
xcrun swiftc -module-cache-path "$tmp/swift-cache" -swift-version 5 -O -target "$(uname -m)-apple-macos13.0" App/SourceImporter.swift Tests/native-test.swift -o "$tmp/native-test"
echo "Проверка большого DOCX, полноты текста, UTF-8, привязки файла и RTF…"
"$tmp/native-test"
xcrun swiftc -module-cache-path "$tmp/swift-cache" -swift-version 5 App/SourceImporter.swift App/ProfileFiles.swift Tests/profile-files.swift -o "$tmp/profile-test"
"$tmp/profile-test"
echo "Нативные тесты прошли. Для проверки Word откройте паспорт в приложении."
