#!/bin/sh
# Saves the whole source to the main branch on GitHub.  tools/save.sh "what changed"
set -e
SRC=$(cd "$(dirname "$0")/.." && pwd); SITE=${SITE:-$SRC/../eb-site}; W=$(mktemp -d)/main
cd "$SITE"; git fetch -q origin main:refs/remotes/origin/main; git worktree prune; git worktree add -q -B main "$W" refs/remotes/origin/main
cd "$W"; git rm -rq --ignore-unmatch . ; git -C "$SRC" archive HEAD | tar x; git add -A; git diff --cached --quiet || git commit -qm "${1:-Save the source}"; git push -q origin main; git log --oneline | head -1; cd "$SITE"; git worktree remove --force "$W"
