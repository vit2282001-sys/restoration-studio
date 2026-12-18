#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
xcrun swiftc -swift-version 5 -O App/LocalEditor.swift Tests/local-smoke.swift -o "$tmp/test"
"$tmp/test" "$@"
