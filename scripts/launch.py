"""Mix the launch cut from local voice takes and an original 120 BPM cue."""
from pathlib import Path
import subprocess as sp
import sys, os
import numpy as np
from scipy.io.wavfile import read,write
from instruments import sr,add,pad,hit,gust,bell,mix,noise,tau
cut='--cut' in sys.argv
folder=Path('out/cut' if cut else 'out/launch')
captions='docs/launch.vtt' if cut else 'docs/previous.vtt'
durations=[5,6,7,7,8,7,7,7,2,8,9,10,9,8,14,8]
length=sum(durations)
starts=np.cumsum([0]+durations[:-1])
lines=Path('docs/launch.txt' if cut else 'docs/previous.txt').read_text(encoding='utf8').splitlines()
def stamp(x):
 m=round(x*1000)
 return f'00:{m//60000:02d}:{(m//1000)%60:02d}.{m%1000:03d}'
def voice():
 stem=np.zeros(sr*length,dtype=np.float32)
 cues=['WEBVTT','']
 schedule=[(i,start,d) for i,(start,d) in enumerate(zip(starts,durations)) if i!=8]
 if cut:
  # Anchor the lines to the reveal, three build steps, dive and replay.
  times=[0,7.15,12.05,19.86,26,32,40,48,55,62,69,75,82.33,90]
  schedule=[(i,a,b-a) for i,(a,b) in enumerate(zip(times,times[1:]))]
  boundaries=[[6,12],[8],[4,9],[6],[7,12],[5,11],[5,10,15],[5,12],[3,11],
              [4,12],[7],[6],[8,15]]
  if len(lines)!=len(schedule):raise ValueError('Expected 13 narration lines')
 for j,(i,start,d) in enumerate(schedule):
  l=lines[j if cut else i]
  file=folder/'lines'/f'{j}.wav' if cut else folder/f'{i}.wav'
  rate,x=read(file)
  # Leave air around the pull-up, the replay and the final reveal.
  room=d if cut else d-[.24,.32,.38,.45,.48,.45,.35,.3,.34,.34,.32,2.1,2.6,.38,7.8,.74][i]
  factor=max(1.09,len(x)/rate/room)
  shift=1.044 if i<4 else 1.03
  src=str(file)
  if cut:
   # Trim dead air, leaving a short breath between phrases.
   from scipy.ndimage import maximum_filter1d
   peak=maximum_filter1d(np.abs(x.astype(float)),round(rate*.06))
   quiet=peak<max(peak)*.018
   edges=np.flatnonzero(np.diff(np.r_[False,quiet,False].astype(int))).reshape(-1,2)
   keep=np.ones(len(x),bool)
   for a,b in edges:
    if b-a>rate*.4:
     keep[a+int(rate*.10):b-int(rate*.10)]=False
   x=x[keep]
   src=str(folder/'trim.wav')
   write(src,rate,x)
   factor=max(1.06,len(x)/rate/(d-.24))
   shift=1.012
   print(j,round(factor,2),flush=True)
  filters=f'highpass=f=78,asetrate={round(rate*shift)},aresample={sr},atempo={factor/shift},equalizer=f=3200:t=q:w=1:g=2,loudnorm=I=-16:TP=-2.5:LRA=6'
  v=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',src,'-af',filters,'-ar',str(sr),'-ac','1','-f','f32le','-']),dtype='<f4')
  begin=start+.08
  index=round(begin*sr)
  if len(v)/sr>d-.12:raise ValueError(i)
  stem[index:index+len(v)]=v
  words=l.replace('Tripo2Dragon','Tripo to Dragon').replace('28 bones','twenty eight bones').split()
  cuts=[0]
  while len(words)-cuts[-1]>8:
   k=cuts[-1]
   cuts.append(min(range(k+4,min(k+9,len(words)-1)),key=lambda j:abs(j-k-6)-(3 if words[j-1][-1] in '.,?!' else 0)))
  if cut and boundaries[j][-1]<len(words):
   cuts=[0]+boundaries[j]
  cuts.append(len(words))
  for a,b in zip(cuts,cuts[1:]):
   first=begin+len(v)/sr*a/len(words)
   last=begin+len(v)/sr*b/len(words)
   if cut and b==len(words): last=min(start+d-.02,max(last+.12,first+1.05))
   caption=' '.join(words[a:b]).replace('Tripo to Dragon','Tripo2Dragon').replace('twenty eight','28').replace('Hold shift','Hold Shift')
   if cut and len(caption)>37:
    tokens=caption.split()
    split=min(range(1,len(tokens)),key=lambda i:abs(len(' '.join(tokens[:i]))-len(caption)/2))
    caption=' '.join(tokens[:split])+chr(10)+' '.join(tokens[split:])
   cues.extend([stamp(first)+' --> '+stamp(last),caption,''])
 Path(captions).write_text(chr(10).join(cues),encoding='utf8')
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
 for x in ([1.38,2.58,4,8,9.92,10.68,11.44,12.2,16.62,18.42,20,23,26,28.35,32,35.27,40,41.93,44.45,48,50.4,55,58.8,62,69,72.4,82.4,92.5,95.2,97.38,103.8,108.1,114.7,117.2] if cut else [1.38,2.57,3.92,5,9.48,18,19.09,20.18,21.25,23.03,29.67,33,33.72,34.44,37.42,42.94,50.59,56,59.7,62.29,73,75.4,84.4,94.8,97.25,106.15,110,114,118.44]):
  gust(x-.04,.64,.18)
  hit(x,.91)
 for x in [2.4,6,7.6,15,23.6,65.3,70,72.7,75.2,80,81.7,83.8,85.5,89.7,92,94.1,106,111.7,117.6,120.4]:
  gust(x,1.21,.2)
 # Reverse pitch sweep over the actual reverse playback.
 t=np.arange(round(1.4*sr))/sr
 add(81.25 if cut else 83,.105*np.sin(tau*(180*t+425*t*t))*np.sin(np.pi*t/1.4)**2)
 for t0 in ([6.25,52.9] if cut else [9.56,11.1,37.6,105.02]):
  t=np.arange(sr//3)/sr
  add(t0,.25*np.sin(tau*(580*t-3100*t*t))*np.exp(-20*t))
 for x in (4,43,84,108,119):
  t=np.arange(2*sr)/sr
  phase=tau*(56*t+6*np.sin(2*t))
  y=np.tanh(1.4*np.sin(phase)+.67*np.sin(2.07*phase)+noise(t,95,540)*.66)
  add(x,.16*y*np.sin(np.pi*t/2)**2)
 if cut:
  for at in (13.62,19.72):
   t=np.arange(sr//10)/sr
   for delay,freq in [(0,1560),(.066,850)]:
    add(at+delay,(np.sin(t*tau*freq)+noise(t,2200,7100)*.64)*np.exp(-165*t)*.46)
  for i,key in enumerate([62,69,74]):bell(18.41+i*.09,key,.26,.12)
  for k in range(6):hit(14+k*.436,.38)
  # Air pressure under the pilot camera and a low rush through the pull-up.
  for a,b in [(0,8),(20,26),(46,50),(59,70),(70,80),(82,90),(90,100),(100,114),(114,122)]:
   t=np.arange((b-a)*sr)/sr
   for pan in (-.88,.88):
    add(a,.044*noise(t,90,1460)*np.sin(np.pi*t/(b-a))**.45,pan)
  for at in [61.1,64.7,68.3,74,76.9,84.6,87.6,102.2,108.9,111.2]:
   gust(at,1.66,.25)
   hit(at,.65)
  gust(75.4,4,.34);gust(85.4,3.6,.24)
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
gain=((.36-.245*duck) if cut else (.47-.26*duck))*np.clip((len(stem)-np.arange(len(stem)))/(sr*.68),0,1)
out=music/32768*gain[:,None]+stem[:,None]
write(folder/'master.wav',sr,(np.clip(out,-.95,.95)*32767).astype('<i2'))
if cut and '--mix' not in sys.argv:
 from captions import social
 social(captions,folder/'film.ass')
 sp.run(['node','scripts/film.mjs',os.environ['FLIGHT'],'recorded'],check=True)
 sp.run([sys.executable,'scripts/flight-sound.py'],check=True)
 sp.run(['ffmpeg','-v','error','-y','-i',str(folder/'silent.mp4'),'-i','out/recorded.mp4',
         '-i','out/cinema/sound.wav','-filter_complex',
         '[0:v]trim=end_frame=2700,setpts=PTS-STARTPTS,ass=out/cut/film.ass[a];[a][1:v]concat=n=2:v=1:a=0[v]',
         '-map','[v]','-map','2:a','-r','30','-c:v','libx264','-preset','fast','-crf','17',
         '-c:a','aac','-b:a','256k','-movflags','+faststart',str(folder/'film.mp4')],check=True)
elif '--mix' not in sys.argv:
 sp.run(['ffmpeg','-v','error','-y','-i',str(folder/'silent.mp4'),'-i',str(folder/'master.wav'),'-i',captions,'-c:v','copy','-c:a','aac','-b:a','192k','-c:s','mov_text','-metadata:s:s:0','language=eng','-disposition:s:0','0','-movflags','+faststart',str(folder/('film.mp4' if cut else 'launch.mp4'))],check=True)
