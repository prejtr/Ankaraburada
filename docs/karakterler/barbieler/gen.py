# usage: gen.py out.png W H seed promptfile [ref images...]
import sys,time,gc,torch
from PIL import Image
from diffusers import Flux2KleinPipeline
out,W,H,seed,pf,*refs=sys.argv[1:]
torch.set_num_threads(4); t=time.time()
def log(*a): print(round(time.time()-t),*a,flush=True)
P="model"; dt=torch.bfloat16
with torch.inference_mode():
    p=Flux2KleinPipeline.from_pretrained(P,transformer=None,vae=None,torch_dtype=dt)
    e=p.encode_prompt(prompt=open(pf).read().strip())[0]; log("encoded",tuple(e.shape))
    del p; gc.collect()
    p=Flux2KleinPipeline.from_pretrained(P,text_encoder=None,tokenizer=None,torch_dtype=dt); log("loaded")
    kw={"image":[Image.open(r).convert("RGB") for r in refs]} if refs else {}
    def cb(pipe,i,ts,k): log("step",i+1); return k
    im=p(prompt_embeds=e,width=int(W),height=int(H),num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator().manual_seed(int(seed)),callback_on_step_end=cb,**kw).images[0]
    im.save(out); log("saved",out)
