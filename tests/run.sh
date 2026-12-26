#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node cli.mjs
node cli.mjs --real
node tests/check.mjs
node oracle.mjs
node tests/continuous.mjs
node tests/bench.mjs
if [ "${BROWSER_TESTS:-0}" = 1 ]; then node tests/browser.cjs; fi
