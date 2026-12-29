#!/bin/bash
# Запуск из корня репозитория. Нужны C++17 и FFmpeg с libx264, libvpx.
set -euo pipefail
out=b/design/defog
mkdir -p "$out"
tmp=$(mktemp -d)
trap 'rm -f "$tmp/render" "$tmp/lamp.rgb"; rmdir "$tmp"' EXIT
c++ -std=c++17 -O3 -Wall tools/defog/render.cpp -o "$tmp/render"
ffmpeg -loglevel error -i b/services/lamp.webp -f rawvideo -pix_fmt rgb24 "$tmp/lamp.rgb"
raw=(-loglevel error -y -f rawvideo -pixel_format rgb24 -video_size 1400x800 -framerate 30 -i -)
"$tmp/render" 5 < "$tmp/lamp.rgb" | ffmpeg "${raw[@]}" -frames:v 1 -q:v 4 "$out/clear.jpg"
"$tmp/render" < "$tmp/lamp.rgb" | ffmpeg "${raw[@]}" \
  -pix_fmt yuv420p -c:v libx264 -preset slow -crf 21 -movflags +faststart "$out/glass.mp4" \
  -pix_fmt yuv420p -c:v libvpx-vp9 -row-mt 1 -cpu-used 4 -crf 29 -b:v 0 "$out/glass.webm"
