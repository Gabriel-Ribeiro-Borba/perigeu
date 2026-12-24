import sys,time,torch,soundfile as sf
from qwen_tts import Qwen3TTSModel
modo=sys.argv[1]; torch.set_num_threads(int(sys.argv[2]) if len(sys.argv)>2 else torch.get_num_threads()); print('nucleos',torch.get_num_threads(),torch.backends.cpu.get_cpu_capability(),flush=True)
R="Bom dia, gente! Que notícia boa de contar... Hoje cedo, o presidente recebeu a primeira-ministra em Brasília, e os dois, finalmente, chegaram a um acordo. E olha, isso mexe diretamente com a sua vida, viu? O gás de cozinha pode ficar mais barato já em janeiro. Quer entender como? Então fica aqui comigo no Perigeu, que eu te conto tudinho."
z=time.time();m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-0.6B-Base",device_map="cpu",dtype=torch.bfloat16 if modo=='bf16' else torch.float32)
p=m.create_voice_clone_prompt(ref_audio='content/voz/duda.flac',ref_text=R);print('abriu em %.0f'%(time.time()-z),flush=True)
for t in ("Cuba. Os Estados Unidos realizam exercícios militares perto da ilha. O governo cubano acusa os americanos de provocação e pede uma reunião na ONU.","Bom dia! Aqui é o Perigeu, com as principais notícias do mundo."):
    z=time.time();w,sr=m.generate_voice_clone(text=t,language="Portuguese",voice_clone_prompt=p);d=time.time()-z;print(modo,'audio %.1f tempo %.0f fator %.1f'%(len(w[0])/sr,d,d/(len(w[0])/sr)),flush=True)
