"""Score a continuous 60 Hz flight with motion-driven wind and wingbeats."""
import os
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt, find_peaks
from scipy.ndimage import gaussian_filter1d
from instruments import sr, mix, pad, hit, gust, bell, noise, add

root=Path('out/cinema')
root.mkdir(exist_ok=True,parents=True)
samples=Path(os.environ.get('FLIGHT_AUDIO',root))
path=Path(os.environ['FLIGHT'])
magic,signature,stride,hz=np.fromfile(path,'<u4',count=4)
if (magic,stride,hz)!=(0x32443254,227,60):
 raise ValueError('Expected the 28-joint flight preset')
rows=np.fromfile(path,'<f4',offset=16).reshape(-1,int(stride))
length=((len(rows)-1)//2)/30
n=round(sr*length)
if n>len(mix):raise ValueError('Increase instrument buffer for flights over 180 seconds')
rng=np.random.default_rng(108)
def clip(x):return np.clip(x,0,1)
def band(x,lo,hi):
 y=sosfilt(butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),x)
 return (y/max(1e-6,np.std(y))).astype('f')
def sample(name,lo,hi):
 p=samples/(name+'.wav')
 if not p.exists():return None
 rate,y=read(p)
 if rate!=sr:raise ValueError('Supply 44100 Hz WAV files')
 return band(y.astype(float).mean(1) if y.ndim==2 else y,lo,hi)
