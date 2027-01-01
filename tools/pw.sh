#!/bin/sh
# Runs one browser test at a time (small machine, many helpers). Usage: tools/pw.sh script.mjs [args]
exec flock -w 900 /tmp/eb-chrome.lock timeout 300 node "$@"
