#!/bin/bash
# Kareler + ses → önizleme
set -e; cd "$(dirname "$0")"
ffmpeg -y -v error -framerate 30 -i build/kare/%04d.jpg -i build/ses.mp3 -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -t 14.6 -movflags +faststart build/onizleme.mp4
cp build/kare/0171.jpg build/kapak.jpg
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -show_entries format=size -of compact build/onizleme.mp4
