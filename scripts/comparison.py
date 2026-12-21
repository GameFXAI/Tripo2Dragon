"""Compose four seconds of user-supplied footage beside the model."""
import os
import subprocess as sp
from pathlib import Path
from captions import social


def intro(source, output, preview=False):
    ref = os.environ.get('REFERENCE_CLIP')
    social('docs/launch.vtt','out/cut/film.ass',bool(ref))
    inputs = ['-i',str(source)]
    graph = '[0:v]trim=end_frame=2700,setpts=PTS-STARTPTS'
    if ref:
        inputs += ['-ss',os.getenv('REFERENCE_START','0.62'),'-t','4.1','-i',ref]
        graph += (',split=2[begin][rest];'
                  "[1:v]fps=30,trim=end_frame=120,setpts=PTS-STARTPTS,scale=1280:720:out_range=full,"
                  "crop=798:720:'320-130*clip((t-1.6)/1.6,0,1)':0,setsar=1,format=yuvj420p[left];"
                  "[begin]trim=end_frame=120,scale=1280:720:out_range=full,"
                  "crop=798:720:'240-96*clip((t-1.4)/1.4,0,1)':0,setsar=1,format=yuvj420p[right];"
                  "[left]pad=800:720:0:0:color=0x10161b[l];[right]pad=800:720:2:0:color=0x10161b[r];"
                  "[l][r]hstack=inputs=2:shortest=1,pad=1600:900:0:90:color=0x10161b[split];"
                  "[rest]trim=start_frame=120,setpts=PTS-STARTPTS[body];"
                  "[split][body]concat=n=2:v=1:a=0")
    graph += ',ass=out/cut/film.ass[v]'
    sp.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',graph,'-map','[v]',
            '-frames:v','120' if preview else '2700','-r','30','-an','-c:v','libx264',
            '-crf','18','-preset','veryfast','-threads','6','-movflags','+faststart',str(output)],check=True)
