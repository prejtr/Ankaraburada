#!/bin/bash
# kullanım: ./mix.sh demir  -> build/mix_demir.m4a
V=${1:-demir}; B=build
S=( "space 0.0 0.45" "whoosh 2.7 0.35" "wind 4.4 0.30" "whoosh 7.35 0.5" "crystal 9.3 0.35" "crystal 12.1 0.3" "whoosh 15.9 0.4" "wind 16.4 0.18" "impact 23.3 0.45" "whoosh 24.5 0.35" "melt 31.4 0.55" "whoosh 36.6 0.45" "impact 44.3 0.4" )
IN="-i $B/vo_$V.mp3 -i $B/music.mp3 -stream_loop 1 -i $B/sfx_rain.mp3"; FC=""; MIX=""
i=3
for s in "${S[@]}"; do set -- $s; IN="$IN -i $B/sfx_$1.mp3"; d=$(python3 -c "print(int($2*1000))")
  FC="$FC[$i:a]adelay=$d|$d,volume=$3[s$i];"; MIX="$MIX[s$i]"; i=$((i+1)); done
FC="$FC[0:a]adelay=300|300,volume=1.0,asplit=2[vo][sc];"
FC="$FC[1:a]volume=0.42,afade=t=out:st=46.6:d=1.4[mu];[mu][sc]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=500[mud];"
FC="$FC[2:a]atrim=0:6.2,adelay=37000|37000,volume=0.5,afade=t=in:st=37:d=0.4,afade=t=out:st=42.2:d=0.6[rn];"
FC="$FC[vo][mud][rn]${MIX}amix=inputs=$((i)):normalize=0,atrim=0:48,alimiter=limit=0.95[out]"
ffmpeg -loglevel error -y $IN -filter_complex "$FC" -map "[out]" -c:a aac -b:a 192k -ar 44100 $B/mix_$V.m4a && echo ok $V
