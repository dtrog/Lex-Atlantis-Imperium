#!/usr/bin/env bash
# Generates the lightweight gallery thumbnails used by the in-game Illustrated
# Atlas and ArtPlateStrip panels. Keeps the 97-tile grid responsive without
# touching the full-resolution plates used by the lightbox and screen banners.
#
# Requires macOS sips. Run after adding or replacing a plate in src/assets/images:
#   ./scripts/generate-artwork-thumbnails.sh
set -euo pipefail
cd "$(dirname "$0")/../src/assets/images"
mkdir -p thumbs
count=0
for f in *.jpg *.jpeg *.png *.webp; do
  [ -e "$f" ] || continue
  # sips -Z 560 upscales a plate smaller than 560 px (e.g. 269x360) and the
  # thumbnail then becomes heavier than its full plate. Only shrink when the
  # plate is larger than the budget; otherwise just recompress it lighter.
  w=$(sips -g pixelWidth "$f" | awk '/pixelWidth/ {print $2}')
  h=$(sips -g pixelHeight "$f" | awk '/pixelHeight/ {print $2}')
  if [ "$w" -gt 560 ] || [ "$h" -gt 560 ]; then
    case "$f" in
      *.jpg|*.jpeg) sips -Z 560 -s format jpeg -s formatOptions 62 "$f" --out "thumbs/$f" >/dev/null ;;
      *) sips -Z 560 "$f" --out "thumbs/$f" >/dev/null ;;
    esac
  else
    case "$f" in
      *.jpg|*.jpeg) sips -s format jpeg -s formatOptions 62 "$f" --out "thumbs/$f" >/dev/null ;;
      *.png) python3 - "$f" "thumbs/$f" <<'PY'
import sys
from PIL import Image
im = Image.open(sys.argv[1])
im.load()
im.save(sys.argv[2], optimize=True)
PY
        ;;
      *) sips "$f" --out "thumbs/$f" >/dev/null ;;
    esac
  fi
  count=$((count + 1))
done
echo "Generated $count thumbnails in src/assets/images/thumbs/"
