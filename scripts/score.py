"""Original 80 BPM score for the twelve eight-beat shots. No samples required."""
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from pathlib import Path
import subprocess
sr=44100
rng=np.random.default_rng(42)
mix=np.zeros((sr*72,2))
tau=2*np.pi
def add(start,x,pan=0):
 i=round(start*sr)
 if i>=len(mix):return
 n=min(len(mix)-i,len(x))
 mix[i:i+n]+=x[:n,None]*np.sqrt([.5-.46*pan,.5+.46*pan])
def noise(t,lo,hi):
 x=sosfilt(butter(2,[lo,hi],btype='bandpass',fs=sr,output='sos'),rng.normal(size=len(t)))
 return x/np.std(x)
def pad(start,key,length,gain,pan,bright=0):
 t=np.arange(int(length*sr))/sr
 env=(1-np.exp(-t*2.9))*np.clip((length-t)/1.9,0,1)**1.5
 f=440*2**((key-69)/12)
 for drift in [-.002,.002]:
  phase=tau*f*(1+drift)*t+.12*np.sin(tau*t*(4.4+drift*80))
  tone=np.sin(phase)+(.26+.08*bright)*np.sin(2*phase+.3)+.14*np.sin(3*phase)+.055*np.sin(5*phase)
  add(start,gain*env*tone*(.84+.16*np.sin(t*2.2+key)),np.clip(pan+drift*160,-1,1))
def bell(start,key,gain,pan):
 t=np.arange(4*sr)/sr
 phase=t*tau*440*2**((key-69)/12)
 env=(1-np.exp(-t*150))*np.exp(-t*1.35)*np.clip(4-t,0,1)
 x=env*(np.sin(phase)+.37*np.sin(phase*2.005)+.13*np.sin(phase*3.012)+.055*np.sin(phase*5.2))
 for n in range(4):add(start+n*.5625,x*gain*.28**n,pan*(-1)**n)
def hit(start,v):
 t=np.arange(2*sr)/sr
 x=np.sin(tau*(42*t+2.7*(1-np.exp(-30*t))))*np.exp(-3.7*t)
 x+=noise(t,49,169)*.39*np.exp(-4.6*t)+noise(t,400,2600)*.07*np.exp(-29*t)
 add(start,v*x*(1-np.exp(-430*t)))
def gust(center,width,gain):
 t=np.arange(int(width*sr))/sr
 env=np.sin(np.pi*t/width)**3
 for pan in [-.8,.8]:
  x=.62*noise(t,55,245)+.28*noise(t,360,950)+.055*noise(t,1600,6000)
  add(max(0,center-width/2),x*env*gain,pan)
chords=[(26,45,50,53,64),(22,41,50,53,57),(29,41,48,57,60),(24,43,48,52,62),
 (26,45,50,53,60),(22,41,50,53,65),(19,43,50,58,62),(24,43,48,52,55),
 (26,45,50,53,64),(22,41,50,53,57),(29,41,48,57,60),(26,45,50,53,64)]
for i,ch in enumerate(chords):
 start=i*6
 power=[.86,.52,.52,.64,.77,.91,.58,.82,1,1,1.14,.85][i]
 for j,key in enumerate(ch):
  pad(start+j*.045,key,7.4,[.20,.12,.105,.094,.069][j]*power,[0,-.32,.42,-.57,.45][j])
 if i>=7:
  pad(start,ch[1]+24,6.6,.074*power,.21,1)
 if i not in (0,11):
  for j in range(16):
   tone=ch[[1,2,3,2,1,2,4,3][j%8]]
   bell(start+j*.375,tone+12,.054*power*(1.55 if j%4==0 else .7),.56*np.sin(j*1.37))
 for j,n in enumerate(([69,72,76,74],[65,69,72,69],[72,69,67,65],[67,72,76,79])[i%4]):
  if i in (0,3,5,7,8,9,10,11):bell(start+[.0,1.5,2.25,3.75][j],n,.123*power,(-1)**j*.32)
 hit(start,.71*power)
 if 4<=i<11:
  for beat in [2.5,4,6,6.75]:hit(start+beat*.75,.32*power)
 if i:gust(start-.04,2.48,.082)
for t in [1.4,4.1,37.7,40.5,43.9,46.6,49.5,54.8,57.7,60.8,63.7,68.2]:gust(t,1.18,.136)
for pan in [-.8,.8]:
 t=np.arange(sr*72)/sr
 add(0,.026*noise(t,78,510)*(.84+.16*np.sin(.76*t)),pan)
mix=np.tanh(mix*1.2)*.9
mix*=np.clip((72-np.arange(len(mix))/sr)/2.8,0,1)[:,None]
write('out/score.wav',sr,(mix*32767).astype('<i2'))
Path('docs').mkdir(exist_ok=True)
subprocess.run(['ffmpeg','-v','error','-y','-i','out/picture.mp4','-i','out/score.wav','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','docs/showcase.mp4'],check=True)
