#!/usr/bin/env bash
# Generates the lightweight gallery thumbnails used by the in-game Illustrated
# Atlas and ArtPlateStrip panels. Keeps the 91-tile grid responsive without
# touching the full-resolution plates used by the lightbox and screen banners.
#
# Requires macOS sips. Run after adding or replacing a plate in src/assets/images:
#   ./scripts/generate-artwork-thumbnails.sh
set -euo pipefail
cd "$(dirname "$0")/../src/assets/images"
mkdir -p thumbs
count=0
for f in *.jpg; do
  sips -Z 560 -s format jpeg -s formatOptions 62 "$f" --out "thumbs/$f" >/dev/null
  count=$((count + 1))
done
echo "Generated $count thumbnails in src/assets/images/thumbs/"
