# mix.sh ses.mp3 fxdizini cikti.wav
V=$1; X=$2; O=$3
#   ad baslangic seviye(dB) sure
L="sehir:0:-34:3.95 kalem:4.1:-31:2.6 pop:6.3:-32:0.6 pop:6.7:-32:0.6 insaat:7.95:-32:2 cokus:12.75:-26:1.95 yuksel:17.3:-30:2.2 tas:20.9:-32:1.3 otur:23.95:-27:1 otur:24.9:-30:0.9 otur:25.2:-30:0.9 otur:25.45:-31:0.9 otur:26.2:-31:0.7 yuksel:27.1:-31:2.4 asansor:30.7:-32:2.9 pop:34.1:-34:0.5 pop:34.5:-34:0.5 pop:34.9:-34:0.5 pop:35.25:-34:0.5 topr:37.6:-28:2.0 topr:40.3:-29:1.5 insaat:42.0:-31:1.9 saf:44.0:-32:3.8 kus:47.9:-35:5.4 sehir:49.9:-37:5"
A="-i $V"; F="[0:a]aresample=48000,apad=whole_dur=55.5[v];"; M="[v]"; i=1
for e in $L; do IFS=: read n s g d <<< "$e"
 I=$(ffmpeg -hide_banner -i $X/$n.mp3 -af volumedetect -f null - 2>&1 | grep mean_volume | grep -oE '\-?[0-9.]+ dB' | cut -d' ' -f1); G=$(python3 -c "print($g-($I))"); fo=$(python3 -c "print(max(0,$d-.4))"); ms=$(python3 -c "print(int($s*1000))")
 A="$A -t $d -i $X/$n.mp3"; F="$F[$i:a]aresample=48000,aformat=channel_layouts=stereo,volume=${G}dB,alimiter=limit=.16:level=0,afade=t=in:d=0.05,afade=t=out:st=$fo:d=0.4,adelay=$ms:all=1[x$i];"; M="$M[x$i]"; i=$((i+1)); done
ffmpeg -v error -y $A -filter_complex "$F${M}amix=inputs=$i:normalize=0:duration=first,loudnorm=I=-15:TP=-1.5" -ar 48000 -t 55.5 $O
