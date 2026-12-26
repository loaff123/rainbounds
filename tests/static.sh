#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir "$1"
cp .nojekyll index.html app.mjs engine.mjs io.mjs site.css hollister-2023.csv hollister-2024.csv central-park.csv LICENSE DATA.md "$1/"
