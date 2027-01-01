import sys,os,subprocess,numpy as np
from concurrent.futures import ThreadPoolExecutor
os.environ['HF_HUB_DISABLE_XET']='1'
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2,num_workers=2)
def r(f):
    a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    return os.path.basename(f)+' | '+' '.join(s.text.strip() for s in m.transcribe(a,language='tr')[0])
with ThreadPoolExecutor(2) as p:
    for x in p.map(r,sys.argv[1:]): print(x,flush=True)
