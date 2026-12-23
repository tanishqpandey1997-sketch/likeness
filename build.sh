#!/bin/sh
# Copies the shared files into the landing page and packs the extension for download.
cd "$(dirname "$0")" || exit 1
mkdir -p site/fonts
cp engine.js design.js marks.js face.js panel.js samples.js tokens.css face.css panel.css site/
cp fonts/* site/fonts/
cp icons/icon.svg site/icon.svg
cp video/likeness-3d-voice-1080p.mp4 site/film/likeness.mp4   # the film on the page
rm -f site/likeness.zip
rm -rf .pack && mkdir -p .pack/likeness && cp -R manifest.json ./*.js ./*.css popup.html icons fonts README.md .pack/likeness/
(cd .pack && zip -qr ../site/likeness.zip likeness -x '*.DS_Store') && rm -rf .pack
ls -lh site/likeness.zip
