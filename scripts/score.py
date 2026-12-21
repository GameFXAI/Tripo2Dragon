"""Original 80 BPM workshop score."""
from instruments import sr,add,pad,hit,bell,noise,gust,mix
import numpy as np
from scipy.io.wavfile import write
from pathlib import Path
import subprocess
chords=[(26,45,50,53,64),(22,41,50,53,57),(29,41,48,57,60),(24,43,48,52,62),
 (26,45,50,53,60),(22,41,50,53,65),(19,43,50,58,62),(24,43,48,52,55),
 (26,45,50,53,64),(22,41,50,53,57),(29,41,48,57,60),(26,45,50,53,64)]
chords=chords[:8]+chords[2:8]+chords[:4]+chords
for i,ch in enumerate(chords):
 start=i*6
 power=[.86,.52,.52,.64,.77,.91,.58,.82,1,1,1.14,.85][i%12]
 for j,key in enumerate(ch):
  pad(start+j*.045,key,7.4,[.20,.12,.105,.094,.069][j]*power,[0,-.32,.42,-.57,.45][j])
 if 7<=i<=12 or i>=20:
  pad(start,ch[1]+24,6.6,.074*power,.21,1)
 if i not in (0,1,2,11,14,15,16,19,29):
  for j in range(16):
   tone=ch[[1,2,3,2,1,2,4,3][j%8]]
   bell(start+j*.375,tone+12,.054*power*(1.55 if j%4==0 else .7),.56*np.sin(j*1.37))
 for j,n in enumerate(([69,72,76,74],[65,69,72,69],[72,69,67,65],[67,72,76,79])[i%4]):
  if i in (0,3,5,7,8,9,10,11,16,19,21,23,24,25,26,27,29):bell(start+[.0,1.5,2.25,3.75][j],n,.123*power,(-1)**j*.32)
 hit(start,.71*power)
 if 4<=i<11 or 20<=i<29:
  for beat in [2.5,4,6,6.75]:hit(start+beat*.75,.32*power)
 if i:gust(start-.04,2.48,.082)
for t in [1.4,4.1,37.7,40.5,43.9,46.6,49.5,54.8,57.7,60.8,63.7,68.2,81,92,98,110,113,119,122,126,133,138,141,148,151,154,163,167,171]:gust(t,1.18,.136)
for pan in [-.8,.8]:
 t=np.arange(sr*180)/sr
 add(0,.026*noise(t,78,510)*(.84+.16*np.sin(.76*t)),pan)
mix=np.tanh(mix*1.2)*.9
mix*=np.clip((180-np.arange(len(mix))/sr)/2.8,0,1)[:,None]
write('out/score.wav',sr,(mix*32767).astype('<i2'))
Path('docs').mkdir(exist_ok=True)
import sys
if '--music' in sys.argv:sys.exit()
from scipy.io.wavfile import read
def stamp(seconds):
 ms=round(1000*seconds)
 return f'00:{ms//60000:02d}:{(ms//1000)%60:02d}.{ms%1000:03d}'
lines=Path('docs/narration.txt').read_text(encoding='utf8').splitlines()
files=[Path(f'out/voice/{i}.wav') for i in range(len(lines))]
voiced=all(p.exists() for p in files)
if not voiced and any(p.exists() for p in files):raise ValueError('Incomplete narration')
if voiced:
 cues=['WEBVTT','']
 for i,(p,line) in enumerate(zip(files,lines)):
  rate,raw=read(p)
  tempo=max(1.09,len(raw)/rate/7.9)
  x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-af',f'highpass=f=70,atempo={tempo},loudnorm=I=-17:TP=-2.5:LRA=6','-ar',str(sr),'-ac','1','-f','f32le','-']),dtype='<f4')
  start=i*9+.58
  if len(x)>8.3*sr:raise ValueError('Long line '+str(i))
  pos=round(start*sr)
  if i==0:
   mix*=.21
  mix[pos:pos+len(x)]+=x[:,None]
  words=line.split()
  mid=min(range(5,len(words)-4),key=lambda j:abs(j-len(words)/2)-(3 if words[j-1][-1] in '.,' else 0))
  dur=len(x)/sr
  cut=start+dur*mid/len(words)
  for a,b,fragment in [(start,cut,words[:mid]),(cut,start+dur,words[mid:])]:
   cues.extend([stamp(a)+' --> '+stamp(b),' '.join(fragment),''])
 Path('docs/showcase.vtt').write_text(chr(10).join(cues),encoding='utf8')
 write('out/mix.wav',sr,(np.clip(mix,-.97,.97)*32767).astype('<i2'))
if '--audio' in sys.argv:sys.exit()
subprocess.run(['ffmpeg','-v','error','-y','-i','out/picture.mp4','-i','out/mix.wav' if voiced else 'out/score.wav',*(['-i','docs/showcase.vtt','-c:s','mov_text','-metadata:s:s:0','language=eng','-disposition:s:0','0'] if voiced else []),'-c:v','libx264','-preset','fast','-threads','6','-crf','19','-maxrate','3800k','-bufsize','7600k','-c:a','aac','-b:a','192k','-movflags','+faststart','docs/showcase.mp4'],check=True)
