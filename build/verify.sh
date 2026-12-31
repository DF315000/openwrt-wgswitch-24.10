#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node --check packages/luci-app-wgswitch/htdocs/luci-static/resources/view/wgswitch/main.js
node build/ui-test.js
for f in lib.sh wgswitch wgswitch.init panel; do sh -n "packages/wgswitch/files/$f"; done
python3 build/ipk.py
cd releases
shasum -a 256 -c SHA256SUMS
