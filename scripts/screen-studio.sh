#!/usr/bin/env bash
# Free "Screen Studio" style post-processor using ffmpeg (0 USD).
# Usage: bash scripts/screen-studio.sh /path/to/raw-recording.mov [output-name]
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: bash scripts/screen-studio.sh <input-video.mov> [output-prefix]"
  exit 1
fi

INPUT="$1"
PREFIX="${2:-styled-demo}"
OUT_DIR="$(cd "$(dirname "$0")/.." && pwd)/assets"
FFMPEG_BIN="${FFMPEG_PATH:-$(cd "$(dirname "$0")/../.." && pwd)/portfolio-ops/node_modules/ffmpeg-static/ffmpeg}"
if [ ! -x "$FFMPEG_BIN" ]; then
  FFMPEG_BIN="ffmpeg"
fi
mkdir -p "$OUT_DIR"

OUT_MP4="$OUT_DIR/${PREFIX}.mp4"
OUT_GIF="$OUT_DIR/${PREFIX}.gif"
TMP_PALETTE="$(mktemp /tmp/palette.XXXXXX.png)"
trap 'rm -f "$TMP_PALETTE"' EXIT

# Adds dark slate gradient padding, crisp 1280x720 framing, 1.3x pacing boost, and faststart MP4
"$FFMPEG_BIN" -y -i "$INPUT" \
  -filter_complex "\
    color=c=#0b1020:s=1280x720:r=30[bg]; \
    [0:v]setpts=PTS/1.3,fps=30,scale=1160:620:force_original_aspect_ratio=decrease:flags=lanczos,pad=iw+4:ih+4:2:2:color=#334155[fg]; \
    [bg][fg]overlay=(W-w)/2:(H-h)/2:shortest=1[out]" \
  -map "[out]" -an -c:v libx264 -pix_fmt yuv420p -crf 19 -movflags +faststart "$OUT_MP4"

"$FFMPEG_BIN" -y -i "$OUT_MP4" \
  -vf "fps=15,scale=860:-1:flags=lanczos,palettegen=max_colors=160" "$TMP_PALETTE"

"$FFMPEG_BIN" -y -i "$OUT_MP4" -i "$TMP_PALETTE" \
  -lavfi "fps=15,scale=860:-1:flags=lanczos [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=4" "$OUT_GIF"

echo "✅ Created Screen-Studio styled outputs:"
echo "   MP4 (Reddit/LinkedIn): $OUT_MP4"
echo "   GIF (GitHub/Dev.to):   $OUT_GIF"
