#!/bin/bash
set -eo pipefail
cd "$(dirname "$0")"
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
[[ -x "$BLENDER" ]] || { echo "Blender not found: $BLENDER"; exit 1; }
mkdir -p output
PYTHONUNBUFFERED=1 "$BLENDER" -b --python-exit-code 1 --python prepare.py -- "$@" 2>&1 | tee output/blender.log
