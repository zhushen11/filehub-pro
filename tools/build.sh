#!/usr/bin/env bash
# 把 assets/js/app.js 及其依赖打包成 assets/js/app.bundle.js（单请求）
# 改完 modules 后执行：bash tools/build.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ESBUILD:=npx --yes esbuild@0.24.0}"
$ESBUILD assets/js/app.js --bundle --format=esm --target=es2020 \
  --outfile=assets/js/app.bundle.js --log-level=warning
echo "已生成 assets/js/app.bundle.js"
