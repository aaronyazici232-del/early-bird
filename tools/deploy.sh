#!/bin/sh
# Builds the web page into ../eb-site (branch gh-pages) and publishes it.  tools/deploy.sh "what changed"
# Every build lives in its own folder, so a phone never mixes old and new files. index.html checks version.json.
set -e
SRC=$(cd "$(dirname "$0")/.." && pwd); SITE=${SITE:-$SRC/../eb-site}; BUILD=$(date +%m%d%H%M%S)
cd "$SITE"; git fetch -q origin gh-pages:refs/remotes/origin/gh-pages; git checkout -q -B gh-pages refs/remotes/origin/gh-pages
rm -rf b js css nettest.html check.html index.html; mkdir -p "b/$BUILD" icons; cp -r "$SRC/js" "$SRC/css" "$SRC/fonts" "b/$BUILD/"; cp "$SRC"/icons/*.png icons/; cp "$SRC/manifest.webmanifest" .; touch .nojekyll
PRE=$(cd "$SRC" && find js -name '*.js' | sort | sed "s|.*|<link rel=\"modulepreload\" href=\"b/$BUILD/&\">|" | tr -d '\n')
sed -e "s|content=\"dev\"|content=\"$BUILD\"|" -e "s|href=\"css/|href=\"b/$BUILD/css/|g" -e "s|src=\"js/main.js\"|src=\"b/$BUILD/js/main.js\"|" -e "s|</head>|$PRE</head>|" "$SRC/index.html" > index.html
printf '{"build":"%s"}' "$BUILD" > version.json
cat > README.md <<R
# Early Bird
Birds against worms, a multiplayer tower defense for phones. Play it: https://aaronyazici232-del.github.io/early-bird/
This branch is the finished web page. The source is in the main branch.
R
git add -A; git commit -qm "${1:-Update the game}"; git push -q origin gh-pages; echo "published build $BUILD"
