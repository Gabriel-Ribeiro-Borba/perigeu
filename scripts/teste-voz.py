import sys,time,torch,soundfile as sf
from voxcpm import VoxCPM
print('nucleos',torch.get_num_threads(),torch.backends.cpu.get_cpu_capability(),flush=True)
T='Cuba. Os Estados Unidos realizam exercícios militares perto da ilha. O governo cubano acusa os americanos de provocação e pede uma reunião na ONU.'
m=VoxCPM.from_pretrained("openbmb/VoxCPM2",load_denoiser=False);tm=m.tts_model;sr=tm.sample_rate
def go(n,p):
    torch.manual_seed(5);z=time.time();w=m.generate(text=T,reference_wav_path='content/voz/duda-ref.flac',cfg_value=2.0,inference_timesteps=p);d=time.time()-z;sf.write(f'saida-{n}.wav',w,sr);print(n,'audio %.1f tempo %.0f fator %.1f'%(len(w)/sr,d,d/(len(w)/sr)),flush=True)
modo=sys.argv[1]
if modo!='bf16':
    tm.float()
    tm.config.dtype='float32'
    for n in ('base_lm','residual_lm'): getattr(tm,n).setup_cache(1,tm.config.max_length,'cpu',torch.float32)
if modo=='q8':
    for n in ('base_lm','residual_lm','feat_decoder','feat_encoder'):
        if hasattr(tm,n): setattr(tm,n,torch.ao.quantization.quantize_dynamic(getattr(tm,n),{torch.nn.Linear},dtype=torch.qint8))
go(modo,6)
