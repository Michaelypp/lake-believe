"""Makes a voice older. Pitch and loudness begin to shake slowly, a little roughness and air come in, the top gets darker,
and the silences get longer.
"""
import numpy as np, parselmouth, re
from parselmouth.praat import call
from scipy.signal import butter, sosfilt, sosfiltfilt
R=np.random.default_rng(3)


def drift(n,sr,hz):
    """slow random movement, about -1 to 1"""
   
    k=max(4,int(n/sr*hz)+4); return np.interp(np.linspace(0,k-1,n),np.arange(k),R.normal(0,.6,k))


def old(x,sr,semis=0.0,slow=1.0,tremor=.02,rough=.006,formant=1.0,breath=.02,tilt=-3.0,seed=1):
    """makes a voice older: a slow shake in pitch and loudness, a little roughness and air, darker on top"""
    global R; R=np.random.default_rng(seed); s=parselmouth.Sound(x.astype(np.float64),sr)
    if formant!=1.0: s=call(s,'Change gender',90,420,formant,0,1,1)      # a longer throat, same melody
    m=call(s,'To Manipulation',0.008,90,420); pt=call(m,'Extract pitch tier'); f=float(R.uniform(4.6,5.6)); ph=float(R.uniform(0,6.28))
    if call(pt,'Get number of points')>0:
        call(pt,'Formula',f'self * {2**(semis/12):.5f} * (1 + {tremor} * (0.65 + 0.35 * sin(2*pi*0.7*x + {ph:.3f})) * sin(2*pi*{f:.3f}*x + 1.2 * sin(2*pi*0.9*x)) + randomGauss(0, {rough}))'); call([pt,m],'Replace pitch tier')
    if slow!=1.0: d=call('Create DurationTier','d',0,s.duration); call(d,'Add point',0,slow); call([d,m],'Replace duration tier')
    y=call(m,'Get resynthesis (overlap-add)').values[0]; n=len(y); t=np.arange(n)/sr
    y=y*(1+.55*tremor/.02*.10*np.sin(2*np.pi*f*t/slow+ph)+.05*drift(n,sr,7))
    env=np.sqrt(np.maximum(sosfiltfilt(butter(2,18,fs=sr,output='sos'),y*y),0)); air=sosfilt(butter(2,[1500,7000],'band',fs=sr,output='sos'),R.normal(0,1,n)); y=y+breath*env*air*3
    hi=sosfilt(butter(1,3500,'high',fs=sr,output='sos'),y); y=y+(10**(tilt/20)-1)*hi
    return y


def pieces(text):
    """what is said in one go, and how long the silence after it is. Commas stay with the voice, it knows what to do with them"""
    out=[]
    for m in re.finditer(r'(……|…)|([^。？！…?!]+?(?:[。？！?!]+|\.(?=\s|$)|(?=…)|$))',text):
        if m.group(1):
            if out: out[-1][1]=max(out[-1][1],.95)
            else: out.append(['',.35])
        elif m.group(2).strip(' .，'): out.append([m.group(2).strip(),.55])
    return out


def pauses(x,sr,k=1.5,floor=.012):
    """the little silences get longer, as when somebody has to breathe"""
    w=int(.02*sr); n=len(x)//w; e=np.array([np.abs(x[i*w:(i+1)*w]).max() for i in range(n)])<floor; out=[]; i=0
    while i<n:
        j=i
        while j<n and e[j]==e[i]: j+=1
        seg=x[i*w:j*w]; out.append(seg)
        if e[i] and i>0 and j<n and j-i>=4: out.append(np.zeros(int((j-i)*w*(k-1))))
        i=j
    out.append(x[n*w:]); return np.concatenate(out)


def room(n,sr,seed=1,db=-58):
    """almost nothing, but not nothing"""
    r=np.random.default_rng(seed+99).normal(0,1,n); return sosfilt(butter(1,[90,2600],'band',fs=sr,output='sos'),r)*10**(db/20)*2.2


def phone(x,sr):
    """what is left of a voice on the telephone. The game does the same while it plays, in src/town/voice.js"""
    y=sosfilt(butter(4,[320,3300],'band',fs=sr,output='sos'),x); return np.tanh(y/(np.abs(y).max()+1e-9)*1.6)*.8


def level(x,sr,db=-20):
    r=x[np.abs(x)>np.abs(x).max()*.05]; x=x*10**(db/20)/np.sqrt((r**2).mean()); return np.clip(x,-.97,.97)
