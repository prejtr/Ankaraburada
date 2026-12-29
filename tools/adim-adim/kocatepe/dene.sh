# dene.sh pct spp sahne... : bellek dolarsa önce bu kapanır, Anıtkabir render'ı etkilenmez
S=/tmp/claude-0/s/220863451414/scratchpad; cd $S/ko; echo 1000 > /proc/self/oom_score_adj; p=$1; q=$2; shift 2
for s in "$@"; do ASSETS=$S/assets BNC=3 timeout 280 /usr/bin/env python3 -c "
import subprocess,resource,sys
r=subprocess.run(['$S/bl/bin/python','shots.py','o','$p','$q','$s'],capture_output=True,text=True); t=r.stdout+r.stderr
print('\n'.join(l for l in t.splitlines() if ('CUEW' not in l) and (l.startswith(('OK','BİNA')) or 'Error' in l or 'line ' in l))); print('kod',r.returncode,'bellek MB',resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss//1024)"; done
