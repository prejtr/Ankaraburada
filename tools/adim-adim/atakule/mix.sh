# mix.sh ses.mp3 fxdizini cikti.wav
V=$1; X=$2; O=$3
#   ad baslangic seviye(dB) sure
L="kus:0:-31:5.6 yuksel:5.4:-27:2.4 insaat:8.9:-31:5 yuksel:15.9:-28:2.4 sehir:13.8:-34:6 otur:20.85:-27:1 pop:21.4:-30:0.6 pop:21.8:-30:0.6 pop:22.2:-30:0.6 otur:24.0:-28:1 pop:24.8:-30:0.6 pop:25.1:-30:0.6 pop:25.4:-30:0.6 pop:25.8:-30:0.6 kafe:24.2:-33:9 don:30.0:-29:4 pop:35.1:-30:0.6 pop:35.5:-30:0.6 pop:35.9:-30:0.6 sehir:33.9:-34:4.3 yikim:38.65:-25:2.5 yuksel:40.8:-27:2.2 asansor:43.0:-29:3 kus:45.6:-33:3.2 cirr:48.7:-31:7.9"
A="-i $V"; F="[0:a]aresample=48000,apad=whole_dur=56.6[v];"; M="[v]"; i=1
for e in $L; do IFS=: read n s g d <<< "$e"
 I=$(ffmpeg -hide_banner -i $X/$n.mp3 -af volumedetect -f null - 2>&1 | grep mean_volume | grep -oE '\-?[0-9.]+ dB' | cut -d' ' -f1); G=$(python3 -c "print($g-($I))"); fo=$(python3 -c "print(max(0,$d-.4))"); ms=$(python3 -c "print(int($s*1000))")
 A="$A -t $d -i $X/$n.mp3"; F="$F[$i:a]aresample=48000,aformat=channel_layouts=stereo,volume=${G}dB,alimiter=limit=.16:level=0,afade=t=in:d=0.05,afade=t=out:st=$fo:d=0.4,adelay=$ms:all=1[x$i];"; M="$M[x$i]"; i=$((i+1)); done
ffmpeg -v error -y $A -filter_complex "$F${M}amix=inputs=$i:normalize=0:duration=first,loudnorm=I=-15:TP=-1.5" -ar 48000 -t 56.6 $O
