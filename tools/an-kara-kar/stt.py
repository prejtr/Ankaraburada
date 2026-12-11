import sys,os
os.environ['HF_HUB_DISABLE_XET']='1'
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8')
for f in sys.argv[1:]:
    import subprocess,numpy as np
    a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    segs,_=m.transcribe(a,language='tr',word_timestamps=True)
    print(os.path.basename(f),'|',' '.join(w.word.strip()+f'({w.probability:.2f})' for s in segs for w in s.words if 'ar' in w.word.lower() or True))
