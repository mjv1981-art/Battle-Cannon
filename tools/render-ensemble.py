"""Render the location suites from acoustic recordings in the VSCO 2 Community Edition (CC0).
Pass the directory containing the source WAV stems listed in SAMPLES. Requires NumPy
and Windows Media Foundation for final AAC encoding. No MIDI playback engine is used.
"""
from pathlib import Path
from functools import lru_cache
import argparse
import math
import subprocess
import tempfile
import wave
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tactical" / "audio"
RATE = 44100
SAMPLES = {
    "cello": ("spic_A2_v2_RR1", 57), "bow": ("spic_A2_v2_RR2", 57),
    "strings": ("VlnEns_susVib_A3_v2", 69), "horn": ("MOHorn_sus_A2_v2_1", 57),
    "harp": ("KSHarp_A4_mf", 81), "flute": ("LDFlute_susvib_A3_v1_1", 69),
    "wood": ("Marimba_hit_Outrigger_C4_loud_01", 72), "bass": ("BKCtbss_Pizz_A1_v1_rr1", 45),
    "snare": ("snare3_f_1", 60), "snare2": ("snare3_f_2", 60),
    "tom": ("tenor_f_1", 60), "tom2": ("tenor_f_2", 60),
    "kick": ("bdrum3_fff_1", 60), "cymbal": ("susp_hit_hardmall_f", 60),
    "shaker": ("shake1", 60), "shaker2": ("shake2", 60), "scrape": ("susp_FX_scrape_1", 60),
}
# Key, pace, featured instruments, melodic contour, and the location's drum accents.
SUITES = {
    "menu": (50, 134, "horn", "harp", [0,7,10,9,5,2], [0,6,10]),
    "ridge": (50, 158, "horn", "strings", [0,3,7,12,10,7], [0,3,8,14]),
    "supply": (48, 132, "wood", "cello", [7,0,3,5,2,0], [0,5,7,12]),
    "rain": (51, 146, "strings", "flute", [12,10,7,8,3,2], [0,6,10,15]),
    "signal": (53, 152, "harp", "horn", [0,7,2,10,5,12], [0,3,8,11,14]),
    "moon": (49, 119, "flute", "wood", [7,8,3,0,10,5], [0,7,10]),
}
CYCLES = [(0,-4,3,-2), (0,5,-2,3), (3,-2,0,-5), (0,1,-2,0)]
BEATS = [(0,3,6,9,12,14), (0,2,5,8,11,15), (0,4,7,10,12,15), (0,2,4,7,10,13)]
BANK = {}


def load_recording(path):
    with wave.open(str(path), "rb") as src:
        channels, size, rate = src.getnchannels(), src.getsampwidth(), src.getframerate()
        raw = src.readframes(src.getnframes())
    if size == 3:
        b = np.frombuffer(raw,np.uint8).reshape(-1,3).astype(np.int32)
        pcm = (b[:,0] | b[:,1]<<8 | b[:,2]<<16)
        pcm = ((pcm ^ 0x800000)-0x800000)/8388608
    else:
        pcm = np.frombuffer(raw, "<i2" if size==2 else "<i4") / 2**(size*8-1)
    pcm = pcm.reshape(-1,channels)
    active = np.flatnonzero(np.max(np.abs(pcm),axis=1)>.002)
    if len(active):
        pcm = pcm[max(0,active[0]-round(.009*rate)):]
    return (pcm / max(.02,np.max(np.abs(pcm)))).astype("f"), rate


