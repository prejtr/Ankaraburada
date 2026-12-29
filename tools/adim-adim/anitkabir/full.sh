# full.sh i : iki işlemden i. (0/1); biten kareleri atlar
S=/tmp/claude-0/s/220863451414/scratchpad; cd $S/ak
for s in tepe frig yol derz yapi tas toprak insaat veda final; do for d in 1 2; do PAR=$1/2 ASSETS=$S/assets FAST=1 BNC=4 $S/bl/bin/python anim.py $s 67 10 24 full 2>&1 | grep --line-buffered -E "^KUR|^KARE|Error|line [0-9]+, in" | grep --line-buffered -v CUEW; done; done; echo BITTI