def bed(name,lo,hi):
 # Overlap different regions to avoid a periodic reset in the airflow.
 raw=sample(name,lo,hi)
 if raw is None:return band(rng.normal(size=n),lo,hi)
 size=min(len(raw)//2,9*sr)
 y=np.zeros(n,dtype='f')
 window=np.sin(np.linspace(0,np.pi,size))**2
 for i in range(-size//2,n,size//2):
  offset=rng.integers(len(raw)-size)
  a=max(0,-i);b=min(size,n-i)
  y[i+a:i+b]+=raw[offset+a:offset+b]*window[a:b]
 return y
def curve(a):
 return np.interp(np.arange(n)*60/sr,np.arange(len(rows)),gaussian_filter1d(a,6)).astype('f')
speed=curve(clip((rows[:,13]-49)/181))
bank=curve(rows[:,15])
dive=curve(clip(-rows[:,14]))
# The opposing shoulder rotations cancel steering and isolate wing velocity.
stroke=rows[:,31+23*7+5]-rows[:,31+18*7+5]
velocity=gaussian_filter1d(np.gradient(stroke)*60,3)
pressure=curve(clip(abs(velocity)/1.62))
load=curve(clip(np.gradient(rows[:,14])*45))
for ch,sign in enumerate((-1,1)):
 air=(.01+.031*speed**2+.017*dive)*bed('Turbulence',100,1150)
 air+=(.009+.009*speed+.033*pressure**2)*bed('Turbulence_Low',42,305)
 air+=(.006+.026*load+.008*dive)*bed('Rumble',31,116)
 air+=(.002+.010*speed**3+.006*dive)*band(rng.standard_normal(n),640,4900)
 mix[:n,ch]+=air*(1+sign*bank*.38)
# Give the heaviest part of each downstroke a short low-frequency impulse.
peaks=find_peaks(-velocity,height=.45,distance=70)[0]
for k in peaks:
 strength=min(1.,-velocity[k]/1.58)
 gust(k/60,.97,.135*strength)
 hit(k/60,.18*strength)
for k in find_peaks(velocity,height=.54,distance=60)[0]:
 gust(k/60,.72,.061*min(1,velocity[k]))
def call(start,name,level):
 x=sample(name,52,2800)
 if x is None:return
 x=x[:int(4*sr)]
 x*=np.sin(np.linspace(0,np.pi,len(x)))**1.65
 add(start,x*level)
 add(start+.24,x*.19*level,-.6)
 add(start+.4,x*.12*level,.6)
for at in [5,39.6,68,106,144]:call(at,'Growl_Low',.06)
call(59.3,'Growl',.049)
call(151.7,'Growl',.043)
# Sustained string-like chords leave room for the air, particularly on glides.
for start,keys,gain in [(0,[38,45,57],.016),(6,[34,41,53],.012),(24,[31,38,53],.012),
 (31,[34,41,50],.014),(38,[38,45,53],.018),(45,[36,43,52],.012),
 (54,[34,41,50],.015),(60,[31,38,46],.017),(66,[38,45,57],.021),
 (90,[38,45,53],.012),(97,[36,43,55],.014),(104,[34,41,50],.016),
 (112,[31,38,46],.011),(135,[31,38,53],.011),(142,[34,41,53],.015),
 (149,[36,43,55],.017),(154,[38,45,57],.019)]:
 for j,key in enumerate(keys):pad(start+.16*j,key,9,2.1*gain*(1-.18*j),.34*(j-1))
for at,key in [(9,69),(40,65),(66,62),(68,69),(96,65),(120,60),(152,62),(154,69)]:bell(at,key,.025,.42)
# Return to the same rising phrase at the summit and the last bank.
for start,notes in [(4,[57,62,64,65]),(36,[65,64,62,57]),(62,[53,57,60,62]),
                    (91,[57,62,64,67]),(142,[53,57,60,62]),(151,[69,65,64,62])]:
 for j,key in enumerate(notes):
  at=start+[0,2.25,3.8,5.25][j]
  pad(at,key,4.6 if j<3 else 6.7,.015,.24*(-1)**j,1)
  pad(at+.14,key-12,4,.008,-.25*(-1)**j)
  bell(at,key+12,.009,.52*(-1)**j)
rate,voice=read('out/cut/master.wav')
assert rate==sr
intro=voice[:90*sr].astype(float)/32768
# Bring the recorded wing and wind cues forward with the close shots.
# Keep the same sound landmarks in both views of the slowed dive.
for start,stop,at,span,gain in [(4,9.92,146.35,5.92,.74),(20,26,98.4,6,.68),
 (46.7,50.4,28.55,3.7,.74),(65.65,69,3.2,3.35,.8),(69,72.4,40.95,3.4,.7),
 (72.4,80,44.35,6,.81),(80,81.4,50.35,1.4,.82),(82.4,90,44.35,6,.66)]:
 a,b=round(start*sr),round(stop*sr)
 if at+span>length:at=(length-span)*((at%13)/13)
 pos=np.arange(b-a)*span/(stop-start)+round(at*sr)
 fade=clip(np.minimum(np.arange(b-a),np.arange(b-a)[::-1])/(sr*.11))
 for ch in range(2):
  intro[a:b,ch]+=gain*fade*np.interp(pos,np.arange(n),mix[:n,ch])
for ch in range(2):
 intro[:4*sr,ch]+=.075*band(rng.standard_normal(4*sr),66,615)*np.sin(np.linspace(0,np.pi,4*sr))**1.6
early=sample('Growl_Low',49,1600)
if early is not None:
 y=early[:3*sr]
 intro[:len(y)]+=(.059*y*np.sin(np.linspace(0,np.pi,len(y)))**2)[:,None]
intro[-sr:]*=np.cos(np.linspace(0,np.pi/2,sr))[:,None]
for ch in range(2):
 sweep=band(rng.standard_normal(sr*4),72,925)*.043*np.sin(np.linspace(0,np.pi,4*sr))**2
 intro[-2*sr:,ch]+=sweep[:2*sr]
 mix[:2*sr,ch]+=sweep[2*sr:]
# Carry air across the cut, keeping every frame of the flight at original speed.
flight=mix[:n]
flight[:sr]*=np.linspace(.35,1,sr)[:,None]
flight[-2*sr:]*=np.cos(np.linspace(0,np.pi/2,2*sr))[:,None]**2
audio=np.concatenate([intro,1.52*flight])
audio=.91*np.tanh(audio/.91)
write(root/'sound.wav',sr,(audio*32767).astype('<i2'))
print(length,'seconds,',len(peaks),'downstrokes')
