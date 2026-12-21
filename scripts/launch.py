"""Mix the launch cut from 16 local voice takes and an original 120 BPM cue."""
from pathlib import Path
import subprocess as sp
import sys
import numpy as np
from scipy.io.wavfile import read,write
from instruments import sr,add,pad,hit,gust,bell,mix,noise,tau
folder=Path('out/launch')
durations=[5,6,7,7,8,7,7,7,2,8,9,10,9,8,14,8]
length=sum(durations)
starts=np.cumsum([0]+durations[:-1])
lines=Path('docs/launch.txt').read_text(encoding='utf8').splitlines()
def stamp(x):
 m=round(x*1000)
 return f'00:{m//60000:02d}:{(m//1000)%60:02d}.{m%1000:03d}'
def voice():
 stem=np.zeros(sr*length,dtype=np.float32)
 cues=['WEBVTT','']
 for i,(l,d,start) in enumerate(zip(lines,durations,starts)):
  if i==8:continue
  file=folder/f'{i}.wav'
  rate,x=read(file)
  # Leave air around the pull-up, the replay and the final reveal.
  room=d-[.24,.32,.38,.45,.48,.45,.35,.3,.34,.34,.32,2.1,2.6,.38,7.8,.74][i]
  factor=max(1.09,len(x)/rate/room)
  shift=1.044 if i<4 else 1.03
  filters=f'highpass=f=78,asetrate={round(rate*shift)},aresample={sr},atempo={factor/shift},equalizer=f=3200:t=q:w=1:g=2,loudnorm=I=-16:TP=-2.5:LRA=6'
  v=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(file),'-af',filters,'-ar',str(sr),'-ac','1','-f','f32le','-']),dtype='<f4')
  begin=start+.08
  index=round(begin*sr)
  if len(v)/sr>d-.12:raise ValueError(i)
  stem[index:index+len(v)]=v
  words=l.split()
  cuts=[0]
  while len(words)-cuts[-1]>8:
   k=cuts[-1]
   cuts.append(min(range(k+4,min(k+9,len(words)-1)),key=lambda j:abs(j-k-6)-(3 if words[j-1][-1] in '.,?!' else 0)))
  cuts.append(len(words))
  for a,b in zip(cuts,cuts[1:]):
   cues.extend([stamp(begin+len(v)/sr*a/len(words))+' --> '+stamp(begin+len(v)/sr*b/len(words)),' '.join(words[a:b]),''])
 Path('docs/launch.vtt').write_text(chr(10).join(cues),encoding='utf8')
 write(folder/'speech.wav',sr,(np.clip(stem,-1,1)*32767).astype('<i2'))
 return stem
def beat():
 # Four beat bars, drum breaks on the seam reveal and rewind.
 for j in range(61):
  a=j*2
  if 10<=a<14 or a==86:continue
  key=[38,38,34,36,38,41,36,33][j%8]
  if a>=104:key=[34,36,38,41][j%4]
  lead=key+12
  intensity=.65 if 14<=a<30 or 66<=a<76 else 1
  pad(a,key,3.5,.20*intensity,-.21)
  pad(a,lead+7,3.25,.078,.35)
  if a>=74:pad(a,lead+12,3,.086,-.45)
  for b in [0,.75,1.5]:
   hit(a+b,.66*intensity if b==0 else .28*intensity)
  for k in range(8):
   t=np.arange(sr//6)/sr
   if k in [2,6]:
    add(a+k*.25,noise(t,800,5400)*np.exp(-29*t)*.092*intensity)
   if k%2:
    add(a+k*.25,noise(t,7400,13200)*np.exp(-61*t)*.04*intensity,.43*(-1)**j)
   if k in [0,3,6] or (j%4==3 and k==7):
    n=lead+[0,7,12,7][[0,3,6,7].index(k)]
    t=np.arange(sr//3)/sr
    f=440*2**((n-69)/12)
    ph=t*tau*f
    tone=np.tanh(1.9*np.sin(ph)+.62*np.sin(ph*2))
    add(a+.25*k,.19*intensity*tone*(1-np.exp(-170*t))*np.exp(-12*t),.4*(-1)**k)
  if j%4 in [0,2] and j<58:
   bell(a,lead+24,.115,.52)
   bell(a+.75,lead+19,.076,-.52)
 for x in [1.38,2.57,3.92,5,9.48,18,19.09,20.18,21.25,23.03,29.67,33,33.72,34.44,37.42,42.94,50.59,56,59.7,62.29,73,75.4,84.4,94.8,97.25,106.15,110,114,118.44]:
  gust(x-.04,.64,.18)
  hit(x,.91)
 for x in [2.4,6,7.6,15,23.6,65.3,70,72.7,75.2,80,81.7,83.8,85.5,89.7,92,94.1,106,111.7,117.6,120.4]:
  gust(x,1.21,.2)
 # Reverse pitch sweep over the actual reverse playback.
 t=np.arange(round(1.4*sr))/sr
 add(83,.105*np.sin(tau*(180*t+425*t*t))*np.sin(np.pi*t/1.4)**2)
 for t0 in [9.56,11.1,37.6,105.02]:
  t=np.arange(sr//3)/sr
  add(t0,.25*np.sin(tau*(580*t-3100*t*t))*np.exp(-20*t))
 for x in (4,43,84,108,119):
  t=np.arange(2*sr)/sr
  phase=tau*(56*t+6*np.sin(2*t))
  y=np.tanh(1.4*np.sin(phase)+.67*np.sin(2.07*phase)+noise(t,95,540)*.66)
  add(x,.16*y*np.sin(np.pi*t/2)**2)
 music=np.tanh(mix[:sr*length]*1.1)
 write(folder/'beats.wav',sr,(music*32767).astype('<i2'))
if '--beat' in sys.argv:
 beat()
 sys.exit()
if not (folder/'beats.wav').exists():beat()
stem=voice()
_,music=read(folder/'beats.wav')
from scipy.ndimage import maximum_filter1d,uniform_filter1d
envelope=maximum_filter1d(abs(stem),sr//2)
duck=uniform_filter1d(np.clip(envelope*8,0,1),sr//4)
gain=(.47-.26*duck)*np.clip((len(stem)-np.arange(len(stem)))/(sr*.68),0,1)
out=music/32768*gain[:,None]+stem[:,None]
write(folder/'master.wav',sr,(np.clip(out,-.95,.95)*32767).astype('<i2'))
if '--mix' not in sys.argv:
 sp.run(['ffmpeg','-v','error','-y','-i',str(folder/'silent.mp4'),'-i',str(folder/'master.wav'),'-i','docs/launch.vtt','-c:v','copy','-c:a','aac','-b:a','192k','-c:s','mov_text','-metadata:s:s:0','language=eng','-disposition:s:0','0','-movflags','+faststart',str(folder/'launch.mp4')],check=True)
