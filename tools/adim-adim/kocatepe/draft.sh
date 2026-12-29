# draft.sh sahne... : hareketli taslak kareleri (dr/); biten kareleri atlar; bellek dolarsa bunlar önce kapanır, yeniden dener
S=/tmp/claude-0/s/220863451414/scratchpad; cd $S/ko; echo 1000 > /proc/self/oom_score_adj
for s in "$@"; do for d in 1 2 3; do ASSETS=$S/assets BNC=3 $S/bl/bin/python anim.py $s 36 5 12 dr 2>&1 | grep --line-buffered -E "^KUR|^KARE|Error|line [0-9]+, in" | grep --line-buffered -v CUEW; done; done; echo BITTI
