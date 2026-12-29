# mix.sh ses.mp3 fxdizini cikti.wav
V=$1; X=$2; O=$3
#   ad baslangic seviye(dB) sure
L="ruzgar:0:-32:7.3 kazi:7.5:-27:3 pop:12.9:-31:0.6 pop:13.3:-31:0.6 pop:13.7:-31:0.6 pop:14.1:-31:0.6 tasdiz:15.4:-29:4.8 otur:21.6:-31:1 otur:22.3:-32:1 otur:23.0:-33:1 adim:20.2:-32:3.7 adim:23.95:-28:6.8 tasdiz:31.0:-30:2.6 yuksel:33.7:-30:2.2 otur:35.8:-28:1 salon:36.3:-36:3.3 tas:38.4:-25:1.6 topr:39.7:-26:3.3 insaat:43.0:-29:2.05 ruzgar:45.05:-33:4.55 adim:45.2:-33:4.2 kus:49.6:-34:5.6 ruzgar:51.5:-36:6"
A="-i $V"; F="[0:a]aresample=48000,apad=whole_dur=57.5[v];"; M="[v]"; i=1
for e in $L; do IFS=: read n s g d <<< "$e"
 I=$(ffmpeg -hide_banner -i $X/$n.mp3 -af volumedetect -f null - 2>&1 | grep mean_volume | grep -oE '\-?[0-9.]+ dB' | cut -d' ' -f1); G=$(python3 -c "print($g-($I))"); fo=$(python3 -c "print(max(0,$d-.4))"); ms=$(python3 -c "print(int($s*1000))")
 A="$A -t $d -i $X/$n.mp3"; F="$F[$i:a]aresample=48000,aformat=channel_layouts=stereo,volume=${G}dB,alimiter=limit=.16:level=0,afade=t=in:d=0.05,afade=t=out:st=$fo:d=0.4,adelay=$ms:all=1[x$i];"; M="$M[x$i]"; i=$((i+1)); done
ffmpeg -v error -y $A -filter_complex "$F${M}amix=inputs=$i:normalize=0:duration=first,loudnorm=I=-15:TP=-1.5" -ar 48000 -t 57.5 $O
