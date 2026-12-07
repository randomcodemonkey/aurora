#!/bin/sh
# Build the catalog bundle. Uses a local sass if present, else the one
# installed at the home directory, so the repo needs no node_modules.
set -e
cd "$(dirname "$0")"

SASS=${SASS:-$(command -v sass || true)}
[ -n "$SASS" ] || SASS=node_modules/.bin/sass
[ -x "$SASS" ] || SASS=$HOME/node_modules/.bin/sass
[ -x "$SASS" ] || { echo "sass not found - set SASS=/path/to/sass" >&2; exit 1; }

mkdir -p catalog/assets
"$SASS" --no-source-map --quiet src/scss/aurora.scss catalog/assets/aurora.css
cp src/js/aurora.js catalog/assets/aurora.js

# Font Awesome Free (solid only): the stylesheet plus its webfont. The font url
# stays relative to the stylesheet so any base path keeps working.
FA=node_modules/@fortawesome/fontawesome-free
if [ -d "$FA" ]; then
  rm -rf catalog/assets/fa
  mkdir -p catalog/assets/fa
  {
    sed 's#\.\./webfonts/#fa/#' "$FA/css/fontawesome.css"
    sed 's#\.\./webfonts/#fa/#' "$FA/css/solid.css"
  } > catalog/assets/fontawesome.css
  cp "$FA/webfonts/fa-solid-900.woff2" catalog/assets/fa/
else
  echo "font-awesome not installed - run npm install" >&2
fi

echo "built catalog/assets/aurora.css + aurora.js + bg/ + fontawesome.css"