@lru_cache(maxsize=600)
def voice(name, pitch, milliseconds):
    sample,rate = BANK[name]
    speed = rate/RATE * 2**((pitch-SAMPLES[name][1])/12)
    n = min(round(milliseconds*RATE/1000),int((len(sample)-1)/speed))
    p = np.arange(n)*speed
    base = p.astype(int)
    frac = (p-base)[:,None]
    out = (sample[base]*(1-frac)+sample[base+1]*frac).astype("f")
    end = min(n//3,round(.095*RATE))
    if end: out[-end:]*=np.linspace(1,0,end)[:,None]
    return out


def write_wave(path, mix):
    with wave.open(str(path),"wb") as w:
        w.setparams((2,2,RATE,0,"NONE","not compressed"))
        w.writeframes((np.clip(mix,-1,1)*32767).astype("<i2").tobytes())


def add(bus,t,sound,level,pan):
    i = max(0,round(t*RATE))
    n = min(len(sound),len(bus)-i)
    if n>0:
        bus[i:i+n] += sound[:n]*np.array([math.sqrt(1-pan),math.sqrt(1+pan)],dtype="f")*level


def master(bus):
    for delay,level in [(0.039,.12),(.081,.074),(.143,.048),(.227,.030)]:
        i=round(delay*RATE)
        bus[i:]+=bus[:-i,::-1]*level
    bus-=bus.mean(axis=0)
    ref=max(.08,np.quantile(np.abs(bus[::12]),.997))
    bus[:]=np.tanh(bus*(1.23/ref))*.91
    bus[:256]*=np.linspace(0,1,256)[:,None]
    bus[-2048:]*=np.linspace(1,0,2048)[:,None]
    return bus


def compose(location, movement):
    root,bpm,lead,answer,motif,kicks=SUITES[location]
    urgent=movement==3
    beat=60/(bpm+[0,7,-4,28][movement])
    bars=24 if urgent else 32
    out=np.zeros((round(bars*4*beat*RATE),2),"f")
    rng=np.random.default_rng(1009*list(SUITES).index(location)+movement+7)
    for bar in range(bars):
        section=bar//8
        chord=root+CYCLES[movement][(bar//2+section)%4]
        breakdown=(bar%16 in (12,13)) and not urgent
        def play(step,instrument,pitch,length,level,pan=0):
            onset=(bar*4+step/4)*beat+rng.uniform(-.009,.009)
            add(out,onset,voice(instrument,pitch,round(length*beat*1000)),
                level*rng.uniform(.89,1.07),pan)
        for step in ([0,6] if breakdown else sorted(set(kicks+([2,10,14] if urgent else [])))):
            play(step,"kick",59+(bar%2),1.6,.58 if step==0 else .4)
        for j,step in enumerate(([8] if breakdown else [4,12])):
            play(step+.06,["snare","snare2"][(j+bar)%2],60,1.2,.34,.16)
        for i,step in enumerate(range(0,16,2 if not breakdown else 4)):
            play(step+.12,["shaker","shaker2"][i%2],60,.45,.12 if i%2 else .08,-.4)
        if bar%4==3 or urgent:
            for j,step in enumerate(([10,12,14,15] if bar%4==3 else [6,14])):
                play(step,["tom","tom2"][j%2],58+j,1,.22+.035*j,.48-j*.24)
        if bar%8==0: play(0,"cymbal",58,3.8,.22,-.34)
        for j,step in enumerate(([0,8] if breakdown else BEATS[movement])):
            pitch=chord+(7 if j%4==3 else 0)
            play(step,"bass",pitch-12,1.05,.48,-.05)
            if not breakdown:
                play(step+.04,["cello","bow"][(bar+j)%2],pitch,.56,.34,-.28)
        if bar%2==0 or section!=0:
            play(0,"strings",chord+7,3.8,.17,-.53)
            play(.18,"strings",chord+12+(3 if bar%8<4 else 2),3.6,.13,.44)
        rhythm=BEATS[(movement+list(SUITES).index(location))%4]
        for i,step in enumerate(rhythm):
            if breakdown and i%2: continue
            degree=motif[(i+movement+(2 if bar%4>=2 else 0))%len(motif)]
            instrument=lead if (bar//2+movement)%3 else answer
            length=(1.55 if i in (0,3) and instrument not in ("wood","harp") else .71)
            pitch=chord+12+degree+(12 if section==3 and i==4 else 0)
            play(step,instrument,pitch,length,.30 if i%3==0 else .235,.12)
            if (section==2 or urgent) and i in (1,4):
                play(step+.82,answer,chord+degree+7,.8,.17,-.45)
        if urgent:
            for step in (1,5,9,13):
                play(step,"bow",chord+12+(1 if bar%2 else 0),.26,.23,.41)
            if bar%2==1: play(13,"horn",chord+7,.65,.32)
    return master(out)


def foley():
    # Use physical drum membranes, scraped metal and room tails as impact layers.
    for i,name in enumerate(("cannon","siege","rocket","earth","rock","crater","knockout")):
        n=3.8 if name=="knockout" else 2.3 if name in ("siege","crater") else 1.65
        bus=np.zeros((round(n*RATE),2),"f")
        add(bus,0,voice("scrape" if name=="rocket" else "snare",51+i%4,610),.52,-.16)
        add(bus,.014,voice("kick",50-i%5,2200),.89,0)
        add(bus,.042,voice("tom",50+i,1370),.43,.23)
        for j in range(5 if name=="knockout" else 2):
            add(bus,.11+j*.18,voice("cymbal" if j%2 else "scrape",40+i+j,1500),
                .25/(1+j*.38),(-1)**j*.56)
        write_wave(OUT/("field-"+name+".wav"),master(bus))


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("samples",type=Path)
    args=parser.parse_args()
    for name,(stem,_) in SAMPLES.items():
        BANK[name]=load_recording(args.samples/(stem+".wav"))
    foley()
    with tempfile.TemporaryDirectory() as tmp:
        for place in SUITES:
            for index in range(2 if place=="menu" else 4):
                name=f"ensemble-{place}-{index+1}"
                write_wave(Path(tmp)/"render.wav",compose(place,index))
                subprocess.run(["powershell.exe","-NoProfile","-ExecutionPolicy","Bypass","-File",
                    str(ROOT/"tools"/"encode-score.ps1"),"-Wave",str(Path(tmp)/"render.wav"),
                    "-Track",str(OUT/(name+".m4a"))],check=True)
                print(name,flush=True)

if __name__=="__main__":
    main()
